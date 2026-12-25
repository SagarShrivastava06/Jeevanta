from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import (
    FirebaseTokenPayload,
    is_admin_token,
    require_admin,
    require_roles,
    sync_firebase_role_claims,
)
from app.models.enums import UserRole, VerificationStatus
from app.models.hospital import Hospital, HospitalVerificationDocument
from app.models.user import User
from app.schemas.hospital import (
    AdminHospitalVerifyRequest,
    HospitalCreate,
    HospitalResponse,
    HospitalUpdate,
    HospitalVerificationDocCreate,
    HospitalVerificationDocResponse,
)

router = APIRouter(prefix="/hospitals", tags=["hospitals"])


def _check_lat_lng_pair(lat: float | None, lng: float | None) -> None:
    if (lat is None) != (lng is None):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Both latitude and longitude must be provided together.",
        )


@router.get("", response_model=list[HospitalResponse])
def list_verified_hospitals(
    city: str | None = Query(default=None, max_length=120),
    emergency_capable: bool | None = Query(default=None),
    lat: float | None = Query(default=None, ge=-90, le=90),
    lng: float | None = Query(default=None, ge=-180, le=180),
    radius_km: float = Query(default=25.0, gt=0, le=250),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> list[HospitalResponse]:
    """
    Lists verified hospitals only. Supports parameterized PostGIS ST_DWithin / ST_Distance
    radius search when both lat and lng are supplied.
    """
    _check_lat_lng_pair(lat, lng)

    if lat is not None and lng is not None:
        point_sql = text(
            "ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography"
        ).bindparams(lng=lng, lat=lat)
        distance_expr = (func.ST_Distance(Hospital.location, point_sql) / 1000.0).label("distance_km")
        stmt = (
            select(Hospital, distance_expr)
            .where(
                Hospital.verification_status == VerificationStatus.VERIFIED,
                Hospital.location.is_not(None),
                func.ST_DWithin(Hospital.location, point_sql, radius_km * 1000.0),
            )
            .order_by(distance_expr.asc())
            .limit(limit)
            .offset(offset)
        )
        if city:
            stmt = stmt.where(func.lower(Hospital.city) == city.strip().lower())
        if emergency_capable is not None:
            stmt = stmt.where(Hospital.emergency_capable == emergency_capable)

        rows = db.execute(stmt).all()
        results: list[HospitalResponse] = []
        for hospital, dist in rows:
            item = HospitalResponse.model_validate(hospital)
            item.distance_km = round(float(dist), 2) if dist is not None else None
            results.append(item)
        return results

    stmt = (
        select(Hospital)
        .where(Hospital.verification_status == VerificationStatus.VERIFIED)
        .order_by(Hospital.name.asc())
        .limit(limit)
        .offset(offset)
    )
    if city:
        stmt = stmt.where(func.lower(Hospital.city) == city.strip().lower())
    if emergency_capable is not None:
        stmt = stmt.where(Hospital.emergency_capable == emergency_capable)

    hospitals = db.execute(stmt).scalars().all()
    return [HospitalResponse.model_validate(h) for h in hospitals]


@router.get("/me", response_model=HospitalResponse)
def get_my_hospital(
    hospital_user: User = Depends(require_roles(UserRole.HOSPITAL, require_verified=False)),
    db: Session = Depends(get_db),
) -> HospitalResponse:
    hospital = db.execute(
        select(Hospital).where(Hospital.owner_user_id == hospital_user.id)
    ).scalar_one_or_none()
    if hospital is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No hospital profile registered for this account yet.",
        )
    return HospitalResponse.model_validate(hospital)


@router.post("", response_model=HospitalResponse, status_code=status.HTTP_201_CREATED)
def register_hospital(
    payload: HospitalCreate,
    hospital_user: User = Depends(require_roles(UserRole.HOSPITAL, require_verified=False)),
    db: Session = Depends(get_db),
) -> HospitalResponse:
    """
    Registers a hospital profile for a hospital-role user.
    Always forces verification_status='pending' until approved by an authorized administrator.
    """
    _check_lat_lng_pair(payload.latitude, payload.longitude)

    existing = db.execute(
        select(Hospital.id).where(Hospital.owner_user_id == hospital_user.id)
    ).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A hospital profile is already registered for this account.",
        )

    location_expr = (
        text("ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography").bindparams(
            lng=payload.longitude, lat=payload.latitude
        )
        if payload.latitude is not None and payload.longitude is not None
        else None
    )

    hospital = Hospital(
        owner_user_id=hospital_user.id,
        name=payload.name.strip(),
        registration_number=payload.registration_number.strip() if payload.registration_number else None,
        city=payload.city.strip(),
        address=payload.address.strip(),
        phone=payload.phone.strip(),
        email=str(payload.email).lower() if payload.email else None,
        description=payload.description.strip() if payload.description else None,
        emergency_capable=payload.emergency_capable,
        verification_status=VerificationStatus.PENDING,
        location=location_expr,
    )
    db.add(hospital)
    db.commit()
    db.refresh(hospital)
    return HospitalResponse.model_validate(hospital)


@router.get("/{hospital_id}", response_model=HospitalResponse)
def get_hospital(
    hospital_id: UUID,
    db: Session = Depends(get_db),
) -> HospitalResponse:
    """Returns public details for verified hospitals only."""
    hospital = db.execute(
        select(Hospital).where(
            Hospital.id == hospital_id,
            Hospital.verification_status == VerificationStatus.VERIFIED,
        )
    ).scalar_one_or_none()
    if hospital is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Verified hospital not found.")
    return HospitalResponse.model_validate(hospital)


