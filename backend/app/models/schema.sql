-- Jeevanta Smart Healthcare & Emergency Response Ecosystem
-- Reference PostgreSQL 15+ / PostGIS schema matching Alembic revision 20261225_0001.
-- Apply schema changes in production/local environments via: alembic upgrade head

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ---------------------------------------------------------------------------
-- Enumerated Types (11)
-- ---------------------------------------------------------------------------
CREATE TYPE user_role AS ENUM ('patient', 'hospital', 'ambulance');
CREATE TYPE account_status AS ENUM ('active', 'suspended', 'deactivated');
CREATE TYPE verification_status AS ENUM ('pending', 'verified', 'rejected');
CREATE TYPE appointment_status AS ENUM ('Pending', 'Confirmed', 'Completed', 'Cancelled');
CREATE TYPE emergency_status AS ENUM (
    'Initiated',
    'Coordinating Ambulance',
    'Ambulance Assigned',
    'En Route',
    'Hospital Notified',
    'Resolved',
    'Cancelled'
);
CREATE TYPE vehicle_availability AS ENUM ('Available', 'Dispatched', 'Maintenance', 'Offline');
CREATE TYPE verification_document_type AS ENUM (
    'registration_license',
    'accreditation',
    'tax_certificate',
    'authorized_signatory_id',
    'other'
);
CREATE TYPE report_category AS ENUM (
    'Consultation',
    'Imaging',
    'Discharge Summary',
    'Prescription',
    'Cardiology',
    'Other'
);
CREATE TYPE lab_test_type AS ENUM (
    'Blood Test',
    'Urine Test',
    'Metabolic Panel',
    'Imaging & Diagnostics',
    'Other'
);
CREATE TYPE message_category AS ENUM (
    'Appointment Confirmation',
    'Appointment Reminder',
    'Medical Report',
    'Lab Report',
    'Bill / Invoice',
    'Follow-up Instructions',
    'General'
);
CREATE TYPE bill_status AS ENUM ('Unpaid', 'Partially Paid', 'Paid', 'Void');

-- ---------------------------------------------------------------------------
-- 1. users (Firebase Auth identity mapping — never stores plaintext passwords)
-- ---------------------------------------------------------------------------
CREATE TABLE users (
    id UUID PRIMARY KEY,
    firebase_uid VARCHAR(128) NOT NULL UNIQUE,
    email VARCHAR(320) NOT NULL UNIQUE,
    email_verified BOOLEAN NOT NULL DEFAULT false,
    role user_role NOT NULL DEFAULT 'patient',
    account_status account_status NOT NULL DEFAULT 'active',
    verification_status verification_status NOT NULL DEFAULT 'pending',
    verified_by_uid VARCHAR(128),
    verified_at TIMESTAMPTZ,
    verification_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_users_valid_privileged_verification_status CHECK (
        (role = 'patient') OR (verification_status IN ('pending', 'verified', 'rejected'))
    )
);
CREATE INDEX ix_users_firebase_uid ON users (firebase_uid);
CREATE INDEX ix_users_email ON users (email);
CREATE INDEX ix_users_role_verification ON users (role, verification_status);

-- ---------------------------------------------------------------------------
-- 2. user_profiles
-- ---------------------------------------------------------------------------
CREATE TABLE user_profiles (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
    full_name VARCHAR(150) NOT NULL,
    phone VARCHAR(32),
    organization_name VARCHAR(200),
    date_of_birth DATE,
    blood_group VARCHAR(4),
    address TEXT,
    city VARCHAR(120),
    allergies TEXT,
    chronic_conditions TEXT,
    emergency_contact_name VARCHAR(150),
    emergency_contact_phone VARCHAR(32),
    notify_appointments BOOLEAN NOT NULL DEFAULT true,
    notify_lab_reports BOOLEAN NOT NULL DEFAULT true,
    notify_messages BOOLEAN NOT NULL DEFAULT true,
    notify_emergency BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_user_profiles_valid_blood_group CHECK (
        blood_group IS NULL OR blood_group IN ('A+','A-','B+','B-','AB+','AB-','O+','O-')
    )
);

