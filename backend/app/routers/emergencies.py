from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select, text
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.ambulance import AmbulanceDriver, AmbulanceVehicle
from app.models.clinical import EmergencyRequest, EmergencyStatusEvent
from app.models.enums import EmergencyStatus, UserRole, VerificationStatus
from app.models.hospital import Hospital
from app.models.user import User
from app.schemas.emergency import (
    EmergencyCreate,
    EmergencyResponse,
    EmergencyStatusUpdate,
)

router = APIRouter(prefix="/emergencies", tags=["emergencies"])

OPEN_DISPATCH_STATUSES = (
    EmergencyStatus.INITIATED,
    EmergencyStatus.COORDINATING_AMBULANCE,
)


def _check_lat_lng_pair(lat: float | None, lng: float | None) -> None:
    if (lat is None) != (lng is None):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Both latitude and longitude must be provided together.",
        )


def _get_verified_hospital_for_user(db: Session, user: User) -> Hospital | None:
    if user.role != UserRole.HOSPITAL or user.verification_status != VerificationStatus.VERIFIED:
        return None
    return db.execute(select(Hospital).where(Hospital.owner_user_id == user.id)).scalar_one_or_none()


def _get_verified_vehicle_ids_for_user(db: Session, user: User) -> list[UUID]:
    if user.role != UserRole.AMBULANCE or user.verification_status != VerificationStatus.VERIFIED:
        return []
    driver = db.execute(
        select(AmbulanceDriver).where(AmbulanceDriver.user_id == user.id)
    ).scalar_one_or_none()
    if driver is None or driver.verification_status != VerificationStatus.VERIFIED:
        return []
    rows = db.execute(
        select(AmbulanceVehicle.id).where(AmbulanceVehicle.driver_id == driver.id)
    ).scalars().all()
    return list(rows)


@router.post("", response_model=EmergencyResponse, status_code=status.HTTP_201_CREATED)
def create_emergency_request(
    payload: EmergencyCreate,
    patient: User = Depends(require_roles(UserRole.PATIENT)),
    db: Session = Depends(get_db),
) -> EmergencyResponse:
    """Creates a patient SOS emergency request with an initial append-only audit event."""
    _check_lat_lng_pair(payload.latitude, payload.longitude)

    if payload.hospital_id is not None:
        hosp = db.execute(
            select(Hospital.id).where(
                Hospital.id == payload.hospital_id,
                Hospital.verification_status == VerificationStatus.VERIFIED,
            )
        ).scalar_one_or_none()
        if hosp is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Referenced hospital does not exist or is not verified.",
            )

    location_expr = (
        text("ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography").bindparams(
            lng=payload.longitude, lat=payload.latitude
        )
        if payload.latitude is not None and payload.longitude is not None
        else None
    )

    emergency = EmergencyRequest(
        patient_id=patient.id,
        hospital_id=payload.hospital_id,
        emergency_type=payload.emergency_type.strip(),
        notes=payload.notes.strip() if payload.notes else None,
        incident_location=location_expr,
        location_description=payload.location_description.strip() if payload.location_description else None,
        status=EmergencyStatus.INITIATED,
    )
    initial_event = EmergencyStatusEvent(
        emergency_request=emergency,
        actor_user_id=patient.id,
        status=EmergencyStatus.INITIATED,
        detail="Emergency request submitted by patient.",
    )
    db.add(emergency)
    db.add(initial_event)
    db.commit()

    loaded = (
        db.execute(
            select(EmergencyRequest)
            .options(joinedload(EmergencyRequest.events))
            .where(EmergencyRequest.id == emergency.id)
        )
        .unique()
        .scalar_one()
    )
    return EmergencyResponse.model_validate(loaded)


@router.get("", response_model=list[EmergencyResponse])
def list_emergencies(
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[EmergencyResponse]:
    """Role-scoped emergency queue (never leaks unrelated patient requests)."""
    stmt = (
        select(EmergencyRequest)
        .options(joinedload(EmergencyRequest.events))
        .order_by(EmergencyRequest.created_at.desc())
    )

    if current_user.role == UserRole.PATIENT:
        stmt = stmt.where(EmergencyRequest.patient_id == current_user.id)
    elif current_user.role == UserRole.HOSPITAL:
        hospital = _get_verified_hospital_for_user(db, current_user)
        if hospital is None:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Verified hospital profile required to access emergency queue.",
            )
        stmt = stmt.where(
            or_(
                EmergencyRequest.hospital_id == hospital.id,
                (
                    EmergencyRequest.hospital_id.is_(None)
                    & EmergencyRequest.status.in_(OPEN_DISPATCH_STATUSES)
                ),
            )
        )
    elif current_user.role == UserRole.AMBULANCE:
        if current_user.verification_status != VerificationStatus.VERIFIED:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Verified ambulance account required to access emergency queue.",
            )
        vehicle_ids = _get_verified_vehicle_ids_for_user(db, current_user)
        conditions = [
            EmergencyRequest.ambulance_vehicle_id.is_(None)
            & EmergencyRequest.status.in_(OPEN_DISPATCH_STATUSES)
        ]
        if vehicle_ids:
            conditions.append(EmergencyRequest.ambulance_vehicle_id.in_(vehicle_ids))
        stmt = stmt.where(or_(*conditions))
    else:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    rows = db.execute(stmt.limit(limit).offset(offset)).unique().scalars().all()
    return [EmergencyResponse.model_validate(r) for r in rows]


