from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.enums import VerificationDocumentType, VerificationStatus


class HospitalCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str = Field(min_length=2, max_length=200)
    registration_number: str | None = Field(default=None, max_length=120)
    city: str = Field(min_length=2, max_length=120)
    address: str = Field(min_length=5, max_length=1000)
    phone: str = Field(min_length=6, max_length=32)
    email: EmailStr | None = None
    description: str | None = Field(default=None, max_length=2000)
    emergency_capable: bool = True
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)


class HospitalUpdate(BaseModel):
    """Hospital owners can update profile fields, never verification_status."""

    model_config = ConfigDict(extra="forbid")

    name: str | None = Field(default=None, min_length=2, max_length=200)
    registration_number: str | None = Field(default=None, max_length=120)
    city: str | None = Field(default=None, min_length=2, max_length=120)
    address: str | None = Field(default=None, min_length=5, max_length=1000)
    phone: str | None = Field(default=None, min_length=6, max_length=32)
    email: EmailStr | None = None
    description: str | None = Field(default=None, max_length=2000)
    emergency_capable: bool | None = None
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)


class HospitalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    owner_user_id: UUID
    name: str
    registration_number: str | None = None
    city: str
    address: str
    phone: str
    email: EmailStr | None = None
    description: str | None = None
    emergency_capable: bool
    verification_status: VerificationStatus
    verified_at: datetime | None = None
    distance_km: float | None = None
    created_at: datetime
    updated_at: datetime


class HospitalVerificationDocCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    document_type: VerificationDocumentType
    document_number: str | None = Field(default=None, max_length=120)
    storage_key: str = Field(min_length=3, max_length=512)
    original_filename: str = Field(min_length=1, max_length=255)


class HospitalVerificationDocResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    hospital_id: UUID
    document_type: VerificationDocumentType
    document_number: str | None = None
    storage_key: str
    original_filename: str
    review_status: VerificationStatus
    reviewer_notes: str | None = None
    reviewed_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class AdminHospitalVerifyRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    verification_status: Literal[VerificationStatus.VERIFIED, VerificationStatus.REJECTED, VerificationStatus.PENDING]
    verification_notes: str | None = Field(default=None, max_length=1000)
