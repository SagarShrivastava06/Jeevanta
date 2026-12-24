# Jeevanta FastAPI Backend

Python FastAPI service scaffold designed for **PostgreSQL + PostGIS**, **Firebase Admin JWT verification**, and server-side **Gemini API** access.

> **Note:** The AI Studio container runs Node.js (`web/`). Run this FastAPI service locally or deploy it to a Python host (e.g., Cloud Run, Railway, Render) and point `NEXT_PUBLIC_API_BASE_URL` in `web/.env.local` to the deployed `/api/v1` base URL.

## Local Setup

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Apply schema.sql to a PostgreSQL 15+ database with PostGIS enabled:
psql "$DATABASE_URL" -f app/models/schema.sql
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## Endpoints (`/api/v1`)

- `GET /health` — Service health check
- `GET /hospitals` — Participating hospitals (supports `lat`, `lng`, `radius_km` PostGIS filter)
- `GET /appointments` / `POST /appointments` — Role-scoped appointment requests
- `POST /emergencies/sos` / `GET /emergencies` / `PATCH /emergencies/{id}/status` — Emergency SOS dispatch lifecycle
- `POST /assistant` — Server-side Gemini health information endpoint
