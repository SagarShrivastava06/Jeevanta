# Jeevanta Database Schema Documentation

PostgreSQL 15+ with **PostGIS** (`GEOGRAPHY(POINT, 4326)`) and `uuid-ossp`.
Authoritative migration: `backend/alembic/versions/20261225_0001_initial_schema.py`
Reference SQL mirror: `backend/app/models/schema.sql`

## Entity Relationship Summary

```text
users (1) ──── (1) user_profiles          [ON DELETE CASCADE]
users (1) ──── (0..1) hospitals           [owner_user_id, ON DELETE RESTRICT]
hospitals (1) ─ (0..N) hospital_verification_documents [ON DELETE CASCADE]

users (1) ──── (0..1) ambulance_drivers   [ON DELETE RESTRICT]
ambulance_drivers (1) ─ (0..N) ambulance_vehicles      [ON DELETE CASCADE]
hospitals (0..1) ───── (0..N) ambulance_vehicles       [ON DELETE SET NULL]

users (patient) (1) ─ (0..N) appointments ── (1) hospitals
users (patient) (1) ─ (0..N) emergency_requests
  ├─ (0..1) hospitals                     [ON DELETE SET NULL]
  ├─ (0..1) ambulance_vehicles            [ON DELETE SET NULL]
  └─ (1..N) emergency_status_events       [ON DELETE CASCADE]

users (patient) (1) ─ (0..N) medical_reports ── (1) hospitals
users (patient) (1) ─ (0..N) lab_reports ────── (0..1) hospitals
users (patient) (1) ─ (0..N) hospital_messages ─ (1) hospitals
users (patient) (1) ─ (0..N) bills
  ├─ (1) hospitals                        [ON DELETE RESTRICT]
  └─ (0..1) appointments                  [ON DELETE SET NULL]
```

## Enumerated Types (11)

| Enum Name | Values |
|---|---|
| `user_role` | `patient`, `hospital`, `ambulance` |
| `account_status` | `active`, `suspended`, `deactivated` |
| `verification_status` | `pending`, `verified`, `rejected` |
| `appointment_status` | `Pending`, `Confirmed`, `Completed`, `Cancelled` |
| `emergency_status` | `Initiated`, `Coordinating Ambulance`, `Ambulance Assigned`, `En Route`, `Hospital Notified`, `Resolved`, `Cancelled` |
| `vehicle_availability` | `Available`, `Dispatched`, `Maintenance`, `Offline` |
| `verification_document_type` | `registration_license`, `accreditation`, `tax_certificate`, `authorized_signatory_id`, `other` |
| `report_category` | `Consultation`, `Imaging`, `Discharge Summary`, `Prescription`, `Cardiology`, `Other` |
| `lab_test_type` | `Blood Test`, `Urine Test`, `Metabolic Panel`, `Imaging & Diagnostics`, `Other` |
| `message_category` | `Appointment Confirmation`, `Appointment Reminder`, `Medical Report`, `Lab Report`, `Bill / Invoice`, `Follow-up Instructions`, `General` |
| `bill_status` | `Unpaid`, `Partially Paid`, `Paid`, `Void` |

## Tables (13)

### 1. `users`
Maps Firebase Authentication accounts to authoritative database roles and verification state. Stores **no** passwords or tokens.
- **PK:** `id` (UUID)
- **Unique:** `firebase_uid` (`VARCHAR(128)`), `email` (`VARCHAR(320)`)
- **Key Columns:** `email_verified`, `role` (`user_role`), `account_status`, `verification_status`, `verified_by_uid`, `verified_at`, `verification_notes`, `created_at`, `updated_at`
- **Constraints:** `ck_users_valid_privileged_verification_status` (`role = 'patient' OR verification_status IN ('pending', 'verified', 'rejected')`)
- **Indexes:** `ix_users_firebase_uid`, `ix_users_email`, `ix_users_role_verification` (`role`, `verification_status`)

