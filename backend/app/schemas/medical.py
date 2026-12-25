from datetime import date, datetime
from decimal import Decimal
from typing import Any
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.models.enums import BillStatus, LabTestType, MessageCategory, ReportCategory


class MedicalReportCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    patient_id: UUID
    reference_code: str = Field(min_length=3, max_length=80)
    title: str = Field(min_length=2, max_length=200)
    doctor_name: str = Field(min_length=2, max_length=150)
    category: ReportCategory
    summary: str = Field(min_length=3, max_length=4000)
    findings_json: list[dict[str, Any] | str] = Field(default_factory=list)
    recommendations_json: list[str] = Field(default_factory=list)
    report_date: date
    storage_key: str | None = Field(default=None, max_length=512)


class MedicalReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    patient_id: UUID
    hospital_id: UUID
    reference_code: str
    title: str
    doctor_name: str
    category: ReportCategory
    summary: str
    findings_json: list[Any]
    recommendations_json: list[Any]
    report_date: date
    storage_key: str | None = None
    created_at: datetime
    updated_at: datetime


class LabReportCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    patient_id: UUID | None = None
    reference_code: str = Field(min_length=3, max_length=80)
    title: str = Field(min_length=2, max_length=200)
    test_type: LabTestType
    laboratory_name: str = Field(min_length=2, max_length=200)
    ordered_by: str = Field(min_length=2, max_length=150)
    summary: str = Field(min_length=3, max_length=4000)
    parameters_json: list[dict[str, Any]] = Field(default_factory=list)
    uploaded_date: date
    storage_key: str | None = Field(default=None, max_length=512)


class LabReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    patient_id: UUID
    hospital_id: UUID | None = None
    reference_code: str
    title: str
    test_type: LabTestType
    laboratory_name: str
    ordered_by: str
    summary: str
    parameters_json: list[Any]
    uploaded_date: date
    storage_key: str | None = None
    created_at: datetime
    updated_at: datetime


class HospitalMessageCreate(BaseModel):
    """Creates an internal portal inbox message. Does not send external email."""

    model_config = ConfigDict(extra="forbid")

    patient_id: UUID
    department: str = Field(min_length=2, max_length=120)
    subject: str = Field(min_length=2, max_length=250)
    category: MessageCategory
    body: str = Field(min_length=2, max_length=6000)
    attachment_storage_key: str | None = Field(default=None, max_length=512)
    attachment_filename: str | None = Field(default=None, max_length=255)


class HospitalMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    patient_id: UUID
    hospital_id: UUID
    department: str
    subject: str
    category: MessageCategory
    body: str
    is_read: bool
    read_at: datetime | None = None
    attachment_storage_key: str | None = None
    attachment_filename: str | None = None
    sent_at: datetime


class BillCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    invoice_number: str = Field(min_length=3, max_length=80)
    patient_id: UUID
    appointment_id: UUID | None = None
    currency: str = Field(default="INR", min_length=3, max_length=3)
    total_amount: Decimal = Field(ge=Decimal("0.00"))
    paid_amount: Decimal = Field(default=Decimal("0.00"), ge=Decimal("0.00"))
    line_items_json: list[dict[str, Any]] = Field(default_factory=list)
    due_date: date | None = None
    pdf_storage_key: str | None = Field(default=None, max_length=512)

    @model_validator(mode="after")
    def validate_paid_bounds(self) -> "BillCreate":
        if self.paid_amount > self.total_amount:
            raise ValueError("paid_amount cannot exceed total_amount")
        return self


class BillResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    invoice_number: str
    patient_id: UUID
    hospital_id: UUID
    appointment_id: UUID | None = None
    currency: str
    total_amount: Decimal
    paid_amount: Decimal
    line_items_json: list[Any]
    status: BillStatus
    issued_at: datetime
    due_date: date | None = None
    pdf_storage_key: str | None = None
    updated_at: datetime
