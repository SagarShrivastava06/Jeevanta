import logging
from collections.abc import Callable
from typing import Any

import firebase_admin
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from firebase_admin import auth as firebase_auth
from firebase_admin import credentials
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.models.enums import AccountStatus, UserRole, VerificationStatus
from app.models.user import User

logger = logging.getLogger(__name__)
bearer_scheme = HTTPBearer(auto_error=False)


class FirebaseTokenPayload(BaseModel):
    uid: str
    email: str | None = None
    email_verified: bool = False
    name: str | None = None
    claims: dict[str, Any] = {}


def init_firebase_admin() -> bool:
    """Initialize Firebase Admin SDK when credentials or project ID are configured."""
    if firebase_admin._apps:
        return True
    settings = get_settings()
    if settings.firebase_credentials_path:
        cred = credentials.Certificate(settings.firebase_credentials_path)
        options = {"projectId": settings.firebase_project_id} if settings.firebase_project_id else None
        firebase_admin.initialize_app(cred, options)
        return True
    if settings.firebase_project_id:
        cred = credentials.ApplicationDefault()
        firebase_admin.initialize_app(cred, {"projectId": settings.firebase_project_id})
        return True
    logger.warning(
        "Firebase Admin SDK not initialized: set FIREBASE_CREDENTIALS_PATH or FIREBASE_PROJECT_ID."
    )
    return False


def is_admin_token(token: FirebaseTokenPayload) -> bool:
    """
    Admin privileges can ONLY come from a server-assigned Firebase custom claim
    (`admin: true`) OR a verified email listed in the server-side ADMIN_EMAILS env var.
    """
    settings = get_settings()
    if token.claims.get("admin") is True:
        return True
    if token.email and token.email_verified and token.email.lower() in settings.admin_email_set:
        return True
    return False


async def get_verified_firebase_token(
    creds: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> FirebaseTokenPayload:
    """Verifies a Firebase ID token sent via Authorization: Bearer <id_token>."""
    if not creds or creds.scheme.lower() != "bearer" or not creds.credentials.strip():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Authorization Bearer Firebase ID token.",
        )

    if not firebase_admin._apps:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Firebase Admin SDK is not configured on this server. "
                "Set FIREBASE_CREDENTIALS_PATH (or FIREBASE_PROJECT_ID with ADC) in backend/.env."
            ),
        )

    try:
        decoded = firebase_auth.verify_id_token(
            creds.credentials,
            check_revoked=True,
        )
    except Exception as exc:
        logger.exception(
            "Firebase ID token verification failed. Error type: %s",
            type(exc).__name__,
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid, expired, or revoked Firebase ID token.",
        ) from exc

    uid = decoded.get("uid")
    if not uid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Firebase token is missing uid claim.",
        )

    return FirebaseTokenPayload(
        uid=str(uid),
        email=decoded.get("email"),
        email_verified=bool(decoded.get("email_verified", False)),
        name=decoded.get("name"),
        claims=decoded,
    )


async def get_current_user(
    token: FirebaseTokenPayload = Depends(get_verified_firebase_token),
    db: Session = Depends(get_db),
) -> User:
    """
    Loads the authoritative user record from PostgreSQL.
    Roles and verification status are NEVER taken from client-submitted payloads.
    """
    user = db.execute(select(User).where(User.firebase_uid == token.uid)).scalar_one_or_none()
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User profile not registered. Call POST /api/v1/auth/sync first.",
        )
    if user.account_status != AccountStatus.ACTIVE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Account is currently {user.account_status.value}.",
        )
    return user


def require_roles(
    *allowed_roles: UserRole,
    require_verified: bool = True,
) -> Callable[..., Any]:
    """
    Enforces role-based access control using database-backed roles.
    Hospital and ambulance accounts remain blocked until verified by an authorized admin.
    """

    async def checker(user: User = Depends(get_current_user)) -> User:
        if user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient role permissions for this resource.",
            )
        if (
            require_verified
            and user.role in (UserRole.HOSPITAL, UserRole.AMBULANCE)
            and user.verification_status != VerificationStatus.VERIFIED
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=(
                    f"Your {user.role.value} account is '{user.verification_status.value}' "
                    "and must be verified by an authorized administrator before accessing this endpoint."
                ),
            )
        return user

    return checker


async def require_admin(
    token: FirebaseTokenPayload = Depends(get_verified_firebase_token),
) -> FirebaseTokenPayload:
    """Restricts privileged administrative approval routes to verified administrators."""
    if not is_admin_token(token):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator authorization required.",
        )
    return token


def sync_firebase_role_claims(
    firebase_uid: str,
    role: UserRole,
    verification_status: VerificationStatus,
) -> bool:
    """
    Updates Firebase custom claims server-side ONLY after an admin decision.
    Returns True when claims were written, False if Firebase Admin is unconfigured.
    """
    if not firebase_admin._apps:
        return False
    firebase_auth.set_custom_user_claims(
        firebase_uid,
        {
            "role": role.value,
            "verified": verification_status == VerificationStatus.VERIFIED,
        },
    )
    return True