### 2. `user_profiles`
Extended personal, clinical baseline, emergency contact, and notification preferences.
- **PK:** `id` (UUID)
- **FK (Unique):** `user_id -> users.id` (`ON DELETE CASCADE`)
- **Key Columns:** `full_name`, `phone`, `organization_name`, `date_of_birth`, `blood_group`, `address`, `city`, `allergies`, `chronic_conditions`, `emergency_contact_name`, `emergency_contact_phone`, `notify_appointments`, `notify_lab_reports`, `notify_messages`, `notify_emergency`, timestamps
- **Constraints:** `ck_user_profiles_valid_blood_group` (nullable or `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`)

### 3. `hospitals`
Hospital facility profiles with PostGIS location for radius search.
- **PK:** `id` (UUID)
- **FK (Unique):** `owner_user_id -> users.id` (`ON DELETE RESTRICT`)
- **Unique:** `registration_number` (nullable)
- **Key Columns:** `name`, `city`, `address`, `phone`, `email`, `description`, `emergency_capable`, `verification_status`, `verified_at`, `verified_by_uid`, `location` (`GEOGRAPHY(POINT, 4326)`), timestamps
- **Constraints:** `ck_hospitals_hospital_name_min_length` (`char_length(name) >= 2`)
- **Indexes:** `ix_hospitals_city_verification`, **`ix_hospitals_location_gist` (GIST)**

### 4. `hospital_verification_documents`
Metadata for private verification documents submitted by hospitals during onboarding.
- **PK:** `id` (UUID)
- **FK:** `hospital_id -> hospitals.id` (`ON DELETE CASCADE`)
- **Key Columns:** `document_type`, `document_number`, `storage_key`, `original_filename`, `review_status`, `reviewer_uid`, `reviewer_notes`, `reviewed_at`, timestamps
- **Indexes:** `ix_hosp_docs_hospital_status` (`hospital_id`, `review_status`)

### 5. `ambulance_drivers`
Operator/driver credential profiles awaiting or approved by admin verification.
- **PK:** `id` (UUID)
- **FK (Unique):** `user_id -> users.id` (`ON DELETE RESTRICT`)
- **Unique:** `license_number`
- **Key Columns:** `service_name`, `license_expiry`, `license_doc_storage_key`, `phone`, `verification_status`, `verified_by_uid`, `verified_at`, `verification_notes`, timestamps
- **Indexes:** `ix_amb_drivers_verification`

### 6. `ambulance_vehicles`
Fleet vehicles linked to verified/pending drivers and optionally affiliated hospitals.
- **PK:** `id` (UUID)
- **FK:** `driver_id -> ambulance_drivers.id` (`ON DELETE CASCADE`), `hospital_id -> hospitals.id` (`ON DELETE SET NULL`)
- **Unique:** `unit_code`, `registration_plate`
- **Key Columns:** `vehicle_type`, `station`, `availability`, `verification_status`, `current_location` (`GEOGRAPHY(POINT, 4326)`), `last_location_at`, timestamps
- **Indexes:** `ix_amb_vehicles_availability_verified`, **`ix_amb_vehicles_location_gist` (GIST)**

### 7. `appointments`
Patient appointment bookings targeting verified hospitals.
- **PK:** `id` (UUID)
- **FK:** `patient_id -> users.id` (`ON DELETE RESTRICT`), `hospital_id -> hospitals.id` (`ON DELETE RESTRICT`)
- **Key Columns:** `department`, `doctor_name`, `scheduled_date`, `time_slot`, `reason`, `status`, `hospital_notes`, timestamps
- **Indexes:** `ix_appointments_patient_date`, `ix_appointments_hospital_status`

### 8. `emergency_requests`
Patient SOS emergency dispatch records with PostGIS incident coordinates.
- **PK:** `id` (UUID)
- **FK:** `patient_id -> users.id` (`ON DELETE RESTRICT`), `hospital_id -> hospitals.id` (`ON DELETE SET NULL`), `ambulance_vehicle_id -> ambulance_vehicles.id` (`ON DELETE SET NULL`)
- **Key Columns:** `emergency_type`, `notes`, `incident_location` (`GEOGRAPHY(POINT, 4326)`), `location_description`, `status`, `resolved_at`, timestamps
- **Indexes:** `ix_emergency_status_created`, **`ix_emergency_location_gist` (GIST)**

