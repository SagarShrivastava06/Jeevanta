# Jeevanta API Documentation (v0.2.0 — Phase 2 Foundation)

Base path: `/api/v1`

## Authentication Header

Protected routes require a valid Firebase ID token:
```http
Authorization: Bearer <firebase_id_token>
```

Tokens are verified server-side with the Firebase Admin SDK (`check_revoked=True`). Authorization checks read the user's authoritative `role` and `verification_status` directly from PostgreSQL.

## Standard Error Codes

| Status | Meaning |
|---|---|
| `400` | Invalid request state or unverified referenced entity |
| `401` | Missing, invalid, expired, or revoked Firebase ID token |
| `403` | Insufficient role, unverified hospital/ambulance account, non-owner access, or non-admin caller |
| `404` | Resource not found |
| `409` | Duplicate conflict (e.g., email/hospital/driver already registered) or closed status transition |
| `422` | Pydantic validation failure (including extra forbidden fields, past dates, or partial lat/lng pair) |
| `503` | `DATABASE_URL` or Firebase Admin SDK is not configured on the server |

---

## Health

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/v1/health` | Public | Runs a live `SELECT 1` probe, checks PostGIS extension presence, and reports Firebase Admin readiness. |

## Authentication & Profile

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/api/v1/auth/sync` | Firebase Token | Registers or retrieves the DB user mapped to the verified token. `patient` starts `verified`; `hospital` and `ambulance` always start `pending`. Re-syncing never elevates role or verification status. |
| `GET` | `/api/v1/auth/me` | Active DB User | Returns the authenticated user's authoritative role, verification state, and profile. |
| `PATCH` | `/api/v1/auth/profile` | Active DB User | Updates editable profile fields only (`extra="forbid"`). Cannot modify role, account status, or verification status. |
| `PATCH` | `/api/v1/auth/admin/accounts/{user_id}/verification` | **Admin Only** | Sets `verification_status` (`verified`/`rejected`/`pending`), audit fields, and syncs Firebase custom claims server-side. |

## Patients

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/v1/patients/me/summary` | `patient` | Returns real SQL aggregate counts for appointments, active emergencies, reports, labs, unread inbox messages, and unpaid bills. |
| `GET` | `/api/v1/patients/me/profile` | `patient` | Fetches the authenticated patient's profile. |
| `PUT` | `/api/v1/patients/me/profile` | `patient` | Updates the authenticated patient's profile fields. |

## Hospitals

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/v1/hospitals` | Public | Lists **verified** hospitals only. Supports `city`, `emergency_capable`, and PostGIS radius search via `lat`, `lng`, `radius_km`. |
| `GET` | `/api/v1/hospitals/me` | `hospital` (pending allowed) | Returns the calling owner's hospital profile. |
| `POST` | `/api/v1/hospitals` | `hospital` (pending allowed) | Registers a hospital profile (forced `verification_status="pending"`). |
| `GET` | `/api/v1/hospitals/{hospital_id}` | Public | Returns a single **verified** hospital. |
| `PATCH` | `/api/v1/hospitals/{hospital_id}` | Owning `hospital` | Updates facility details/location; cannot self-verify. |
| `POST` | `/api/v1/hospitals/{hospital_id}/documents` | Owning `hospital` | Records verification document metadata (`review_status="pending"`). |
| `GET` | `/api/v1/hospitals/{hospital_id}/documents` | Owning `hospital` | Lists verification documents for the caller's hospital. |
| `GET` | `/api/v1/hospitals/{hospital_id}/admin/documents` | **Admin Only** | Lists verification documents for administrative review. |
| `PATCH` | `/api/v1/hospitals/{hospital_id}/verify` | **Admin Only** | Approves/rejects a hospital, updates its owner's verification status, and syncs Firebase custom claims. |

