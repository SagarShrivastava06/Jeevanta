from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import require_roles
from app.models.clinical import (
    Appointment,
    Bill,
    EmergencyRequest,
    HospitalMessage,
    LabReport,
    MedicalReport,
)
from app.models.enums import AppointmentStatus, BillStatus, EmergencyStatus, UserRole
from app.models.user import User, UserProfile
from app.schemas.auth import PatientSummaryResponse, UserProfileResponse, UserProfileUpdate

router = APIRouter(prefix="/patients", tags=["patients"])


@router.get("/me/summary", response_model=PatientSummaryResponse)
def get_patient_summary(
    patient: User = Depends(require_roles(UserRole.PATIENT)),
    db: Session = Depends(get_db),
) -> PatientSummaryResponse:
    """Returns real PostgreSQL aggregate counts scoped strictly to the authenticated patient."""
    upcoming_appointments = (
        db.execute(
            select(func.count(Appointment.id)).where(
                Appointment.patient_id == patient.id,
                Appointment.status.in_([AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED]),
            )
        ).scalar()
        or 0
    )
    active_emergencies = (
        db.execute(
            select(func.count(EmergencyRequest.id)).where(
                EmergencyRequest.patient_id == patient.id,
                EmergencyRequest.status.notin_([EmergencyStatus.RESOLVED, EmergencyStatus.CANCELLED]),
            )
        ).scalar()
        or 0
    )
    medical_reports = (
        db.execute(select(func.count(MedicalReport.id)).where(MedicalReport.patient_id == patient.id)).scalar()
        or 0
    )
    lab_reports = (
        db.execute(select(func.count(LabReport.id)).where(LabReport.patient_id == patient.id)).scalar() or 0
    )
    unread_messages = (
        db.execute(
            select(func.count(HospitalMessage.id)).where(
                HospitalMessage.patient_id == patient.id,
                HospitalMessage.is_read.is_(False),
            )
        ).scalar()
        or 0
    )
    unpaid_bills = (
        db.execute(
            select(func.count(Bill.id)).where(
                Bill.patient_id == patient.id,
                Bill.status.in_([BillStatus.UNPAID, BillStatus.PARTIALLY_PAID]),
            )
        ).scalar()
        or 0
    )

    return PatientSummaryResponse(
        upcoming_appointments=int(upcoming_appointments),
        active_emergencies=int(active_emergencies),
        medical_reports=int(medical_reports),
        lab_reports=int(lab_reports),
        unread_messages=int(unread_messages),
        unpaid_bills=int(unpaid_bills),
    )


@router.get("/me/profile", response_model=UserProfileResponse)
def get_patient_profile(
    patient: User = Depends(require_roles(UserRole.PATIENT)),
    db: Session = Depends(get_db),
) -> UserProfileResponse:
    profile = db.execute(select(UserProfile).where(UserProfile.user_id == patient.id)).scalar_one_or_none()
    if profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient profile not found.")
    return UserProfileResponse.model_validate(profile)


@router.put("/me/profile", response_model=UserProfileResponse)
def replace_patient_profile_fields(
    payload: UserProfileUpdate,
    patient: User = Depends(require_roles(UserRole.PATIENT)),
    db: Session = Depends(get_db),
) -> UserProfileResponse:
    profile = db.execute(select(UserProfile).where(UserProfile.user_id == patient.id)).scalar_one_or_none()
    if profile is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient profile not found.")

    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(profile, field, value.strip() if isinstance(value, str) else value)

    db.commit()
    db.refresh(profile)
    return UserProfileResponse.model_validate(profile)
