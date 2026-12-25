from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.clinical import Appointment
from app.models.enums import AppointmentStatus, UserRole, VerificationStatus
from app.models.hospital import Hospital
from app.models.user import User
from app.schemas.appointment import (
    AppointmentCreate,
    AppointmentResponse,
    AppointmentStatusUpdate,
)

router = APIRouter(prefix="/appointments", tags=["appointments"])


@router.get("", response_model=list[AppointmentResponse])
def list_appointments(
    status_filter: AppointmentStatus | None = Query(default=None, alias="status"),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[AppointmentResponse]:
    """Role-scoped appointments listing (patients see own; verified hospitals see their facility's)."""
    stmt = select(Appointment).order_by(Appointment.scheduled_date.desc(), Appointment.created_at.desc())

    if current_user.role == UserRole.PATIENT:
        stmt = stmt.where(Appointment.patient_id == current_user.id)
    elif current_user.role == UserRole.HOSPITAL:
        if current_user.verification_status != VerificationStatus.VERIFIED:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Hospital account must be verified before viewing appointments.",
            )
        hospital = db.execute(
            select(Hospital).where(Hospital.owner_user_id == current_user.id)
        ).scalar_one_or_none()
        if hospital is None:
            return []
        stmt = stmt.where(Appointment.hospital_id == hospital.id)
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Ambulance accounts cannot list patient appointments.",
        )

    if status_filter is not None:
        stmt = stmt.where(Appointment.status == status_filter)

    rows = db.execute(stmt.limit(limit).offset(offset)).scalars().all()
    return [AppointmentResponse.model_validate(a) for a in rows]


@router.post("", response_model=AppointmentResponse, status_code=status.HTTP_201_CREATED)
def book_appointment(
    payload: AppointmentCreate,
    patient: User = Depends(require_roles(UserRole.PATIENT)),
    db: Session = Depends(get_db),
) -> AppointmentResponse:
    """Books an appointment request at a verified hospital. Always starts with status='Pending'."""
    if payload.scheduled_date < date.today():
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Appointment date cannot be in the past.",
        )

    hospital = db.execute(
        select(Hospital).where(
            Hospital.id == payload.hospital_id,
            Hospital.verification_status == VerificationStatus.VERIFIED,
        )
    ).scalar_one_or_none()
    if hospital is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Selected hospital does not exist or is not yet verified.",
        )

    appointment = Appointment(
        patient_id=patient.id,
        hospital_id=hospital.id,
        department=payload.department.strip(),
        doctor_name=payload.doctor_name.strip(),
        scheduled_date=payload.scheduled_date,
        time_slot=payload.time_slot.strip(),
        reason=payload.reason.strip(),
        status=AppointmentStatus.PENDING,
    )
    db.add(appointment)
    db.commit()
    db.refresh(appointment)
    return AppointmentResponse.model_validate(appointment)


@router.patch("/{appointment_id}/status", response_model=AppointmentResponse)
def update_appointment_status(
    appointment_id: UUID,
    payload: AppointmentStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AppointmentResponse:
    """
    Role-guarded appointment transitions:
    - Patients can only cancel their own Pending/Confirmed appointments.
    - Verified hospitals can confirm, complete, or cancel their own hospital's appointments.
    """
    appointment = db.execute(select(Appointment).where(Appointment.id == appointment_id)).scalar_one_or_none()
    if appointment is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found.")

    if current_user.role == UserRole.PATIENT:
        if appointment.patient_id != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")
        if payload.status != AppointmentStatus.CANCELLED:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Patients may only cancel their appointments.",
            )
        if appointment.status not in (AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Cannot cancel an appointment in '{appointment.status.value}' status.",
            )
        appointment.status = AppointmentStatus.CANCELLED
    elif current_user.role == UserRole.HOSPITAL:
        if current_user.verification_status != VerificationStatus.VERIFIED:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Hospital account must be verified before updating appointments.",
            )
        hospital = db.execute(
            select(Hospital).where(Hospital.owner_user_id == current_user.id)
        ).scalar_one_or_none()
        if hospital is None or appointment.hospital_id != hospital.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")
        if payload.status not in (
            AppointmentStatus.CONFIRMED,
            AppointmentStatus.COMPLETED,
            AppointmentStatus.CANCELLED,
        ):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Hospitals may transition appointments to Confirmed, Completed, or Cancelled.",
            )
        appointment.status = payload.status
        if payload.hospital_notes is not None:
            appointment.hospital_notes = payload.hospital_notes.strip()
    else:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient role permissions.")

    db.commit()
    db.refresh(appointment)
    return AppointmentResponse.model_validate(appointment)
