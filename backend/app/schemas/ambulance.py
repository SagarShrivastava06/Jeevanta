from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import VehicleAvailability, VerificationStatus


class AmbulanceDriverCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    service_name: str = Field(min_length=2, max_length=200)
    license_number: str = Field(min_length=3, max_length=120)
    license_expiry: date | None = None
    license_doc_storage_key: str | None = Field(default=None, max_length=512)
    phone: str = Field(min_length=6, max_length=32)


class AmbulanceDriverResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    service_name: str
    license_number: str
    license_expiry: date | None = None
    license_doc_storage_key: str | None = None
    phone: str
    verification_status: VerificationStatus
    verified_at: datetime | None = None
    verification_notes: str | None = None
    created_at: datetime
    updated_at: datetime


class AdminAmbulanceVerifyRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    verification_status: Literal[VerificationStatus.VERIFIED, VerificationStatus.REJECTED, VerificationStatus.PENDING]
    verification_notes: str | None = Field(default=None, max_length=1000)


class AmbulanceVehicleCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    hospital_id: UUID | None = None
    unit_code: str = Field(min_length=2, max_length=64)
    registration_plate: str = Field(min_length=4, max_length=32)
    vehicle_type: str = Field(min_length=2, max_length=100)
    station: str | None = Field(default=None, max_length=200)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)


class AmbulanceVehicleUpdate(BaseModel):
    """Drivers can update vehicle details, availability, and location, never verification_status."""

    model_config = ConfigDict(extra="forbid")

    station: str | None = Field(default=None, max_length=200)
    vehicle_type: str | None = Field(default=None, min_length=2, max_length=100)
    availability: VehicleAvailability | None = None
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)


class AmbulanceVehicleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    driver_id: UUID
    hospital_id: UUID | None = None
    unit_code: str
    registration_plate: str
    vehicle_type: str
    station: str | None = None
    availability: VehicleAvailability
    verification_status: VerificationStatus
    last_location_at: datetime | None = None
    distance_km: float | None = None
    created_at: datetime
    updated_at: datetime
