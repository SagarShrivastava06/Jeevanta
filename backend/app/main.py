from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.core.security import init_firebase_admin
from app.routers import (
    ambulances,
    appointments,
    auth,
    emergencies,
    health,
    hospitals,
    medical_records,
    patients,
)


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_firebase_admin()
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    allowed_origins = [origin for origin in settings.cors_origin_list if origin != "*"]

    app = FastAPI(
        title="Jeevanta API",
        version="0.2.0",
        description="Smart Healthcare & Emergency Response Ecosystem backend API (Phase 2 Foundation).",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type"],
    )

    prefix = "/api/v1"
    app.include_router(health.router, prefix=prefix)
    app.include_router(auth.router, prefix=prefix)
    app.include_router(patients.router, prefix=prefix)
    app.include_router(hospitals.router, prefix=prefix)
    app.include_router(ambulances.router, prefix=prefix)
    app.include_router(appointments.router, prefix=prefix)
    app.include_router(emergencies.router, prefix=prefix)
    app.include_router(medical_records.router, prefix=prefix)
    return app


app = create_app()
