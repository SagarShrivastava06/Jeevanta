from collections.abc import Generator
from functools import lru_cache

from fastapi import HTTPException, status
from sqlalchemy import Engine, MetaData, create_engine, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import get_settings

NAMING_CONVENTION = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}


class Base(DeclarativeBase):
    metadata = MetaData(naming_convention=NAMING_CONVENTION)


@lru_cache
def get_engine() -> Engine | None:
    settings = get_settings()
    if not settings.is_database_configured:
        return None
    return create_engine(
        settings.database_url,
        pool_pre_ping=True,
        pool_size=5,
        max_overflow=10,
        future=True,
    )


def get_session_factory() -> sessionmaker[Session] | None:
    engine = get_engine()
    if engine is None:
        return None
    return sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


def get_db() -> Generator[Session, None, None]:
    """Yields a real SQLAlchemy Session or returns HTTP 503 if DATABASE_URL is unset."""
    factory = get_session_factory()
    if factory is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Database is not configured. Set DATABASE_URL in backend/.env "
                "pointing to a PostgreSQL + PostGIS instance and run Alembic migrations."
            ),
        )
    db = factory()
    try:
        yield db
    finally:
        db.close()


def check_database_health() -> dict[str, object]:
    """Runs a real SELECT 1 probe against PostgreSQL and never fakes connectivity."""
    engine = get_engine()
    if engine is None:
        return {
            "configured": False,
            "connected": False,
            "postgis_enabled": False,
            "detail": "DATABASE_URL is not configured.",
        }
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
            postgis_row = conn.execute(
                text("SELECT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'postgis')")
            ).scalar()
            return {
                "configured": True,
                "connected": True,
                "postgis_enabled": bool(postgis_row),
            }
    except Exception as exc:
        return {
            "configured": True,
            "connected": False,
            "postgis_enabled": False,
            "detail": f"Database connection failed: {type(exc).__name__}",
        }
