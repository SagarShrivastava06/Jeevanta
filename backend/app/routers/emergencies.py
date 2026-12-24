from typing import Literal
from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, Field

from app.core.security import AuthenticatedUser, require_roles

router = APIRouter(prefix="/emergencies", tags=["emergencies"])

EmergencyStatus = Literal[
    "Initiated",
    "Coordinating Ambulance",
    "Ambulance Assigned",
    "Hospital Notified",
    "Resolved",
    "Cancelled",
]


class CreateSosPayload(BaseModel):
    emergency_type: str = Field(min_length=3, max_length=120)
    notes: str | None = Field(default=None, max_length=600)
    hospital_id: str | None = None
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)


class UpdateSosStatusPayload(BaseModel):
    status: EmergencyStatus
    detail: str = Field(min_length=2, max_length=300)


@router.post("/sos", status_code=status.HTTP_201_CREATED)
async def create_sos_request(
    payload: CreateSosPayload,
    user: AuthenticatedUser = Depends(require_roles("patient")),
):
    return {
        "status": "Coordinating Ambulance",
        "patient_uid": user.uid,
        "payload": payload.model_dump(),
        "note": "Wire PostGIS ST_DWithin nearest-ambulance lookup and push notifications.",
    }


@router.get("")
async def list_emergencies(
    user: AuthenticatedUser = Depends(require_roles("patient", "hospital", "ambulance")),
):
    return {
        "items": [],
        "requested_by": user.uid,
        "role": user.role,
    }


@router.patch("/{request_id}/status")
async def update_sos_status(
    request_id: str,
    payload: UpdateSosStatusPayload,
    user: AuthenticatedUser = Depends(require_roles("patient", "hospital", "ambulance")),
):
    return {
        "id": request_id,
        "updated_by": user.uid,
        "role": user.role,
        "status": payload.status,
        "detail": payload.detail,
    }
