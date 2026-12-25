from datetime import datetime, timezone
from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.clinical import Appointment, Bill, HospitalMessage, LabReport, MedicalReport
from app.models.enums import BillStatus, UserRole, VerificationStatus
from app.models.hospital import Hospital
from app.models.user import User
from app.schemas.medical import (
    BillCreate,
    BillResponse,
    HospitalMessageCreate,
    HospitalMessageResponse,
    LabReportCreate,
    LabReportResponse,
    MedicalReportCreate,
    MedicalReportResponse,
)

router = APIRouter(prefix="/medical-records", tags=["medical-records"])


def _get_verified_hospital(db: Session, user: User) -> Hospital:
    if user.role != UserRole.HOSPITAL or user.verification_status != VerificationStatus.VERIFIED:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Verified hospital account required.",
        )
    hospital = db.execute(select(Hospital).where(Hospital.owner_user_id == user.id)).scalar_one_or_none()
    if hospital is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No hospital profile registered for this account.",
        )
    return hospital


def _ensure_patient_exists(db: Session, patient_id: UUID) -> User:
    patient = db.execute(
        select(User).where(User.id == patient_id, User.role == UserRole.PATIENT)
    ).scalar_one_or_none()
    if patient is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient account not found.")
    return patient


@router.get("/reports", response_model=list[MedicalReportResponse])
def list_medical_reports(
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[MedicalReportResponse]:
    stmt = select(MedicalReport).order_by(MedicalReport.report_date.desc(), MedicalReport.created_at.desc())
    if current_user.role == UserRole.PATIENT:
        stmt = stmt.where(MedicalReport.patient_id == current_user.id)
    elif current_user.role == UserRole.HOSPITAL:
        hospital = _get_verified_hospital(db, current_user)
        stmt = stmt.where(MedicalReport.hospital_id == hospital.id)
    else:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    rows = db.execute(stmt.limit(limit).offset(offset)).scalars().all()
    return [MedicalReportResponse.model_validate(r) for r in rows]


@router.post("/reports", response_model=MedicalReportResponse, status_code=status.HTTP_201_CREATED)
def create_medical_report(
    payload: MedicalReportCreate,
    hospital_user: User = Depends(require_roles(UserRole.HOSPITAL)),
    db: Session = Depends(get_db),
) -> MedicalReportResponse:
    hospital = _get_verified_hospital(db, hospital_user)
    _ensure_patient_exists(db, payload.patient_id)

    report = MedicalReport(
        patient_id=payload.patient_id,
        hospital_id=hospital.id,
        reference_code=payload.reference_code.strip(),
        title=payload.title.strip(),
        doctor_name=payload.doctor_name.strip(),
        category=payload.category,
        summary=payload.summary.strip(),
        findings_json=payload.findings_json,
        recommendations_json=payload.recommendations_json,
        report_date=payload.report_date,
        storage_key=payload.storage_key.strip() if payload.storage_key else None,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return MedicalReportResponse.model_validate(report)


@router.get("/labs", response_model=list[LabReportResponse])
def list_lab_reports(
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[LabReportResponse]:
    stmt = select(LabReport).order_by(LabReport.uploaded_date.desc(), LabReport.created_at.desc())
    if current_user.role == UserRole.PATIENT:
        stmt = stmt.where(LabReport.patient_id == current_user.id)
    elif current_user.role == UserRole.HOSPITAL:
        hospital = _get_verified_hospital(db, current_user)
        stmt = stmt.where(LabReport.hospital_id == hospital.id)
    else:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    rows = db.execute(stmt.limit(limit).offset(offset)).scalars().all()
    return [LabReportResponse.model_validate(r) for r in rows]


@router.post("/labs", response_model=LabReportResponse, status_code=status.HTTP_201_CREATED)
def create_lab_report(
    payload: LabReportCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LabReportResponse:
    """
    - Patients can store their own lab report metadata (hospital_id=None).
    - Verified hospitals can issue lab reports for a patient (hospital_id forced to caller's hospital).
    """
    if current_user.role == UserRole.PATIENT:
        target_patient_id = current_user.id
        hospital_id = None
    elif current_user.role == UserRole.HOSPITAL:
        hospital = _get_verified_hospital(db, current_user)
        if payload.patient_id is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="patient_id is required when a hospital issues a lab report.",
            )
        _ensure_patient_exists(db, payload.patient_id)
        target_patient_id = payload.patient_id
        hospital_id = hospital.id
    else:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    lab = LabReport(
        patient_id=target_patient_id,
        hospital_id=hospital_id,
        reference_code=payload.reference_code.strip(),
        title=payload.title.strip(),
        test_type=payload.test_type,
        laboratory_name=payload.laboratory_name.strip(),
        ordered_by=payload.ordered_by.strip(),
        summary=payload.summary.strip(),
        parameters_json=payload.parameters_json,
        uploaded_date=payload.uploaded_date,
        storage_key=payload.storage_key.strip() if payload.storage_key else None,
    )
    db.add(lab)
    db.commit()
    db.refresh(lab)
    return LabReportResponse.model_validate(lab)


@router.get("/messages", response_model=list[HospitalMessageResponse])
def list_hospital_messages(
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[HospitalMessageResponse]:
    """Lists internal portal inbox messages (does not represent external email delivery)."""
    stmt = select(HospitalMessage).order_by(HospitalMessage.sent_at.desc())
    if current_user.role == UserRole.PATIENT:
        stmt = stmt.where(HospitalMessage.patient_id == current_user.id)
    elif current_user.role == UserRole.HOSPITAL:
        hospital = _get_verified_hospital(db, current_user)
        stmt = stmt.where(HospitalMessage.hospital_id == hospital.id)
    else:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    rows = db.execute(stmt.limit(limit).offset(offset)).scalars().all()
    return [HospitalMessageResponse.model_validate(m) for m in rows]


@router.post("/messages", response_model=HospitalMessageResponse, status_code=status.HTTP_201_CREATED)
def send_hospital_message(
    payload: HospitalMessageCreate,
    hospital_user: User = Depends(require_roles(UserRole.HOSPITAL)),
    db: Session = Depends(get_db),
) -> HospitalMessageResponse:
    """Stores an internal portal inbox message from a verified hospital to a patient."""
    hospital = _get_verified_hospital(db, hospital_user)
    _ensure_patient_exists(db, payload.patient_id)

    message = HospitalMessage(
        patient_id=payload.patient_id,
        hospital_id=hospital.id,
        department=payload.department.strip(),
        subject=payload.subject.strip(),
        category=payload.category,
        body=payload.body.strip(),
        attachment_storage_key=(
            payload.attachment_storage_key.strip() if payload.attachment_storage_key else None
        ),
        attachment_filename=payload.attachment_filename.strip() if payload.attachment_filename else None,
        is_read=False,
    )
    db.add(message)
    db.commit()
    db.refresh(message)
    return HospitalMessageResponse.model_validate(message)


@router.patch("/messages/{message_id}/read", response_model=HospitalMessageResponse)
def mark_message_read(
    message_id: UUID,
    patient: User = Depends(require_roles(UserRole.PATIENT)),
    db: Session = Depends(get_db),
) -> HospitalMessageResponse:
    message = db.execute(select(HospitalMessage).where(HospitalMessage.id == message_id)).scalar_one_or_none()
    if message is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found.")
    if message.patient_id != patient.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    if not message.is_read:
        message.is_read = True
        message.read_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(message)
    return HospitalMessageResponse.model_validate(message)


@router.get("/bills", response_model=list[BillResponse])
def list_bills(
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[BillResponse]:
    stmt = select(Bill).order_by(Bill.issued_at.desc())
    if current_user.role == UserRole.PATIENT:
        stmt = stmt.where(Bill.patient_id == current_user.id)
    elif current_user.role == UserRole.HOSPITAL:
        hospital = _get_verified_hospital(db, current_user)
        stmt = stmt.where(Bill.hospital_id == hospital.id)
    else:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied.")

    rows = db.execute(stmt.limit(limit).offset(offset)).scalars().all()
    return [BillResponse.model_validate(b) for b in rows]


@router.post("/bills", response_model=BillResponse, status_code=status.HTTP_201_CREATED)
def issue_bill(
    payload: BillCreate,
    hospital_user: User = Depends(require_roles(UserRole.HOSPITAL)),
    db: Session = Depends(get_db),
) -> BillResponse:
    hospital = _get_verified_hospital(db, hospital_user)
    _ensure_patient_exists(db, payload.patient_id)

    if payload.appointment_id is not None:
        appt = db.execute(
            select(Appointment.id).where(
                Appointment.id == payload.appointment_id,
                Appointment.hospital_id == hospital.id,
                Appointment.patient_id == payload.patient_id,
            )
        ).scalar_one_or_none()
        if appt is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Referenced appointment does not match this hospital and patient.",
            )

    if payload.paid_amount >= payload.total_amount and payload.total_amount > Decimal("0.00"):
        derived_status = BillStatus.PAID
    elif payload.paid_amount > Decimal("0.00"):
        derived_status = BillStatus.PARTIALLY_PAID
    else:
        derived_status = BillStatus.UNPAID

    bill = Bill(
        invoice_number=payload.invoice_number.strip(),
        patient_id=payload.patient_id,
        hospital_id=hospital.id,
        appointment_id=payload.appointment_id,
        currency=payload.currency.upper(),
        total_amount=payload.total_amount,
        paid_amount=payload.paid_amount,
        line_items_json=payload.line_items_json,
        status=derived_status,
        due_date=payload.due_date,
        pdf_storage_key=payload.pdf_storage_key.strip() if payload.pdf_storage_key else None,
    )
    db.add(bill)
    db.commit()
    db.refresh(bill)
    return BillResponse.model_validate(bill)
