import enum


class UserRole(str, enum.Enum):
    PATIENT = "patient"
    HOSPITAL = "hospital"
    AMBULANCE = "ambulance"


class AccountStatus(str, enum.Enum):
    ACTIVE = "active"
    SUSPENDED = "suspended"
    DEACTIVATED = "deactivated"


class VerificationStatus(str, enum.Enum):
    PENDING = "pending"
    VERIFIED = "verified"
    REJECTED = "rejected"


class AppointmentStatus(str, enum.Enum):
    PENDING = "Pending"
    CONFIRMED = "Confirmed"
    COMPLETED = "Completed"
    CANCELLED = "Cancelled"


class EmergencyStatus(str, enum.Enum):
    INITIATED = "Initiated"
    COORDINATING_AMBULANCE = "Coordinating Ambulance"
    AMBULANCE_ASSIGNED = "Ambulance Assigned"
    EN_ROUTE = "En Route"
    HOSPITAL_NOTIFIED = "Hospital Notified"
    RESOLVED = "Resolved"
    CANCELLED = "Cancelled"


class VehicleAvailability(str, enum.Enum):
    AVAILABLE = "Available"
    DISPATCHED = "Dispatched"
    MAINTENANCE = "Maintenance"
    OFFLINE = "Offline"


class VerificationDocumentType(str, enum.Enum):
    REGISTRATION_LICENSE = "registration_license"
    ACCREDITATION = "accreditation"
    TAX_CERTIFICATE = "tax_certificate"
    AUTHORIZED_SIGNATORY_ID = "authorized_signatory_id"
    OTHER = "other"


class ReportCategory(str, enum.Enum):
    CONSULTATION = "Consultation"
    IMAGING = "Imaging"
    DISCHARGE_SUMMARY = "Discharge Summary"
    PRESCRIPTION = "Prescription"
    CARDIOLOGY = "Cardiology"
    OTHER = "Other"


class LabTestType(str, enum.Enum):
    BLOOD_TEST = "Blood Test"
    URINE_TEST = "Urine Test"
    METABOLIC_PANEL = "Metabolic Panel"
    IMAGING_DIAGNOSTICS = "Imaging & Diagnostics"
    OTHER = "Other"


class MessageCategory(str, enum.Enum):
    APPOINTMENT_CONFIRMATION = "Appointment Confirmation"
    APPOINTMENT_REMINDER = "Appointment Reminder"
    MEDICAL_REPORT = "Medical Report"
    LAB_REPORT = "Lab Report"
    BILL_INVOICE = "Bill / Invoice"
    FOLLOW_UP_INSTRUCTIONS = "Follow-up Instructions"
    GENERAL = "General"


class BillStatus(str, enum.Enum):
    UNPAID = "Unpaid"
    PARTIALLY_PAID = "Partially Paid"
    PAID = "Paid"
    VOID = "Void"
