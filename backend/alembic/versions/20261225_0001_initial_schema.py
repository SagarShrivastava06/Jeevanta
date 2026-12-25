"""Initial Jeevanta PostgreSQL + PostGIS schema

Revision ID: 20261225_0001
Revises:
Create Date: 2026-12-25
"""

from typing import Sequence, Union

import geoalchemy2
import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "20261225_0001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS postgis")
    op.execute('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"')

    user_role = postgresql.ENUM("patient", "hospital", "ambulance", name="user_role", create_type=False)
    account_status = postgresql.ENUM(
        "active", "suspended", "deactivated", name="account_status", create_type=False
    )
    verification_status = postgresql.ENUM(
        "pending", "verified", "rejected", name="verification_status", create_type=False
    )
    appointment_status = postgresql.ENUM(
        "Pending", "Confirmed", "Completed", "Cancelled", name="appointment_status", create_type=False
    )
    emergency_status = postgresql.ENUM(
        "Initiated",
        "Coordinating Ambulance",
        "Ambulance Assigned",
        "En Route",
        "Hospital Notified",
        "Resolved",
        "Cancelled",
        name="emergency_status",
        create_type=False,
    )
    vehicle_availability = postgresql.ENUM(
        "Available", "Dispatched", "Maintenance", "Offline", name="vehicle_availability", create_type=False
    )
    verification_document_type = postgresql.ENUM(
        "registration_license",
        "accreditation",
        "tax_certificate",
        "authorized_signatory_id",
        "other",
        name="verification_document_type",
        create_type=False,
    )
    report_category = postgresql.ENUM(
        "Consultation",
        "Imaging",
        "Discharge Summary",
        "Prescription",
        "Cardiology",
        "Other",
        name="report_category",
        create_type=False,
    )
    lab_test_type = postgresql.ENUM(
        "Blood Test",
        "Urine Test",
        "Metabolic Panel",
        "Imaging & Diagnostics",
        "Other",
        name="lab_test_type",
        create_type=False,
    )
    message_category = postgresql.ENUM(
        "Appointment Confirmation",
        "Appointment Reminder",
        "Medical Report",
        "Lab Report",
        "Bill / Invoice",
        "Follow-up Instructions",
        "General",
        name="message_category",
        create_type=False,
    )
    bill_status = postgresql.ENUM(
        "Unpaid", "Partially Paid", "Paid", "Void", name="bill_status", create_type=False
    )

    bind = op.get_bind()
    for enum_obj in (
        user_role,
        account_status,
        verification_status,
        appointment_status,
        emergency_status,
        vehicle_availability,
        verification_document_type,
        report_category,
        lab_test_type,
        message_category,
        bill_status,
    ):
        enum_obj.create(bind, checkfirst=True)

    op.create_table(
        "users",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("firebase_uid", sa.String(128), nullable=False, unique=True),
        sa.Column("email", sa.String(320), nullable=False, unique=True),
        sa.Column("email_verified", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("role", user_role, nullable=False, server_default="patient"),
        sa.Column("account_status", account_status, nullable=False, server_default="active"),
        sa.Column("verification_status", verification_status, nullable=False, server_default="pending"),
        sa.Column("verified_by_uid", sa.String(128), nullable=True),
        sa.Column("verified_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("verification_notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.CheckConstraint(
            "(role = 'patient') OR (verification_status IN ('pending', 'verified', 'rejected'))",
            name="ck_users_valid_privileged_verification_status",
        ),
    )
    op.create_index("ix_users_firebase_uid", "users", ["firebase_uid"])
    op.create_index("ix_users_email", "users", ["email"])
    op.create_index("ix_users_role_verification", "users", ["role", "verification_status"])

    op.create_table(
        "user_profiles",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
            unique=True,
        ),
        sa.Column("full_name", sa.String(150), nullable=False),
        sa.Column("phone", sa.String(32), nullable=True),
        sa.Column("organization_name", sa.String(200), nullable=True),
        sa.Column("date_of_birth", sa.Date(), nullable=True),
        sa.Column("blood_group", sa.String(4), nullable=True),
        sa.Column("address", sa.Text(), nullable=True),
        sa.Column("city", sa.String(120), nullable=True),
        sa.Column("allergies", sa.Text(), nullable=True),
        sa.Column("chronic_conditions", sa.Text(), nullable=True),
        sa.Column("emergency_contact_name", sa.String(150), nullable=True),
        sa.Column("emergency_contact_phone", sa.String(32), nullable=True),
        sa.Column("notify_appointments", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("notify_lab_reports", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("notify_messages", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("notify_emergency", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.CheckConstraint(
            "blood_group IS NULL OR blood_group IN ('A+','A-','B+','B-','AB+','AB-','O+','O-')",
            name="ck_user_profiles_valid_blood_group",
        ),
    )

    op.create_table(
        "hospitals",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "owner_user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="RESTRICT"),
            nullable=False,
            unique=True,
        ),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("registration_number", sa.String(120), nullable=True, unique=True),
        sa.Column("city", sa.String(120), nullable=False),
        sa.Column("address", sa.Text(), nullable=False),
        sa.Column("phone", sa.String(32), nullable=False),
        sa.Column("email", sa.String(320), nullable=True),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("emergency_capable", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("verification_status", verification_status, nullable=False, server_default="pending"),
        sa.Column("verified_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("verified_by_uid", sa.String(128), nullable=True),
        sa.Column(
            "location",
            geoalchemy2.Geography(geometry_type="POINT", srid=4326, spatial_index=False),
            nullable=True,
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.CheckConstraint("char_length(name) >= 2", name="ck_hospitals_hospital_name_min_length"),
    )
    op.create_index("ix_hospitals_city_verification", "hospitals", ["city", "verification_status"])
    op.create_index("ix_hospitals_location_gist", "hospitals", ["location"], postgresql_using="gist")

    op.create_table(
        "hospital_verification_documents",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "hospital_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("hospitals.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("document_type", verification_document_type, nullable=False),
        sa.Column("document_number", sa.String(120), nullable=True),
        sa.Column("storage_key", sa.String(512), nullable=False),
        sa.Column("original_filename", sa.String(255), nullable=False),
        sa.Column("review_status", verification_status, nullable=False, server_default="pending"),
        sa.Column("reviewer_uid", sa.String(128), nullable=True),
        sa.Column("reviewer_notes", sa.Text(), nullable=True),
        sa.Column("reviewed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index(
        "ix_hosp_docs_hospital_status", "hospital_verification_documents", ["hospital_id", "review_status"]
    )

    op.create_table(
        "ambulance_drivers",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="RESTRICT"),
            nullable=False,
            unique=True,
        ),
        sa.Column("service_name", sa.String(200), nullable=False),
        sa.Column("license_number", sa.String(120), nullable=False, unique=True),
        sa.Column("license_expiry", sa.Date(), nullable=True),
        sa.Column("license_doc_storage_key", sa.String(512), nullable=True),
        sa.Column("phone", sa.String(32), nullable=False),
        sa.Column("verification_status", verification_status, nullable=False, server_default="pending"),
        sa.Column("verified_by_uid", sa.String(128), nullable=True),
        sa.Column("verified_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("verification_notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_amb_drivers_verification", "ambulance_drivers", ["verification_status"])

    op.create_table(
        "ambulance_vehicles",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "driver_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("ambulance_drivers.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "hospital_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("hospitals.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("unit_code", sa.String(64), nullable=False, unique=True),
        sa.Column("registration_plate", sa.String(32), nullable=False, unique=True),
        sa.Column("vehicle_type", sa.String(100), nullable=False),
        sa.Column("station", sa.String(200), nullable=True),
        sa.Column("availability", vehicle_availability, nullable=False, server_default="Offline"),
        sa.Column("verification_status", verification_status, nullable=False, server_default="pending"),
        sa.Column(
            "current_location",
            geoalchemy2.Geography(geometry_type="POINT", srid=4326, spatial_index=False),
            nullable=True,
        ),
        sa.Column("last_location_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index(
        "ix_amb_vehicles_availability_verified",
        "ambulance_vehicles",
        ["availability", "verification_status"],
    )
    op.create_index(
        "ix_amb_vehicles_location_gist",
        "ambulance_vehicles",
        ["current_location"],
        postgresql_using="gist",
    )

    op.create_table(
        "appointments",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "patient_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column(
            "hospital_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("hospitals.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column("department", sa.String(120), nullable=False),
        sa.Column("doctor_name", sa.String(150), nullable=False),
        sa.Column("scheduled_date", sa.Date(), nullable=False),
        sa.Column("time_slot", sa.String(40), nullable=False),
        sa.Column("reason", sa.Text(), nullable=False),
        sa.Column("status", appointment_status, nullable=False, server_default="Pending"),
        sa.Column("hospital_notes", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_appointments_patient_date", "appointments", ["patient_id", "scheduled_date"])
    op.create_index("ix_appointments_hospital_status", "appointments", ["hospital_id", "status"])

    op.create_table(
        "emergency_requests",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "patient_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column(
            "hospital_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("hospitals.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column(
            "ambulance_vehicle_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("ambulance_vehicles.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("emergency_type", sa.String(120), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column(
            "incident_location",
            geoalchemy2.Geography(geometry_type="POINT", srid=4326, spatial_index=False),
            nullable=True,
        ),
        sa.Column("location_description", sa.Text(), nullable=True),
        sa.Column("status", emergency_status, nullable=False, server_default="Initiated"),
        sa.Column("resolved_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_emergency_status_created", "emergency_requests", ["status", "created_at"])
    op.create_index(
        "ix_emergency_location_gist",
        "emergency_requests",
        ["incident_location"],
        postgresql_using="gist",
    )

    op.create_table(
        "emergency_status_events",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "emergency_request_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("emergency_requests.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "actor_user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("status", emergency_status, nullable=False),
        sa.Column("detail", sa.Text(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index(
        "ix_emergency_events_req_created",
        "emergency_status_events",
        ["emergency_request_id", "created_at"],
    )

    op.create_table(
        "medical_reports",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "patient_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column(
            "hospital_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("hospitals.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column("reference_code", sa.String(80), nullable=False, unique=True),
        sa.Column("title", sa.String(200), nullable=False),
        sa.Column("doctor_name", sa.String(150), nullable=False),
        sa.Column("category", report_category, nullable=False),
        sa.Column("summary", sa.Text(), nullable=False),
        sa.Column("findings_json", postgresql.JSONB(), nullable=False, server_default=sa.text("'[]'::jsonb")),
        sa.Column(
            "recommendations_json", postgresql.JSONB(), nullable=False, server_default=sa.text("'[]'::jsonb")
        ),
        sa.Column("report_date", sa.Date(), nullable=False),
        sa.Column("storage_key", sa.String(512), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_medical_reports_patient_date", "medical_reports", ["patient_id", "report_date"])

    op.create_table(
        "lab_reports",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "patient_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column(
            "hospital_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("hospitals.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("reference_code", sa.String(80), nullable=False, unique=True),
        sa.Column("title", sa.String(200), nullable=False),
        sa.Column("test_type", lab_test_type, nullable=False),
        sa.Column("laboratory_name", sa.String(200), nullable=False),
        sa.Column("ordered_by", sa.String(150), nullable=False),
        sa.Column("summary", sa.Text(), nullable=False),
        sa.Column("parameters_json", postgresql.JSONB(), nullable=False, server_default=sa.text("'[]'::jsonb")),
        sa.Column("uploaded_date", sa.Date(), nullable=False),
        sa.Column("storage_key", sa.String(512), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index("ix_lab_reports_patient_uploaded", "lab_reports", ["patient_id", "uploaded_date"])

    op.create_table(
        "hospital_messages",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "patient_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column(
            "hospital_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("hospitals.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column("department", sa.String(120), nullable=False),
        sa.Column("subject", sa.String(250), nullable=False),
        sa.Column("category", message_category, nullable=False),
        sa.Column("body", sa.Text(), nullable=False),
        sa.Column("is_read", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("read_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("attachment_storage_key", sa.String(512), nullable=True),
        sa.Column("attachment_filename", sa.String(255), nullable=True),
        sa.Column("sent_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
    )
    op.create_index(
        "ix_hospital_messages_patient_read", "hospital_messages", ["patient_id", "is_read", "sent_at"]
    )

    op.create_table(
        "bills",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("invoice_number", sa.String(80), nullable=False, unique=True),
        sa.Column(
            "patient_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column(
            "hospital_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("hospitals.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column(
            "appointment_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("appointments.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("currency", sa.String(3), nullable=False, server_default="INR"),
        sa.Column("total_amount", sa.Numeric(12, 2), nullable=False),
        sa.Column("paid_amount", sa.Numeric(12, 2), nullable=False, server_default="0.00"),
        sa.Column("line_items_json", postgresql.JSONB(), nullable=False, server_default=sa.text("'[]'::jsonb")),
        sa.Column("status", bill_status, nullable=False, server_default="Unpaid"),
        sa.Column("issued_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.Column("due_date", sa.Date(), nullable=True),
        sa.Column("pdf_storage_key", sa.String(512), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False, server_default=sa.func.now()),
        sa.CheckConstraint("total_amount >= 0", name="ck_bills_bill_total_non_negative"),
        sa.CheckConstraint(
            "paid_amount >= 0 AND paid_amount <= total_amount", name="ck_bills_bill_paid_bounds"
        ),
    )
    op.create_index("ix_bills_patient_status", "bills", ["patient_id", "status"])


def downgrade() -> None:
    op.drop_table("bills")
    op.drop_table("hospital_messages")
    op.drop_table("lab_reports")
    op.drop_table("medical_reports")
    op.drop_table("emergency_status_events")
    op.drop_table("emergency_requests")
    op.drop_table("appointments")
    op.drop_table("ambulance_vehicles")
    op.drop_table("ambulance_drivers")
    op.drop_table("hospital_verification_documents")
    op.drop_table("hospitals")
    op.drop_table("user_profiles")
    op.drop_table("users")

    bind = op.get_bind()
    for enum_name in (
        "bill_status",
        "message_category",
        "lab_test_type",
        "report_category",
        "verification_document_type",
        "vehicle_availability",
        "emergency_status",
        "appointment_status",
        "verification_status",
        "account_status",
        "user_role",
    ):
        postgresql.ENUM(name=enum_name).drop(bind, checkfirst=True)