## Ambulances

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/v1/ambulances/nearby` | Active DB User | Parameterized PostGIS search for **verified & Available** ambulance units within `radius_km`. |
| `GET` | `/api/v1/ambulances/drivers/me` | `ambulance` (pending allowed) | Returns the caller's driver profile. |
| `POST` | `/api/v1/ambulances/drivers` | `ambulance` (pending allowed) | Registers driver credentials (forced `pending`). |
| `PATCH` | `/api/v1/ambulances/drivers/{driver_id}/verify` | **Admin Only** | Approves/rejects driver credentials and syncs owner's Firebase custom claims. |
| `GET` | `/api/v1/ambulances/vehicles` | `ambulance` (pending allowed) | Lists vehicles owned by the calling driver. |
| `POST` | `/api/v1/ambulances/vehicles` | `ambulance` (pending allowed) | Registers a vehicle (forced `Offline` and `pending`). |
| `PATCH` | `/api/v1/ambulances/vehicles/{vehicle_id}` | Owning `ambulance` | Updates station/type/location/availability. Blocks setting `Available` until both driver and vehicle are verified. |
| `PATCH` | `/api/v1/ambulances/vehicles/{vehicle_id}/verify` | **Admin Only** | Approves/rejects a vehicle. Automatically sets availability to `Offline` if unverified. |

## Appointments

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/v1/appointments` | `patient` or verified `hospital` | Role-scoped appointment list (`ambulance` denied). |
| `POST` | `/api/v1/appointments` | `patient` | Books at a **verified** hospital. Rejects past dates; forces `status="Pending"`. |
| `PATCH` | `/api/v1/appointments/{appointment_id}/status` | Owning `patient` or verified `hospital` | Patients may only cancel own active appointments; verified hospitals may confirm/complete/cancel their own. |

## Emergency Requests

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/api/v1/emergencies` | `patient` | Creates an SOS request (optional PostGIS point) and appends initial `EmergencyStatusEvent`. |
| `GET` | `/api/v1/emergencies` | Active DB User | Role-scoped queue: patients see own; verified hospitals/ambulances see assigned or open unassigned requests. |
| `GET` | `/api/v1/emergencies/{request_id}` | Authorized Participant | Returns full emergency request including ordered status audit events. |
| `PATCH` | `/api/v1/emergencies/{request_id}/status` | Authorized Participant | Enforces role-specific transitions, validates verified hospital/vehicle assignments, appends `EmergencyStatusEvent`. |

## Medical Records, Internal Inbox & Bills

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/v1/medical-records/reports` | `patient` or verified `hospital` | Role-scoped medical reports. |
| `POST` | `/api/v1/medical-records/reports` | Verified `hospital` | Issues a medical report (`hospital_id` derived from caller). |
| `GET` | `/api/v1/medical-records/labs` | `patient` or verified `hospital` | Role-scoped lab reports. |
| `POST` | `/api/v1/medical-records/labs` | `patient` or verified `hospital` | Patients record self-uploaded lab metadata; verified hospitals issue reports for patients. |
| `GET` | `/api/v1/medical-records/messages` | `patient` or verified `hospital` | Lists **internal portal inbox messages** (does not send external email). |
| `POST` | `/api/v1/medical-records/messages` | Verified `hospital` | Creates an internal portal inbox message for a patient. |
| `PATCH` | `/api/v1/medical-records/messages/{message_id}/read` | Recipient `patient` | Marks an inbox message read and sets `read_at`. |
| `GET` | `/api/v1/medical-records/bills` | `patient` or verified `hospital` | Role-scoped patient bills. |
| `POST` | `/api/v1/medical-records/bills` | Verified `hospital` | Issues a bill; derives `Unpaid` / `Partially Paid` / `Paid` server-side and validates linked appointment ownership. |

## Deferred Routes

- `POST /api/v1/assistant/chat` is intentionally **not mounted** in Phase 2 (`assistant.py` returns HTTP `501`). The AI Health Guide currently runs inside `web/src/app/api/assistant/route.ts` using server-side `GEMINI_API_KEY`.
