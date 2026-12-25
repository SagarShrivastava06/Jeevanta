from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import AppointmentStatus


class AppointmentCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    hospital_id: UUID
    department: str = Field(min_length=2, max_length=120)
    doctor_name: str = Field(min_length=2, max_length=150)
    scheduled_date: date
    time_slot: str = Field(min_length=2, max_length=40)
    reason: str = Field(min_length=3, max_length=1500)


class AppointmentStatusUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    status: AppointmentStatus
    hospital_notes: str | None = Field(default=None, max_length=1000)


class AppointmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    patient_id: UUID
    hospital_id: UUID
    department: str
    doctor_name: str
    scheduled_date: date
    time_slot: str
    reason: str
    status: AppointmentStatus
    hospital_notes: str | None = None
    created_at: datetime
    updated_at: datetime