@router.patch("/{hospital_id}", response_model=HospitalResponse)
def update_hospital(
    hospital_id: UUID,
    payload: HospitalUpdate,
    hospital_user: User = Depends(require_roles(UserRole.HOSPITAL, require_verified=False)),
    db: Session = Depends(get_db),
) -> HospitalResponse:
    """Hospital owner can update facility details, never verification_status."""
    _check_lat_lng_pair(payload.latitude, payload.longitude)

    hospital = db.execute(select(Hospital).where(Hospital.id == hospital_id)).scalar_one_or_none()
    if hospital is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hospital not found.")
    if hospital.owner_user_id != hospital_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not own this hospital.")

    updates = payload.model_dump(exclude_unset=True)
    lat = updates.pop("latitude", None)
    lng = updates.pop("longitude", None)
    for field, value in updates.items():
        if field == "email" and value is not None:
            setattr(hospital, field, str(value).lower())
        else:
            setattr(hospital, field, value.strip() if isinstance(value, str) else value)

    if lat is not None and lng is not None:
        hospital.location = text("ST_SetSRID(ST_MakePoint(:lng, :lat), 4326)::geography").bindparams(
            lng=lng, lat=lat
        )

    db.commit()
    db.refresh(hospital)
    return HospitalResponse.model_validate(hospital)


@router.post(
    "/{hospital_id}/documents",
    response_model=HospitalVerificationDocResponse,
    status_code=status.HTTP_201_CREATED,
)
def submit_verification_document(
    hospital_id: UUID,
    payload: HospitalVerificationDocCreate,
    hospital_user: User = Depends(require_roles(UserRole.HOSPITAL, require_verified=False)),
    db: Session = Depends(get_db),
) -> HospitalVerificationDocResponse:
    """Submits metadata for a verification document stored in private object storage."""
    hospital = db.execute(select(Hospital).where(Hospital.id == hospital_id)).scalar_one_or_none()
    if hospital is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hospital not found.")
    if hospital.owner_user_id != hospital_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not own this hospital.")

    doc = HospitalVerificationDocument(
        hospital_id=hospital.id,
        document_type=payload.document_type,
        document_number=payload.document_number.strip() if payload.document_number else None,
        storage_key=payload.storage_key.strip(),
        original_filename=payload.original_filename.strip(),
        review_status=VerificationStatus.PENDING,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return HospitalVerificationDocResponse.model_validate(doc)


@router.get("/{hospital_id}/documents", response_model=list[HospitalVerificationDocResponse])
def list_verification_documents(
    hospital_id: UUID,
    hospital_user: User = Depends(require_roles(UserRole.HOSPITAL, require_verified=False)),
    db: Session = Depends(get_db),
) -> list[HospitalVerificationDocResponse]:
    """Lists verification documents for the owning hospital."""
    hospital = db.execute(select(Hospital).where(Hospital.id == hospital_id)).scalar_one_or_none()
    if hospital is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hospital not found.")
    if hospital.owner_user_id != hospital_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not own this hospital.")

    docs = (
        db.execute(
            select(HospitalVerificationDocument)
            .where(HospitalVerificationDocument.hospital_id == hospital.id)
            .order_by(HospitalVerificationDocument.created_at.desc())
        )
        .scalars()
        .all()
    )
    return [HospitalVerificationDocResponse.model_validate(d) for d in docs]


@router.get("/{hospital_id}/admin/documents", response_model=list[HospitalVerificationDocResponse])
def admin_list_verification_documents(
    hospital_id: UUID,
    admin_token: FirebaseTokenPayload = Depends(require_admin),
    db: Session = Depends(get_db),
) -> list[HospitalVerificationDocResponse]:
    """Administrator-only review view of a hospital's submitted verification documents."""
    if not is_admin_token(admin_token):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Administrator access required.")

    docs = (
        db.execute(
            select(HospitalVerificationDocument)
            .where(HospitalVerificationDocument.hospital_id == hospital_id)
            .order_by(HospitalVerificationDocument.created_at.desc())
        )
        .scalars()
        .all()
    )
    return [HospitalVerificationDocResponse.model_validate(d) for d in docs]


@router.patch("/{hospital_id}/verify", response_model=HospitalResponse)
def admin_verify_hospital(
    hospital_id: UUID,
    payload: AdminHospitalVerifyRequest,
    admin_token: FirebaseTokenPayload = Depends(require_admin),
    db: Session = Depends(get_db),
) -> HospitalResponse:
    """
    Administrator-only verification endpoint. Approving a hospital also updates its
    owning user's verification_status and Firebase custom claims.
    """
    hospital = db.execute(select(Hospital).where(Hospital.id == hospital_id)).scalar_one_or_none()
    if hospital is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hospital not found.")

    now = datetime.now(timezone.utc)
    hospital.verification_status = payload.verification_status
    hospital.verified_by_uid = admin_token.uid
    hospital.verified_at = now

    owner = db.execute(select(User).where(User.id == hospital.owner_user_id)).scalar_one()
    owner.verification_status = payload.verification_status
    owner.verified_by_uid = admin_token.uid
    owner.verified_at = now
    owner.verification_notes = payload.verification_notes.strip() if payload.verification_notes else None

    db.commit()
    db.refresh(hospital)

    sync_firebase_role_claims(
        firebase_uid=owner.firebase_uid,
        role=owner.role,
        verification_status=owner.verification_status,
    )

    return HospitalResponse.model_validate(hospital)
