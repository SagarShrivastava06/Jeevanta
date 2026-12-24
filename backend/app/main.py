from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.core.security import init_firebase_admin
from app.routers import appointments, assistant, emergencies, health, hospitals


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_firebase_admin()
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="Jeevanta API",
        version="0.1.0",
        description="Smart Healthcare & Emergency Response Ecosystem backend API.",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    prefix = "/api/v1"
    app.include_router(health.router, prefix=prefix)
    app.include_router(hospitals.router, prefix=prefix)
    app.include_router(appointments.router, prefix=prefix)
    app.include_router(emergencies.router, prefix=prefix)
    app.include_router(assistant.router, prefix=prefix)
    return app


app = create_app()
