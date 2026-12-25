from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.enums import AccountStatus, UserRole, VerificationStatus

BloodGroup = Literal["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]


class AuthSyncRequest(BaseModel):
    """
    Client payload accepted ONLY during initial profile registration.
    Verification status, account status, and admin privileges can never be submitted by clients.
    """

    model_config = ConfigDict(extra="forbid")

    requested_role: UserRole = UserRole.PATIENT
    full_name: str = Field(min_length=2, max_length=150)
    phone: str | None = Field(default=None, max_length=32)
    organization_name: str | None = Field(default=None, max_length=200)


class UserProfileUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: str | None = Field(default=None, min_length=2, max_length=150)
    phone: str | None = Field(default=None, max_length=32)
    organization_name: str | None = Field(default=None, max_length=200)
    date_of_birth: date | None = None
    blood_group: BloodGroup | None = None
    address: str | None = Field(default=None, max_length=1000)
    city: str | None = Field(default=None, max_length=120)
    allergies: str | None = Field(default=None, max_length=1500)
    chronic_conditions: str | None = Field(default=None, max_length=1500)
    emergency_contact_name: str | None = Field(default=None, max_length=150)
    emergency_contact_phone: str | None = Field(default=None, max_length=32)
    notify_appointments: bool | None = None
    notify_lab_reports: bool | None = None
    notify_messages: bool | None = None
    notify_emergency: bool | None = None


class UserProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    full_name: str
    phone: str | None = None
    organization_name: str | None = None
    date_of_birth: date | None = None
    blood_group: BloodGroup | None = None
    address: str | None = None
    city: str | None = None
    allergies: str | None = None
    chronic_conditions: str | None = None
    emergency_contact_name: str | None = None
    emergency_contact_phone: str | None = None
    notify_appointments: bool
    notify_lab_reports: bool
    notify_messages: bool
    notify_emergency: bool
    created_at: datetime
    updated_at: datetime


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    firebase_uid: str
    email: EmailStr
    email_verified: bool
    role: UserRole
    account_status: AccountStatus
    verification_status: VerificationStatus
    verified_at: datetime | None = None
    created_at: datetime
    updated_at: datetime
    profile: UserProfileResponse | None = None


class AuthSyncResponse(BaseModel):
    user: UserResponse
    created: bool
    claims_synced: bool


class AdminVerifyAccountRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    verification_status: Literal[VerificationStatus.VERIFIED, VerificationStatus.REJECTED, VerificationStatus.PENDING]
    verification_notes: str | None = Field(default=None, max_length=1000)


class PatientSummaryResponse(BaseModel):
    upcoming_appointments: int
    active_emergencies: int
    medical_reports: int
    lab_reports: int
    unread_messages: int
    unpaid_bills: int