### 9. `emergency_status_events`
Append-only audit timeline for every emergency state transition.
- **PK:** `id` (UUID)
- **FK:** `emergency_request_id -> emergency_requests.id` (`ON DELETE CASCADE`), `actor_user_id -> users.id` (`ON DELETE SET NULL`)
- **Key Columns:** `status`, `detail`, `created_at`
- **Indexes:** `ix_emergency_events_req_created`

### 10. `medical_reports`
Structured clinical reports issued by verified hospitals to patients.
- **PK:** `id` (UUID)
- **FK:** `patient_id -> users.id` (`ON DELETE RESTRICT`), `hospital_id -> hospitals.id` (`ON DELETE RESTRICT`)
- **Unique:** `reference_code`
- **Key Columns:** `title`, `doctor_name`, `category`, `summary`, `findings_json` (JSONB), `recommendations_json` (JSONB), `report_date`, `storage_key`, timestamps
- **Indexes:** `ix_medical_reports_patient_date`

### 11. `lab_reports`
Diagnostic lab reports uploaded by patients (self-reported, `hospital_id = NULL`) or issued by verified hospitals.
- **PK:** `id` (UUID)
- **FK:** `patient_id -> users.id` (`ON DELETE RESTRICT`), `hospital_id -> hospitals.id` (`ON DELETE SET NULL`)
- **Unique:** `reference_code`
- **Key Columns:** `title`, `test_type`, `laboratory_name`, `ordered_by`, `summary`, `parameters_json` (JSONB), `uploaded_date`, `storage_key`, timestamps
- **Indexes:** `ix_lab_reports_patient_uploaded`

### 12. `hospital_messages`
Internal portal inbox records sent from verified hospitals to patients. Does **not** represent external email delivery.
- **PK:** `id` (UUID)
- **FK:** `patient_id -> users.id` (`ON DELETE RESTRICT`), `hospital_id -> hospitals.id` (`ON DELETE RESTRICT`)
- **Key Columns:** `department`, `subject`, `category`, `body`, `is_read`, `read_at`, `attachment_storage_key`, `attachment_filename`, `sent_at`
- **Indexes:** `ix_hospital_messages_patient_read`

### 13. `bills`
Patient billing invoices issued by verified hospitals.
- **PK:** `id` (UUID)
- **FK:** `patient_id -> users.id` (`ON DELETE RESTRICT`), `hospital_id -> hospitals.id` (`ON DELETE RESTRICT`), `appointment_id -> appointments.id` (`ON DELETE SET NULL`)
- **Unique:** `invoice_number`
- **Key Columns:** `currency`, `total_amount` (`NUMERIC(12,2)`), `paid_amount` (`NUMERIC(12,2)`), `line_items_json` (JSONB), `status`, `issued_at`, `due_date`, `pdf_storage_key`, `updated_at`
- **Constraints:** `ck_bills_bill_total_non_negative` (`total_amount >= 0`), `ck_bills_bill_paid_bounds` (`paid_amount >= 0 AND paid_amount <= total_amount`)
- **Indexes:** `ix_bills_patient_status`

## PostGIS Geospatial Conventions
- All spatial columns use `GEOGRAPHY(POINT, 4326)` (WGS 84) so distance and radius queries evaluate in **meters** accurately across latitudes.
- Coordinates are always inserted via parameterized SQLAlchemy bindings: `ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography` (note **longitude first, latitude second**).
- Radius queries use `ST_DWithin` (leveraging the GIST indexes) and `ST_Distance(...) / 1000.0` for kilometers.
- `alembic/env.py` ignores PostGIS internal tables (`spatial_ref_sys`, `geography_columns`, `geometry_columns`) during autogenerate diffs.
