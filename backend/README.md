# Jeevanta Backend API (Phase 2 Foundation)

FastAPI backend for **Jeevanta — Smart Healthcare & Emergency Response Ecosystem**, built with SQLAlchemy 2.0, PostgreSQL + PostGIS, Alembic migrations, Pydantic v2, and Firebase Admin SDK token verification.

## Architecture Overview

```text
backend/
├── alembic/
│   ├── env.py                               # Dynamic DATABASE_URL, excludes PostGIS system tables
│   ├── script.py.mako
│   └── versions/
│       └── 20261225_0001_initial_schema.py  # PostGIS, 11 enums, 13 tables, constraints, GIST indexes
├── alembic.ini
├── app/
│   ├── core/
│   │   ├── config.py                        # Pydantic BaseSettings from environment / .env
│   │   ├── database.py                      # Lazy SQLAlchemy engine, get_db(), SELECT 1 + PostGIS probe
│   │   └── security.py                      # Firebase Admin SDK verification, RBAC, require_admin
│   ├── models/
│   │   ├── enums.py                         # Shared Python/PostgreSQL enums
│   │   ├── user.py                          # User, UserProfile
│   │   ├── hospital.py                      # Hospital, HospitalVerificationDocument
│   │   ├── ambulance.py                     # AmbulanceDriver, AmbulanceVehicle
│   │   ├── clinical.py                      # Appointment, EmergencyRequest, EmergencyStatusEvent,
│   │   │                                    # MedicalReport, LabReport, HospitalMessage, Bill
│   │   └── schema.sql                       # Reference SQL mirroring Alembic revision 20261225_0001
│   ├── schemas/                             # Strict Pydantic v2 request/response schemas (extra="forbid")
│   ├── routers/
│   │   ├── health.py                        # GET /api/v1/health (real DB/PostGIS/Firebase readiness)
│   │   ├── auth.py                          # POST /auth/sync, GET /auth/me, PATCH /auth/profile, admin verify
│   │   ├── patients.py                      # Patient summary counts & profile endpoints
│   │   ├── hospitals.py                     # Verified directory, PostGIS radius search, docs, admin verify
│   │   ├── ambulances.py                    # Nearby units, driver/vehicle registration, admin verify
│   │   ├── appointments.py                  # Patient booking & role-guarded status transitions
│   │   ├── emergencies.py                   # SOS creation, role-scoped dispatch queue, audit timeline
│   │   ├── medical_records.py               # Medical reports, lab reports, internal inbox messages, bills
│   │   └── assistant.py                     # Disabled stub (HTTP 501; AI lives in web/src/app/api/assistant)
│   └── main.py                              # FastAPI app factory, hardened CORS, /api/v1 router registration
├── docs/
│   ├── DATABASE_SCHEMA.md                   # Detailed ER relationships, tables, constraints, PostGIS notes
│   └── API_DOCUMENTATION.md                 # Complete endpoint reference, auth rules, status codes
├── tests/
│   └── test_phase2_foundation.py            # Offline stdlib structural & security invariant tests
├── .env.example
└── requirements.txt
```

## Security & Role Verification Model

- **No plaintext passwords:** Identity and password management remain strictly inside Firebase Authentication. PostgreSQL stores only the mapped `firebase_uid` and email.
- **No self-escalation:** Calling `POST /api/v1/auth/sync` creates:
  - `patient` accounts with `verification_status = "verified"`.
  - `hospital` and `ambulance` accounts **always** with `verification_status = "pending"`.
  - Subsequent calls to `/auth/sync` never overwrite `role` or `verification_status`.
- **Database-backed RBAC:** Every protected route validates the Firebase ID token (`check_revoked=True`) and loads the authoritative `users` row from PostgreSQL. Client-supplied roles or verification flags are ignored/rejected (`extra="forbid"`).
- **Administrator approval:** Only callers carrying a server-assigned Firebase custom claim (`admin: true`) or a verified email listed in `ADMIN_EMAILS` can approve or reject hospital/ambulance accounts, hospitals, drivers, and vehicles. Approvals write `verified_by_uid`, `verified_at`, and sync Firebase custom claims server-side.
- **Honest failure states:** If `DATABASE_URL` or Firebase Admin credentials are unset, the API explicitly returns HTTP `503 Service Unavailable` rather than faking persistence or authentication.
- **Internal messages:** `hospital_messages` stores internal portal inbox records only. No external email/SMS provider is wired in Phase 2.
- **Hardened CORS:** Wildcard `*` origins are stripped while `allow_credentials=True`; only explicitly configured origins (`CORS_ORIGINS`), standard methods, and `Authorization`/`Content-Type` headers are allowed.

## Local Setup Instructions

### 1. Prerequisites
- Python 3.11+
- PostgreSQL 15+ with the **PostGIS** extension installed
- A Firebase project with Authentication enabled and a service account JSON key (kept outside version control)

### 2. Create Virtual Environment & Install Dependencies
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
```

### 3. Configure Environment Variables
```bash
cp .env.example .env
```
Fill in:
- `DATABASE_URL` — e.g. `postgresql+psycopg2://jeevanta:your_password@localhost:5432/jeevanta`
- `CORS_ORIGINS` — e.g. `http://localhost:3000`
- `FIREBASE_PROJECT_ID` — your Firebase project ID
- `FIREBASE_CREDENTIALS_PATH` — path to your Firebase Admin service account JSON file (outside git)
- `ADMIN_EMAILS` — comma-separated list of verified administrator email addresses

Never commit `.env` or any service account JSON file to git.

### 4. Enable PostGIS & Run Migrations
```bash
psql "$DATABASE_URL" -c "CREATE EXTENSION IF NOT EXISTS postgis;"
alembic upgrade head
```

### 5. Run the FastAPI Server
```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
Interactive OpenAPI docs will be available locally at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- Health probe: `http://localhost:8000/api/v1/health`

### 6. Run Offline Verification Tests
```bash
# From the repository root:
python3 -m unittest discover -s backend/tests -v
```
When PostgreSQL and Python dependencies are installed locally, you can also run `pytest` against a dedicated test database.

## Preview Environment Note
The current cloud workspace preview does not include a running PostgreSQL/PostGIS database, installed third-party Python packages, or Firebase Admin credentials. Live database migrations, Firebase token verification, and end-to-end API calls must be executed in a local or provisioned staging environment with the variables above configured.
