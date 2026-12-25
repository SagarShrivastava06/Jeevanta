from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import EmergencyStatus


class EmergencyCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    emergency_type: str = Field(min_length=2, max_length=120)
    notes: str | None = Field(default=None, max_length=1500)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    location_description: str | None = Field(default=None, max_length=500)
    hospital_id: UUID | None = None


class EmergencyStatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: EmergencyStatus
    detail: str = Field(min_length=2, max_length=1000)
    hospital_id: UUID | None = None
    ambulance_vehicle_id: UUID | None = None


class EmergencyEventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    emergency_request_id: UUID
    actor_user_id: UUID | None = None
    status: EmergencyStatus
    detail: str
    created_at: datetime


class EmergencyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    patient_id: UUID
    hospital_id: UUID | None = None
    ambulance_vehicle_id: UUID | None = None
    emergency_type: str
    notes: str | None = None
    location_description: str | None = None
    status: EmergencyStatus
    resolved_at: datetime | None = None
    created_at: datetime
    updated_at: datetime
    events: list[EmergencyEventResponse] = Field(default_factory=list)
