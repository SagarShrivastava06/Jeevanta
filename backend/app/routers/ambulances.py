from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import (
    FirebaseTokenPayload,
    get_current_user,
    require_admin,
    require_roles,
    sync_firebase_role_claims,
)
from app.models.ambulance import AmbulanceDriver, AmbulanceVehicle
from app.models.enums import UserRole, VehicleAvailability, VerificationStatus
from app.models.hospital import Hospital
from app.models.user import User
from app.schemas.ambulance import (
    AdminAmbulanceVerifyRequest,
    AmbulanceDriverCreate,
    AmbulanceDriverResponse,
    AmbulanceVehicleCreate,
    AmbulanceVehicleResponse,
    AmbulanceVehicleUpdate,
)

router = APIRouter(prefix="/ambulances", tags=["ambulances"])


def _check_lat_lng_pair(lat: float | None, lng: float | None) -> None:
    if (lat is None) != (lng is None):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Both latitude and longitude must be provided together.",
        )


@router.get("/nearby", response_model=list[AmbulanceVehicleResponse])
def find_nearby_ambulances(
    lat: float = Query(..., ge=-90, le=90),
    lng: float = Query(..., ge=-180, le=180),
    radius_km: float = Query(default=15.0, gt=0, le=150),
    limit: int = Query(default=20, ge=1, le=50),
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[AmbulanceVehicleResponse]:
    """Parameterized PostGIS radius search returning only verified, available ambulance units."""
    point_sql = text("ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography").bindparams(
        lng=lng, lat=lat
    )
    distance_expr = (func.ST_Distance(AmbulanceVehicle.current_location, point_sql) / 1000.0).label(
        "distance_km"
    )
    rows = db.execute(
        select(AmbulanceVehicle, distance_expr)
        .join(AmbulanceDriver, AmbulanceDriver.id == AmbulanceVehicle.driver_id)
        .where(
            AmbulanceVehicle.verification_status == VerificationStatus.VERIFIED,
            AmbulanceDriver.verification_status == VerificationStatus.VERIFIED,
            AmbulanceVehicle.availability == VehicleAvailability.AVAILABLE,
            AmbulanceVehicle.current_location.is_not(None),
            func.ST_DWithin(AmbulanceVehicle.current_location, point_sql, radius_km * 1000.0),
        )
        .order_by(distance_expr.asc())
        .limit(limit)
    ).all()

    results: list[AmbulanceVehicleResponse] = []
    for vehicle, dist in rows:
        item = AmbulanceVehicleResponse.model_validate(vehicle)
        item.distance_km = round(float(dist), 2) if dist is not None else None
        results.append(item)
    return results


@router.get("/drivers/me", response_model=AmbulanceDriverResponse)
def get_my_driver_profile(
    driver_user: User = Depends(require_roles(UserRole.AMBULANCE, require_verified=False)),
    db: Session = Depends(get_db),
) -> AmbulanceDriverResponse:
    driver = db.execute(
        select(AmbulanceDriver).where(AmbulanceDriver.user_id == driver_user.id)
    ).scalar_one_or_none()
    if driver is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No ambulance driver profile registered for this account yet.",
        )
    return AmbulanceDriverResponse.model_validate(driver)


@router.post("/drivers", response_model=AmbulanceDriverResponse, status_code=status.HTTP_201_CREATED)
def register_driver(
    payload: AmbulanceDriverCreate,
    driver_user: User = Depends(require_roles(UserRole.AMBULANCE, require_verified=False)),
    db: Session = Depends(get_db),
) -> AmbulanceDriverResponse:
    """Registers an ambulance driver/operator profile. Always starts as 'pending'."""
    existing = db.execute(
        select(AmbulanceDriver.id).where(AmbulanceDriver.user_id == driver_user.id)
    ).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An ambulance driver profile already exists for this account.",
        )

    driver = AmbulanceDriver(
        user_id=driver_user.id,
        service_name=payload.service_name.strip(),
        license_number=payload.license_number.strip(),
        license_expiry=payload.license_expiry,
        license_doc_storage_key=(
            payload.license_doc_storage_key.strip() if payload.license_doc_storage_key else None
        ),
        phone=payload.phone.strip(),
        verification_status=VerificationStatus.PENDING,
    )
    db.add(driver)
    db.commit()
    db.refresh(driver)
    return AmbulanceDriverResponse.model_validate(driver)