-- ---------------------------------------------------------------------------
-- 3. hospitals
-- ---------------------------------------------------------------------------
CREATE TABLE hospitals (
    id UUID PRIMARY KEY,
    owner_user_id UUID NOT NULL UNIQUE REFERENCES users (id) ON DELETE RESTRICT,
    name VARCHAR(200) NOT NULL,
    registration_number VARCHAR(120) UNIQUE,
    city VARCHAR(120) NOT NULL,
    address TEXT NOT NULL,
    phone VARCHAR(32) NOT NULL,
    email VARCHAR(320),
    description TEXT,
    emergency_capable BOOLEAN NOT NULL DEFAULT true,
    verification_status verification_status NOT NULL DEFAULT 'pending',
    verified_at TIMESTAMPTZ,
    verified_by_uid VARCHAR(128),
    location GEOGRAPHY(POINT, 4326),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_hospitals_hospital_name_min_length CHECK (char_length(name) >= 2)
);
CREATE INDEX ix_hospitals_city_verification ON hospitals (city, verification_status);
CREATE INDEX ix_hospitals_location_gist ON hospitals USING gist (location);

-- ---------------------------------------------------------------------------
-- 4. hospital_verification_documents
-- ---------------------------------------------------------------------------
CREATE TABLE hospital_verification_documents (
    id UUID PRIMARY KEY,
    hospital_id UUID NOT NULL REFERENCES hospitals (id) ON DELETE CASCADE,
    document_type verification_document_type NOT NULL,
    document_number VARCHAR(120),
    storage_key VARCHAR(512) NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    review_status verification_status NOT NULL DEFAULT 'pending',
    reviewer_uid VARCHAR(128),
    reviewer_notes TEXT,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_hosp_docs_hospital_status ON hospital_verification_documents (hospital_id, review_status);

-- ---------------------------------------------------------------------------
-- 5. ambulance_drivers
-- ---------------------------------------------------------------------------
CREATE TABLE ambulance_drivers (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL UNIQUE REFERENCES users (id) ON DELETE RESTRICT,
    service_name VARCHAR(200) NOT NULL,
    license_number VARCHAR(120) NOT NULL UNIQUE,
    license_expiry DATE,
    license_doc_storage_key VARCHAR(512),
    phone VARCHAR(32) NOT NULL,
    verification_status verification_status NOT NULL DEFAULT 'pending',
    verified_by_uid VARCHAR(128),
    verified_at TIMESTAMPTZ,
    verification_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_amb_drivers_verification ON ambulance_drivers (verification_status);

-- ---------------------------------------------------------------------------
-- 6. ambulance_vehicles
-- ---------------------------------------------------------------------------
CREATE TABLE ambulance_vehicles (
    id UUID PRIMARY KEY,
    driver_id UUID NOT NULL REFERENCES ambulance_drivers (id) ON DELETE CASCADE,
    hospital_id UUID REFERENCES hospitals (id) ON DELETE SET NULL,
    unit_code VARCHAR(64) NOT NULL UNIQUE,
    registration_plate VARCHAR(32) NOT NULL UNIQUE,
    vehicle_type VARCHAR(100) NOT NULL,
    station VARCHAR(200),
    availability vehicle_availability NOT NULL DEFAULT 'Offline',
    verification_status verification_status NOT NULL DEFAULT 'pending',
    current_location GEOGRAPHY(POINT, 4326),
    last_location_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_amb_vehicles_availability_verified ON ambulance_vehicles (availability, verification_status);
CREATE INDEX ix_amb_vehicles_location_gist ON ambulance_vehicles USING gist (current_location);

-- ---------------------------------------------------------------------------
-- 7. appointments
-- ---------------------------------------------------------------------------
CREATE TABLE appointments (
    id UUID PRIMARY KEY,
    patient_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    hospital_id UUID NOT NULL REFERENCES hospitals (id) ON DELETE RESTRICT,
    department VARCHAR(120) NOT NULL,
    doctor_name VARCHAR(150) NOT NULL,
    scheduled_date DATE NOT NULL,
    time_slot VARCHAR(40) NOT NULL,
    reason TEXT NOT NULL,
    status appointment_status NOT NULL DEFAULT 'Pending',
    hospital_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_appointments_patient_date ON appointments (patient_id, scheduled_date);
CREATE INDEX ix_appointments_hospital_status ON appointments (hospital_id, status);

-- ---------------------------------------------------------------------------
-- 8. emergency_requests
-- ---------------------------------------------------------------------------
CREATE TABLE emergency_requests (
    id UUID PRIMARY KEY,
    patient_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    hospital_id UUID REFERENCES hospitals (id) ON DELETE SET NULL,
    ambulance_vehicle_id UUID REFERENCES ambulance_vehicles (id) ON DELETE SET NULL,
    emergency_type VARCHAR(120) NOT NULL,
    notes TEXT,
    incident_location GEOGRAPHY(POINT, 4326),
    location_description TEXT,
    status emergency_status NOT NULL DEFAULT 'Initiated',
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_emergency_status_created ON emergency_requests (status, created_at);
CREATE INDEX ix_emergency_location_gist ON emergency_requests USING gist (incident_location);

-- ---------------------------------------------------------------------------
-- 9. emergency_status_events (append-only audit timeline)
-- ---------------------------------------------------------------------------
CREATE TABLE emergency_status_events (
    id UUID PRIMARY KEY,
    emergency_request_id UUID NOT NULL REFERENCES emergency_requests (id) ON DELETE CASCADE,
    actor_user_id UUID REFERENCES users (id) ON DELETE SET NULL,
    status emergency_status NOT NULL,
    detail TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_emergency_events_req_created ON emergency_status_events (emergency_request_id, created_at);

-- ---------------------------------------------------------------------------
-- 10. medical_reports
-- ---------------------------------------------------------------------------
CREATE TABLE medical_reports (
    id UUID PRIMARY KEY,
    patient_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    hospital_id UUID NOT NULL REFERENCES hospitals (id) ON DELETE RESTRICT,
    reference_code VARCHAR(80) NOT NULL UNIQUE,
    title VARCHAR(200) NOT NULL,
    doctor_name VARCHAR(150) NOT NULL,
    category report_category NOT NULL,
    summary TEXT NOT NULL,
    findings_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    recommendations_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    report_date DATE NOT NULL,
    storage_key VARCHAR(512),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_medical_reports_patient_date ON medical_reports (patient_id, report_date);

-- ---------------------------------------------------------------------------
-- 11. lab_reports
-- ---------------------------------------------------------------------------
CREATE TABLE lab_reports (
    id UUID PRIMARY KEY,
    patient_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    hospital_id UUID REFERENCES hospitals (id) ON DELETE SET NULL,
    reference_code VARCHAR(80) NOT NULL UNIQUE,
    title VARCHAR(200) NOT NULL,
    test_type lab_test_type NOT NULL,
    laboratory_name VARCHAR(200) NOT NULL,
    ordered_by VARCHAR(150) NOT NULL,
    summary TEXT NOT NULL,
    parameters_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    uploaded_date DATE NOT NULL,
    storage_key VARCHAR(512),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_lab_reports_patient_uploaded ON lab_reports (patient_id, uploaded_date);

-- ---------------------------------------------------------------------------
-- 12. hospital_messages (internal portal inbox — does not send external email)
-- ---------------------------------------------------------------------------
CREATE TABLE hospital_messages (
    id UUID PRIMARY KEY,
    patient_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    hospital_id UUID NOT NULL REFERENCES hospitals (id) ON DELETE RESTRICT,
    department VARCHAR(120) NOT NULL,
    subject VARCHAR(250) NOT NULL,
    category message_category NOT NULL,
    body TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT false,
    read_at TIMESTAMPTZ,
    attachment_storage_key VARCHAR(512),
    attachment_filename VARCHAR(255),
    sent_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_hospital_messages_patient_read ON hospital_messages (patient_id, is_read, sent_at);

-- ---------------------------------------------------------------------------
-- 13. bills
-- ---------------------------------------------------------------------------
CREATE TABLE bills (
    id UUID PRIMARY KEY,
    invoice_number VARCHAR(80) NOT NULL UNIQUE,
    patient_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
    hospital_id UUID NOT NULL REFERENCES hospitals (id) ON DELETE RESTRICT,
    appointment_id UUID REFERENCES appointments (id) ON DELETE SET NULL,
    currency VARCHAR(3) NOT NULL DEFAULT 'INR',
    total_amount NUMERIC(12, 2) NOT NULL,
    paid_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    line_items_json JSONB NOT NULL DEFAULT '[]'::jsonb,
    status bill_status NOT NULL DEFAULT 'Unpaid',
    issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    due_date DATE,
    pdf_storage_key VARCHAR(512),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_bills_bill_total_non_negative CHECK (total_amount >= 0),
    CONSTRAINT ck_bills_bill_paid_bounds CHECK (paid_amount >= 0 AND paid_amount <= total_amount)
);
CREATE INDEX ix_bills_patient_status ON bills (patient_id, status);
