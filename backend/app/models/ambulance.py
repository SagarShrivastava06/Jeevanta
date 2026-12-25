import uuid
from datetime import date, datetime

from geoalchemy2 import Geography
from sqlalchemy import (
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import VehicleAvailability, VerificationStatus


class AmbulanceDriver(Base):
    __tablename__ = "ambulance_drivers"
    __table_args__ = (
        Index("ix_amb_drivers_verification", "verification_status"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="RESTRICT"),
        unique=True,
        nullable=False,
        index=True,
    )
    service_name: Mapped[str] = mapped_column(String(200), nullable=False)
    license_number: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    license_expiry: Mapped[date | None] = mapped_column(Date, nullable=True)
    license_doc_storage_key: Mapped[str | None] = mapped_column(String(512), nullable=True)
    phone: Mapped[str] = mapped_column(String(32), nullable=False)
    verification_status: Mapped[VerificationStatus] = mapped_column(
        Enum(
            VerificationStatus,
            name="verification_status",
            create_type=False,
            values_callable=lambda e: [i.value for i in e],
        ),
        nullable=False,
        default=VerificationStatus.PENDING,
    )
    verified_by_uid: Mapped[str | None] = mapped_column(String(128), nullable=True)
    verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    verification_notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )

    user: Mapped["User"] = relationship(back_populates="ambulance_driver")
    vehicles: Mapped[list["AmbulanceVehicle"]] = relationship(
        back_populates="driver", cascade="all, delete-orphan"
    )


class AmbulanceVehicle(Base):
    __tablename__ = "ambulance_vehicles"
    __table_args__ = (
        Index("ix_amb_vehicles_location_gist", "current_location", postgresql_using="gist"),
        Index("ix_amb_vehicles_availability_verified", "availability", "verification_status"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    driver_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("ambulance_drivers.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    hospital_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("hospitals.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    unit_code: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    registration_plate: Mapped[str] = mapped_column(String(32), unique=True, nullable=False)
    vehicle_type: Mapped[str] = mapped_column(String(100), nullable=False)
    station: Mapped[str | None] = mapped_column(String(200), nullable=True)
    availability: Mapped[VehicleAvailability] = mapped_column(
        Enum(
            VehicleAvailability,
            name="vehicle_availability",
            values_callable=lambda e: [i.value for i in e],
        ),
        nullable=False,
        default=VehicleAvailability.OFFLINE,
    )
    verification_status: Mapped[VerificationStatus] = mapped_column(
        Enum(
            VerificationStatus,
            name="verification_status",
            create_type=False,
            values_callable=lambda e: [i.value for i in e],
        ),
        nullable=False,
        default=VerificationStatus.PENDING,
    )
    current_location: Mapped[object | None] = mapped_column(
        Geography(geometry_type="POINT", srid=4326, spatial_index=False), nullable=True
    )
    last_location_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now(), onupdate=func.now()
    )

    driver: Mapped["AmbulanceDriver"] = relationship(back_populates="vehicles")


from app.models.user import User  # noqa: E402, F401
