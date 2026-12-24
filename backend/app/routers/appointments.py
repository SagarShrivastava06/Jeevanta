from datetime import date
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.core.security import AuthenticatedUser, require_roles

router = APIRouter(prefix="/appointments", tags=["appointments"])


class CreateAppointmentPayload(BaseModel):
    hospital_id: str
    department: str = Field(min_length=2, max_length=120)
    doctor_name: str = Field(min_length=2, max_length=120)
    scheduled_date: date
    time_slot: str = Field(min_length=3, max_length=40)
    reason: str = Field(min_length=4, max_length=600)


@router.get("")
async def list_appointments(
    user: AuthenticatedUser = Depends(require_roles("patient", "hospital")),
):
    return {
        "items": [],
        "requested_by": user.uid,
        "role": user.role,
        "note": "Wire SQLAlchemy repository to PostgreSQL appointments table.",
    }


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_appointment(
    payload: CreateAppointmentPayload,
    user: AuthenticatedUser = Depends(require_roles("patient")),
):
    if payload.scheduled_date < date.today():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Appointment date cannot be in the past.",
        )
    return {
        "status": "Pending",
        "patient_uid": user.uid,
        "appointment": payload.model_dump(mode="json"),
        "note": "Scaffold response — persist via PostgreSQL before production use.",
    }
