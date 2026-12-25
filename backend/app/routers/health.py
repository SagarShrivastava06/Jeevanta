from fastapi import APIRouter

from app.core.config import get_settings
from app.core.database import check_database_health

router = APIRouter(tags=["health"])


@router.get("/health")
async def health_check() -> dict[str, object]:
    """Reports real database, PostGIS, and Firebase Admin configuration readiness."""
    settings = get_settings()
    db_status = check_database_health()
    overall = "ok" if db_status["connected"] and settings.is_firebase_configured else "degraded"
    return {
        "status": overall,
        "service": "jeevanta-api",
        "environment": settings.environment,
        "database": db_status,
        "firebase_admin_configured": settings.is_firebase_configured,
    }
