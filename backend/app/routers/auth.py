from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import (
    FirebaseTokenPayload,
    get_current_user,
    get_verified_firebase_token,
    require_admin,
    sync_firebase_role_claims,
)
from app.models.enums import AccountStatus, UserRole, VerificationStatus
from app.models.user import User, UserProfile
from app.schemas.auth import (
    AdminVerifyAccountRequest,
    AuthSyncRequest,
    AuthSyncResponse,
    UserProfileResponse,
    UserProfileUpdate,
    UserResponse,
)

router = APIRouter(prefix="/auth", tags=["authentication"])


@router.post("/sync", response_model=AuthSyncResponse)
def sync_authenticated_user(
    payload: AuthSyncRequest,
    token: FirebaseTokenPayload = Depends(get_verified_firebase_token),
    db: Session = Depends(get_db),
) -> AuthSyncResponse:
    """
    Creates or retrieves the PostgreSQL user mapped to a verified Firebase ID token.
    - Patient accounts start as 'verified'.
    - Hospital and ambulance accounts ALWAYS start as 'pending' until approved by an admin.
    - Calling sync again NEVER elevates role or verification_status.
    """
    if not token.email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Firebase account must have an email address.",
        )

    existing = (
        db.execute(
            select(User)
            .options(joinedload(User.profile))
            .where(User.firebase_uid == token.uid)
        )
        .unique()
        .scalar_one_or_none()
    )

    if existing is not None:
        if existing.email_verified != token.email_verified:
            existing.email_verified = token.email_verified
            db.commit()
            db.refresh(existing)
        return AuthSyncResponse(
            user=UserResponse.model_validate(existing),
            created=False,
            claims_synced=False,
        )

    # Guard against colliding emails belonging to another Firebase UID
    email_conflict = db.execute(select(User.id).where(User.email == token.email.lower())).scalar_one_or_none()
    if email_conflict is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email address already exists.",
        )

    initial_verification = (
        VerificationStatus.VERIFIED
        if payload.requested_role == UserRole.PATIENT
        else VerificationStatus.PENDING
    )

    new_user = User(
        firebase_uid=token.uid,
        email=token.email.lower(),
        email_verified=token.email_verified,
        role=payload.requested_role,
        account_status=AccountStatus.ACTIVE,
        verification_status=initial_verification,
    )
    new_profile = UserProfile(
        user=new_user,
        full_name=payload.full_name.strip(),
        phone=payload.phone.strip() if payload.phone else None,
        organization_name=payload.organization_name.strip() if payload.organization_name else None,
    )

    db.add(new_user)
    db.add(new_profile)
    db.commit()
    db.refresh(new_user)
    db.refresh(new_profile)

    claims_synced = sync_firebase_role_claims(
        firebase_uid=new_user.firebase_uid,
        role=new_user.role,
        verification_status=new_user.verification_status,
    )

    return AuthSyncResponse(
        user=UserResponse.model_validate(new_user),
        created=True,
        claims_synced=claims_synced,
    )


@router.get("/me", response_model=UserResponse)
def get_me(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserResponse:
    """Returns the currently authenticated user's authoritative role, verification state, and profile."""
    user = (
        db.execute(
            select(User)
            .options(joinedload(User.profile))
            .where(User.id == current_user.id)
        )
        .unique()
        .scalar_one()
    )
    return UserResponse.model_validate(user)


@router.patch("/profile", response_model=UserProfileResponse)
def update_my_profile(
    payload: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserProfileResponse:
    """Updates editable profile fields only. Never modifies role, account_status, or verification_status."""
    profile = db.execute(select(UserProfile).where(UserProfile.user_id == current_user.id)).scalar_one_or_none()
    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User profile record not found.",
        )

    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(profile, field, value.strip() if isinstance(value, str) else value)

    db.commit()
    db.refresh(profile)
    return UserProfileResponse.model_validate(profile)


@router.patch("/admin/accounts/{user_id}/verification", response_model=UserResponse)
def admin_update_account_verification(
    user_id: UUID,
    payload: AdminVerifyAccountRequest,
    admin_token: FirebaseTokenPayload = Depends(require_admin),
    db: Session = Depends(get_db),
) -> UserResponse:
    """
    Authorized administrator endpoint to approve, reject, or reset verification
    for hospital and ambulance accounts. Syncs Firebase custom claims server-side.
    """
    target_user = (
        db.execute(
            select(User)
            .options(joinedload(User.profile))
            .where(User.id == user_id)
        )
        .unique()
        .scalar_one_or_none()
    )
    if target_user is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    target_user.verification_status = payload.verification_status
    target_user.verified_by_uid = admin_token.uid
    target_user.verified_at = datetime.now(timezone.utc)
    target_user.verification_notes = (
        payload.verification_notes.strip() if payload.verification_notes else None
    )

    db.commit()
    db.refresh(target_user)

    sync_firebase_role_claims(
        firebase_uid=target_user.firebase_uid,
        role=target_user.role,
        verification_status=target_user.verification_status,
    )

    return UserResponse.model_validate(target_user)