@router.patch("/drivers/{driver_id}/verify", response_model=AmbulanceDriverResponse)
def admin_verify_driver(
    driver_id: UUID,
    payload: AdminAmbulanceVerifyRequest,
    admin_token: FirebaseTokenPayload = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AmbulanceDriverResponse:
    """Administrator-only endpoint to verify/reject an ambulance driver and sync Firebase claims."""
    driver = db.execute(select(AmbulanceDriver).where(AmbulanceDriver.id == driver_id)).scalar_one_or_none()
    if driver is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Driver not found.")

    now = datetime.now(timezone.utc)
    driver.verification_status = payload.verification_status
    driver.verified_by_uid = admin_token.uid
    driver.verified_at = now
    driver.verification_notes = payload.verification_notes.strip() if payload.verification_notes else None

    owner = db.execute(select(User).where(User.id == driver.user_id)).scalar_one()
    owner.verification_status = payload.verification_status
    owner.verified_by_uid = admin_token.uid
    owner.verified_at = now
    owner.verification_notes = driver.verification_notes

    db.commit()
    db.refresh(driver)

    sync_firebase_role_claims(
        firebase_uid=owner.firebase_uid,
        role=owner.role,
        verification_status=owner.verification_status,
    )

    return AmbulanceDriverResponse.model_validate(driver)


@router.get("/vehicles", response_model=list[AmbulanceVehicleResponse])
def list_my_vehicles(
    driver_user: User = Depends(require_roles(UserRole.AMBULANCE, require_verified=False)),
    db: Session = Depends(get_db),
) -> list[AmbulanceVehicleResponse]:
    driver = db.execute(
        select(AmbulanceDriver).where(AmbulanceDriver.user_id == driver_user.id)
    ).scalar_one_or_none()
    if driver is None:
        return []
    vehicles = (
        db.execute(
            select(AmbulanceVehicle)
            .where(AmbulanceVehicle.driver_id == driver.id)
            .order_by(AmbulanceVehicle.created_at.desc())
        )
        .scalars()
        .all()
    )
    return [AmbulanceVehicleResponse.model_validate(v) for v in vehicles]


@router.post("/vehicles", response_model=AmbulanceVehicleResponse, status_code=status.HTTP_201_CREATED)
def register_vehicle(
    payload: AmbulanceVehicleCreate,
    driver_user: User = Depends(require_roles(UserRole.AMBULANCE, require_verified=False)),
    db: Session = Depends(get_db),
) -> AmbulanceVehicleResponse:
    """Registers a vehicle under the authenticated driver. Always starts Offline and pending verification."""
    _check_lat_lng_pair(payload.latitude, payload.longitude)

    driver = db.execute(
        select(AmbulanceDriver).where(AmbulanceDriver.user_id == driver_user.id)
    ).scalar_one_or_none()
    if driver is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Create an ambulance driver profile before registering a vehicle.",
        )

    if payload.hospital_id is not None:
        hospital = db.execute(
            select(Hospital.id).where(
                Hospital.id == payload.hospital_id,
                Hospital.verification_status == VerificationStatus.VERIFIED,
            )
        ).scalar_one_or_none()
        if hospital is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Referenced hospital does not exist or is not verified.",
            )

    location_expr = (
        text("ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography").bindparams(
            lng=payload.longitude, lat=payload.latitude
        )
        if payload.latitude is not None and payload.longitude is not None
        else None
    )

    vehicle = AmbulanceVehicle(
        driver_id=driver.id,
        hospital_id=payload.hospital_id,
        unit_code=payload.unit_code.strip(),
        registration_plate=payload.registration_plate.strip().upper(),
        vehicle_type=payload.vehicle_type.strip(),
        station=payload.station.strip() if payload.station else None,
        availability=VehicleAvailability.OFFLINE,
        verification_status=VerificationStatus.PENDING,
        current_location=location_expr,
        last_location_at=datetime.now(timezone.utc) if location_expr is not None else None,
    )
    db.add(vehicle)
    db.commit()
    db.refresh(vehicle)
    return AmbulanceVehicleResponse.model_validate(vehicle)


@router.patch("/vehicles/{vehicle_id}", response_model=AmbulanceVehicleResponse)
def update_vehicle(
    vehicle_id: UUID,
    payload: AmbulanceVehicleUpdate,
    driver_user: User = Depends(require_roles(UserRole.AMBULANCE, require_verified=False)),
    db: Session = Depends(get_db),
) -> AmbulanceVehicleResponse:
    """Updates vehicle station, location, or availability. Unverified units cannot go Available."""
    _check_lat_lng_pair(payload.latitude, payload.longitude)

    driver = db.execute(
        select(AmbulanceDriver).where(AmbulanceDriver.user_id == driver_user.id)
    ).scalar_one_or_none()
    if driver is None:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Driver profile required.")

    vehicle = db.execute(select(AmbulanceVehicle).where(AmbulanceVehicle.id == vehicle_id)).scalar_one_or_none()
    if vehicle is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vehicle not found.")
    if vehicle.driver_id != driver.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not own this vehicle.")

    if payload.availability == VehicleAvailability.AVAILABLE and (
        driver.verification_status != VerificationStatus.VERIFIED
        or vehicle.verification_status != VerificationStatus.VERIFIED
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Both driver and vehicle must be verified by an administrator before going Available.",
        )

    if payload.station is not None:
        vehicle.station = payload.station.strip()
    if payload.vehicle_type is not None:
        vehicle.vehicle_type = payload.vehicle_type.strip()
    if payload.availability is not None:
        vehicle.availability = payload.availability
    if payload.latitude is not None and payload.longitude is not None:
        vehicle.current_location = text("ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography").bindparams(
            lng=payload.longitude, lat=payload.latitude
        )
        vehicle.last_location_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(vehicle)
    return AmbulanceVehicleResponse.model_validate(vehicle)


@router.patch("/vehicles/{vehicle_id}/verify", response_model=AmbulanceVehicleResponse)
def admin_verify_vehicle(
    vehicle_id: UUID,
    payload: AdminAmbulanceVerifyRequest,
    _: FirebaseTokenPayload = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AmbulanceVehicleResponse:
    """Administrator-only endpoint to verify/reject an ambulance vehicle."""
    vehicle = db.execute(select(AmbulanceVehicle).where(AmbulanceVehicle.id == vehicle_id)).scalar_one_or_none()
    if vehicle is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vehicle not found.")

    vehicle.verification_status = payload.verification_status
    if payload.verification_status != VerificationStatus.VERIFIED:
        vehicle.availability = VehicleAvailability.OFFLINE

    db.commit()
    db.refresh(vehicle)
    return AmbulanceVehicleResponse.model_validate(vehicle)