@router.get("/{request_id}", response_model=EmergencyResponse)
def get_emergency_detail(
    request_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> EmergencyResponse:
    emergency = (
        db.execute(
            select(EmergencyRequest)
            .options(joinedload(EmergencyRequest.events))
            .where(EmergencyRequest.id == request_id)
        )
        .unique()
        .scalar_one_or_none()
    )
    if emergency is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Emergency request not found.")

    if current_user.role == UserRole.PATIENT and emergency.patient_id == current_user.id:
        return EmergencyResponse.model_validate(emergency)

    if current_user.role == UserRole.HOSPITAL:
        hospital = _get_verified_hospital_for_user(db, current_user)
        if hospital and (
            emergency.hospital_id == hospital.id
            or (emergency.hospital_id is None and emergency.status in OPEN_DISPATCH_STATUSES)
        ):
            return EmergencyResponse.model_validate(emergency)

    if current_user.role == UserRole.AMBULANCE and current_user.verification_status == VerificationStatus.VERIFIED:
        vehicle_ids = _get_verified_vehicle_ids_for_user(db, current_user)
        if (
            emergency.ambulance_vehicle_id in vehicle_ids
            or (emergency.ambulance_vehicle_id is None and emergency.status in OPEN_DISPATCH_STATUSES)
        ):
            return EmergencyResponse.model_validate(emergency)

    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")


@router.patch("/{request_id}/status", response_model=EmergencyResponse)
def update_emergency_status(
    request_id: UUID,
    payload: EmergencyStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> EmergencyResponse:
    """
    Role-guarded emergency status transition with append-only audit trail.
    - Patients can only cancel their own active requests.
    - Verified hospitals can coordinate, notify, resolve, or assign verified ambulances.
    - Verified ambulance drivers can claim open requests, mark En Route, or Resolve.
    """
    emergency = (
        db.execute(
            select(EmergencyRequest)
            .options(joinedload(EmergencyRequest.events))
            .where(EmergencyRequest.id == request_id)
        )
        .unique()
        .scalar_one_or_none()
    )
    if emergency is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Emergency request not found.")

    if emergency.status in (EmergencyStatus.RESOLVED, EmergencyStatus.CANCELLED):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Emergency request is already closed ({emergency.status.value}).",
        )

    if current_user.role == UserRole.PATIENT:
        if emergency.patient_id != current_user.id or payload.status != EmergencyStatus.CANCELLED:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Patients may only cancel their own active emergency requests.",
            )
    elif current_user.role == UserRole.HOSPITAL:
        hospital = _get_verified_hospital_for_user(db, current_user)
        if hospital is None:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Verified hospital required.")
        if emergency.hospital_id is not None and emergency.hospital_id != hospital.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Assigned to another hospital.")
        if payload.status not in (
            EmergencyStatus.COORDINATING_AMBULANCE,
            EmergencyStatus.AMBULANCE_ASSIGNED,
            EmergencyStatus.HOSPITAL_NOTIFIED,
            EmergencyStatus.RESOLVED,
            EmergencyStatus.CANCELLED,
        ):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Status transition not permitted for hospital role.",
            )
        if emergency.hospital_id is None:
            emergency.hospital_id = hospital.id
        if payload.ambulance_vehicle_id is not None:
            vehicle = db.execute(
                select(AmbulanceVehicle).where(
                    AmbulanceVehicle.id == payload.ambulance_vehicle_id,
                    AmbulanceVehicle.verification_status == VerificationStatus.VERIFIED,
                )
            ).scalar_one_or_none()
            if vehicle is None:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Assigned ambulance vehicle does not exist or is not verified.",
                )
            emergency.ambulance_vehicle_id = vehicle.id
    elif current_user.role == UserRole.AMBULANCE:
        if current_user.verification_status != VerificationStatus.VERIFIED:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Verified driver required.")
        vehicle_ids = _get_verified_vehicle_ids_for_user(db, current_user)
        if not vehicle_ids:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="No verified ambulance vehicles registered to your account.",
            )
        if emergency.ambulance_vehicle_id is not None and emergency.ambulance_vehicle_id not in vehicle_ids:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Assigned to another unit.")
        if payload.status not in (
            EmergencyStatus.AMBULANCE_ASSIGNED,
            EmergencyStatus.EN_ROUTE,
            EmergencyStatus.HOSPITAL_NOTIFIED,
            EmergencyStatus.RESOLVED,
        ):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Status transition not permitted for ambulance role.",
            )
        if payload.ambulance_vehicle_id is not None:
            if payload.ambulance_vehicle_id not in vehicle_ids:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="You may only assign your own verified ambulance unit.",
                )
            emergency.ambulance_vehicle_id = payload.ambulance_vehicle_id
        elif emergency.ambulance_vehicle_id is None:
            emergency.ambulance_vehicle_id = vehicle_ids[0]
        if payload.hospital_id is not None:
            hosp = db.execute(
                select(Hospital.id).where(
                    Hospital.id == payload.hospital_id,
                    Hospital.verification_status == VerificationStatus.VERIFIED,
                )
            ).scalar_one_or_none()
            if hosp is None:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Target hospital does not exist or is not verified.",
                )
            emergency.hospital_id = hosp
    else:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    emergency.status = payload.status
    if payload.status in (EmergencyStatus.RESOLVED, EmergencyStatus.CANCELLED):
        emergency.resolved_at = datetime.now(timezone.utc)

    event = EmergencyStatusEvent(
        emergency_request_id=emergency.id,
        actor_user_id=current_user.id,
        status=payload.status,
        detail=payload.detail.strip(),
    )
    db.add(event)
    db.commit()

    refreshed = (
        db.execute(
            select(EmergencyRequest)
            .options(joinedload(EmergencyRequest.events))
            .where(EmergencyRequest.id == emergency.id)
        )
        .unique()
        .scalar_one()
    )
    return EmergencyResponse.model_validate(refreshed)
