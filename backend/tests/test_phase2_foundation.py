"""Offline Phase 2 structural and security-invariant checks (Python stdlib only)."""

from __future__ import annotations

import ast
import re
import unittest
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parent.parent
APP_ROOT = BACKEND_ROOT / "app"

EXPECTED_TABLES = {
    "users",
    "user_profiles",
    "hospitals",
    "hospital_verification_documents",
    "ambulance_drivers",
    "ambulance_vehicles",
    "appointments",
    "emergency_requests",
    "emergency_status_events",
    "medical_reports",
    "lab_reports",
    "hospital_messages",
    "bills",
}

EXPECTED_ENUMS = {
    "user_role",
    "account_status",
    "verification_status",
    "appointment_status",
    "emergency_status",
    "vehicle_availability",
    "verification_document_type",
    "report_category",
    "lab_test_type",
    "message_category",
    "bill_status",
}


class TestPhase2Foundation(unittest.TestCase):
    def test_required_files_exist(self) -> None:
        required = [
            BACKEND_ROOT / "requirements.txt",
            BACKEND_ROOT / ".env.example",
            BACKEND_ROOT.parent / "web" / ".env.example",
            BACKEND_ROOT / "alembic.ini",
            BACKEND_ROOT / "alembic" / "env.py",
            BACKEND_ROOT / "alembic" / "versions" / "20261225_0001_initial_schema.py",
            BACKEND_ROOT / "README.md",
            BACKEND_ROOT / "docs" / "DATABASE_SCHEMA.md",
            BACKEND_ROOT / "docs" / "API_DOCUMENTATION.md",
            APP_ROOT / "main.py",
            APP_ROOT / "core" / "config.py",
            APP_ROOT / "core" / "database.py",
            APP_ROOT / "core" / "security.py",
            APP_ROOT / "models" / "schema.sql",
        ]
        for path in required:
            self.assertTrue(path.is_file(), f"Missing required file: {path}")

    def test_all_python_files_parse_cleanly(self) -> None:
        py_files = list(BACKEND_ROOT.rglob("*.py"))
        self.assertGreater(len(py_files), 15)
        for path in py_files:
            source = path.read_text(encoding="utf-8")
            ast.parse(source, filename=str(path))

    def test_migration_and_schema_sql_table_parity(self) -> None:
        migration_src = (
            BACKEND_ROOT / "alembic" / "versions" / "20261225_0001_initial_schema.py"
        ).read_text(encoding="utf-8")
        schema_sql = (APP_ROOT / "models" / "schema.sql").read_text(encoding="utf-8")

        migration_tables = set(re.findall(r'op\.create_table\(\s*"([a-z_]+)"', migration_src))
        sql_tables = set(re.findall(r"CREATE TABLE ([a-z_]+)\s*\(", schema_sql))

        self.assertEqual(migration_tables, EXPECTED_TABLES)
        self.assertEqual(sql_tables, EXPECTED_TABLES)

        migration_enums = set(re.findall(r'name="([a-z_]+)"', migration_src)) & EXPECTED_ENUMS
        sql_enums = set(re.findall(r"CREATE TYPE ([a-z_]+) AS ENUM", schema_sql))
        self.assertEqual(migration_enums, EXPECTED_ENUMS)
        self.assertEqual(sql_enums, EXPECTED_ENUMS)

    def test_no_plaintext_password_columns(self) -> None:
        raw_sql = (APP_ROOT / "models" / "schema.sql").read_text(encoding="utf-8")
        sql_without_comments = "\n".join(
            line for line in raw_sql.splitlines() if not line.lstrip().startswith("--")
        ).lower()
        self.assertNotIn("password", sql_without_comments)

    def test_postgis_gist_indexes_present(self) -> None:
        schema_sql = (APP_ROOT / "models" / "schema.sql").read_text(encoding="utf-8")
        for idx_name in (
            "ix_hospitals_location_gist",
            "ix_amb_vehicles_location_gist",
            "ix_emergency_location_gist",
        ):
            self.assertIn(idx_name, schema_sql)
        self.assertGreaterEqual(schema_sql.count("GEOGRAPHY(POINT, 4326)"), 3)

    def test_cors_and_router_wiring(self) -> None:
        main_src = (APP_ROOT / "main.py").read_text(encoding="utf-8")
        self.assertNotIn('allow_methods=["*"]', main_src)
        self.assertNotIn('allow_headers=["*"]', main_src)
        self.assertIn('origin != "*"', main_src)
        for router_name in (
            "health.router",
            "auth.router",
            "patients.router",
            "hospitals.router",
            "ambulances.router",
            "appointments.router",
            "emergencies.router",
            "medical_records.router",
        ):
            self.assertIn(router_name, main_src)

    def test_no_self_verification_in_client_schemas(self) -> None:
        auth_schema = (APP_ROOT / "schemas" / "auth.py").read_text(encoding="utf-8")
        hosp_schema = (APP_ROOT / "schemas" / "hospital.py").read_text(encoding="utf-8")
        amb_schema = (APP_ROOT / "schemas" / "ambulance.py").read_text(encoding="utf-8")

        for name, src in (
            ("auth.py", auth_schema),
            ("hospital.py", hosp_schema),
            ("ambulance.py", amb_schema),
        ):
            self.assertIn('extra="forbid"', src, f"{name} should forbid unexpected fields")

        # Extract AuthSyncRequest body and confirm no verification_status/is_admin field
        tree = ast.parse(auth_schema)
        for node in tree.body:
            if isinstance(node, ast.ClassDef) and node.name in ("AuthSyncRequest", "UserProfileUpdate"):
                field_names = {
                    stmt.target.id
                    for stmt in node.body
                    if isinstance(stmt, ast.AnnAssign) and isinstance(stmt.target, ast.Name)
                }
                self.assertNotIn("verification_status", field_names)
                self.assertNotIn("role", field_names)
                self.assertNotIn("account_status", field_names)
                self.assertNotIn("is_admin", field_names)

    def test_env_examples_contain_no_real_secrets(self) -> None:
        for env_path in (BACKEND_ROOT / ".env.example", BACKEND_ROOT.parent / "web" / ".env.example"):
            content = env_path.read_text(encoding="utf-8")
            self.assertNotIn("AIza", content)
            self.assertNotIn("BEGIN PRIVATE KEY", content)
            # Ensure backend secrets never leak into web/.env.example
            if env_path.parent.name == "web":
                self.assertNotIn("FIREBASE_CREDENTIALS_PATH", content)
                self.assertNotIn("DATABASE_URL", content)
                self.assertNotIn("ADMIN_EMAILS", content)


if __name__ == "__main__":
    unittest.main()
