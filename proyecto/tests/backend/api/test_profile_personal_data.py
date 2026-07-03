"""Tests F-015 profile-personal-data (R-001 a R-005) — Lotes L1-L3.

Spec: proyecto/docs/specs/profile-personal-data.md
Plan: proyecto/progress/plan_profile-personal-data.md (GATE 1.5 aprobado 2026-07-04)

Naming convention: `test_R_<id>_<sub>_<descripcion>`.
Patrón: httpx AsyncClient + JWT HS256 de test + AsyncMock de sesión BD
(mismo que tests/backend/api/test_user.py).

Autoría: qa-engineer, F-015 Fase B.
"""
from __future__ import annotations

import datetime as dt
import re
from pathlib import Path
from unittest.mock import patch, AsyncMock, MagicMock

import pytest
from httpx import AsyncClient, ASGITransport
from jose import jwt

from main import app

TEST_SECRET = "test-jwt-secret-for-unit-tests"
TEST_USER_ID = "550e8400-e29b-41d4-a716-446655440000"
TEST_EMAIL = "test@example.com"

# proyecto/ = tests/backend/api/ → 3 niveles arriba
PROYECTO_DIR = Path(__file__).resolve().parents[3]
MIGRATION_FILE = PROYECTO_DIR / "infra" / "migrations" / "add_personal_data_to_user_profiles.sql"

BASE_PROFILE_ROW = {
    "id": TEST_USER_ID,
    "display_name": None,
    "currency": "EUR",
    "risk_profile": None,
    "created_at": "2026-06-30T00:00:00Z",
    "updated_at": "2026-06-30T00:00:00Z",
}
BASE_PREFS_ROW = {
    "user_id": TEST_USER_ID,
    "theme": "light",
    "language": "es",
    "default_portfolio_id": None,
    "onboarding_completed": False,
    "updated_at": "2026-06-30T00:00:00Z",
}


def _token(payload: dict | None = None) -> str:
    base = {"sub": TEST_USER_ID, "email": TEST_EMAIL, "aud": "authenticated"}
    if payload:
        base.update(payload)
    return jwt.encode(base, TEST_SECRET, algorithm="HS256")


def _auth_headers() -> dict:
    return {"Authorization": f"Bearer {_token()}"}


@pytest.fixture(autouse=True)
def _mock_jwt_secret():
    with patch("core.auth.get_settings") as mock:
        mock.return_value.supabase_jwt_secret = TEST_SECRET
        yield


@pytest.fixture
async def async_client():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


def _result_with_row(row: dict | None) -> MagicMock:
    res = MagicMock()
    res.mappings.return_value.first.return_value = row
    return res


def _override_session(mock_db):
    from db.session import get_session

    async def override():
        yield mock_db

    app.dependency_overrides[get_session] = override
    return get_session


# ============================================================================
# L1 — R-001: esquema ampliado
# ============================================================================


def test_R_001_1_modelo_expone_columnas_personales():
    """R-001.1 — UserProfile expone first_name/last_name/birth_date nullable."""
    from models.user_profile import UserProfile
    from sqlalchemy import Date, String

    cols = UserProfile.__table__.columns

    assert "first_name" in cols, "user_profiles debe tener columna first_name"
    assert "last_name" in cols, "user_profiles debe tener columna last_name"
    assert "birth_date" in cols, "user_profiles debe tener columna birth_date"

    assert cols["first_name"].nullable, "first_name debe ser nullable"
    assert cols["last_name"].nullable, "last_name debe ser nullable"
    assert cols["birth_date"].nullable, "birth_date debe ser nullable"

    assert isinstance(cols["first_name"].type, String) and cols["first_name"].type.length == 80
    assert isinstance(cols["last_name"].type, String) and cols["last_name"].type.length == 120
    assert isinstance(cols["birth_date"].type, Date)


def test_R_001_2_migracion_sql_existe_y_es_correcta():
    """R-001.2 — la migración SQL está versionada en proyecto/infra/migrations/."""
    assert MIGRATION_FILE.exists(), f"Falta el fichero de migración: {MIGRATION_FILE}"
    sql = MIGRATION_FILE.read_text(encoding="utf-8").lower()

    assert "alter table" in sql and "user_profiles" in sql
    assert re.search(r"add column\s+first_name\s+varchar\(80\)", sql)
    assert re.search(r"add column\s+last_name\s+varchar\(120\)", sql)
    assert re.search(r"add column\s+birth_date\s+date", sql)
    # CHECK de rango: >= 1900-01-01 y <= CURRENT_DATE
    assert "check" in sql and "1900-01-01" in sql and "current_date" in sql


# ============================================================================
# L1 — R-002: GET /user/me expone los campos
# ============================================================================


@pytest.mark.asyncio
async def test_R_002_1_get_me_devuelve_campos_null_por_defecto(async_client):
    """R-002.1 — perfil sin datos personales → campos presentes y null."""
    mock_db = AsyncMock()
    mock_db.execute.side_effect = [
        _result_with_row(dict(BASE_PROFILE_ROW)),
        _result_with_row(dict(BASE_PREFS_ROW)),
    ]
    dep = _override_session(mock_db)
    try:
        response = await async_client.get("/api/v1/user/me", headers=_auth_headers())
        assert response.status_code == 200, response.text
        profile = response.json()["profile"]
        assert "first_name" in profile and profile["first_name"] is None
        assert "last_name" in profile and profile["last_name"] is None
        assert "birth_date" in profile and profile["birth_date"] is None
    finally:
        app.dependency_overrides.pop(dep, None)


@pytest.mark.asyncio
async def test_R_002_2_get_me_devuelve_valores_informados(async_client):
    """R-002.2 — perfil con datos → se devuelven; birth_date en ISO YYYY-MM-DD."""
    row = dict(
        BASE_PROFILE_ROW,
        first_name="Miguel",
        last_name="Fernández García",
        birth_date=dt.date(1985, 3, 14),
    )
    mock_db = AsyncMock()
    mock_db.execute.side_effect = [
        _result_with_row(row),
        _result_with_row(dict(BASE_PREFS_ROW)),
    ]
    dep = _override_session(mock_db)
    try:
        response = await async_client.get("/api/v1/user/me", headers=_auth_headers())
        assert response.status_code == 200, response.text
        profile = response.json()["profile"]
        assert profile["first_name"] == "Miguel"
        assert profile["last_name"] == "Fernández García"
        assert profile["birth_date"] == "1985-03-14"
    finally:
        app.dependency_overrides.pop(dep, None)


# ============================================================================
# L2 — R-003: PATCH persiste con normalización
# ============================================================================


def _patch_result_row(**overrides) -> dict:
    row = dict(
        BASE_PROFILE_ROW,
        first_name=None,
        last_name=None,
        birth_date=None,
    )
    row.update(overrides)
    return row


@pytest.mark.asyncio
async def test_R_003_1_patch_persiste_y_normaliza_trim(async_client):
    """R-003.1 — PATCH con los 3 campos: UPDATE los incluye y aplica trim."""
    mock_db = AsyncMock()
    mock_db.execute.return_value = _result_with_row(
        _patch_result_row(
            first_name="Miguel", last_name="Fernández García",
            birth_date=dt.date(1985, 3, 14),
        )
    )
    dep = _override_session(mock_db)
    try:
        response = await async_client.patch(
            "/api/v1/user/profile",
            headers=_auth_headers(),
            json={
                "first_name": "  Miguel ",
                "last_name": "Fernández García",
                "birth_date": "1985-03-14",
            },
        )
        assert response.status_code == 200, response.text

        assert mock_db.execute.await_count == 1
        sql_arg, params = mock_db.execute.await_args.args
        sql_text = str(sql_arg)
        assert "first_name" in sql_text and "last_name" in sql_text and "birth_date" in sql_text
        assert params["first_name"] == "Miguel", "trim no aplicado a first_name"
        assert params["last_name"] == "Fernández García"
        assert params["birth_date"] == dt.date(1985, 3, 14)

        body = response.json()
        assert body["first_name"] == "Miguel"
        assert body["birth_date"] == "1985-03-14"
    finally:
        app.dependency_overrides.pop(dep, None)


@pytest.mark.asyncio
async def test_R_003_2_patch_string_vacio_guarda_null(async_client):
    """R-003.2 — first_name con solo espacios → se persiste NULL."""
    mock_db = AsyncMock()
    mock_db.execute.return_value = _result_with_row(_patch_result_row())
    dep = _override_session(mock_db)
    try:
        response = await async_client.patch(
            "/api/v1/user/profile",
            headers=_auth_headers(),
            json={"first_name": "   "},
        )
        assert response.status_code == 200, response.text
        _, params = mock_db.execute.await_args.args
        assert params["first_name"] is None, "solo-espacios debe normalizarse a NULL"
    finally:
        app.dependency_overrides.pop(dep, None)


@pytest.mark.asyncio
async def test_R_003_3_patch_longitud_excesiva_422(async_client):
    """R-003.3 — 81/121 caracteres → 422 sin tocar BD."""
    mock_db = AsyncMock()
    dep = _override_session(mock_db)
    try:
        r1 = await async_client.patch(
            "/api/v1/user/profile", headers=_auth_headers(),
            json={"first_name": "x" * 81},
        )
        r2 = await async_client.patch(
            "/api/v1/user/profile", headers=_auth_headers(),
            json={"last_name": "x" * 121},
        )
        assert r1.status_code == 422, r1.text
        assert r2.status_code == 422, r2.text
        assert mock_db.execute.await_count == 0, "validación debe cortar antes de la BD"
    finally:
        app.dependency_overrides.pop(dep, None)


# ============================================================================
# L2 — R-004: birth_date inválida → 422
# ============================================================================


@pytest.mark.asyncio
async def test_R_004_1_birth_date_futura_422(async_client):
    mock_db = AsyncMock()
    dep = _override_session(mock_db)
    manana = (dt.date.today() + dt.timedelta(days=1)).isoformat()
    try:
        response = await async_client.patch(
            "/api/v1/user/profile", headers=_auth_headers(),
            json={"birth_date": manana},
        )
        assert response.status_code == 422, response.text
        assert mock_db.execute.await_count == 0
    finally:
        app.dependency_overrides.pop(dep, None)


@pytest.mark.asyncio
async def test_R_004_2_birth_date_anterior_1900_422(async_client):
    mock_db = AsyncMock()
    dep = _override_session(mock_db)
    try:
        response = await async_client.patch(
            "/api/v1/user/profile", headers=_auth_headers(),
            json={"birth_date": "1899-12-31"},
        )
        assert response.status_code == 422, response.text
        assert mock_db.execute.await_count == 0
    finally:
        app.dependency_overrides.pop(dep, None)


@pytest.mark.asyncio
async def test_R_004_3_birth_date_malformada_422(async_client):
    mock_db = AsyncMock()
    dep = _override_session(mock_db)
    try:
        for bad in ("14/03/1985", "ayer"):
            response = await async_client.patch(
                "/api/v1/user/profile", headers=_auth_headers(),
                json={"birth_date": bad},
            )
            assert response.status_code == 422, f"{bad!r}: {response.text}"
        assert mock_db.execute.await_count == 0
    finally:
        app.dependency_overrides.pop(dep, None)


@pytest.mark.asyncio
async def test_R_004_4_birth_date_null_borra_dato(async_client):
    """R-004.4 — birth_date: null explícito → 200 y UPDATE con NULL."""
    mock_db = AsyncMock()
    mock_db.execute.return_value = _result_with_row(_patch_result_row())
    dep = _override_session(mock_db)
    try:
        response = await async_client.patch(
            "/api/v1/user/profile", headers=_auth_headers(),
            json={"birth_date": None},
        )
        assert response.status_code == 200, response.text
        assert mock_db.execute.await_count == 1
        _, params = mock_db.execute.await_args.args
        assert "birth_date" in params and params["birth_date"] is None
    finally:
        app.dependency_overrides.pop(dep, None)


# ============================================================================
# L3 — R-005: export GDPR incluye los campos y serializa date
# ============================================================================


@pytest.mark.asyncio
async def test_R_005_1_export_incluye_campos_e_iso_date(async_client):
    """R-005.1 — export con birth_date (datetime.date) no rompe y sale en ISO."""
    profile_row = dict(
        BASE_PROFILE_ROW,
        first_name="Miguel",
        last_name="Fernández García",
        birth_date=dt.date(1985, 3, 14),
    )

    def _rows_result(rows: list[dict]) -> MagicMock:
        res = MagicMock()
        res.mappings.return_value.all.return_value = rows
        return res

    mock_db = AsyncMock()
    # Orden de queries en export_user_data: profile, prefs, portfolios,
    # analysis_history, alerts, chat_history.
    mock_db.execute.side_effect = [
        _rows_result([profile_row]),
        _rows_result([dict(BASE_PREFS_ROW)]),
        _rows_result([]),
        _rows_result([]),
        _rows_result([]),
        _rows_result([]),
    ]
    dep = _override_session(mock_db)
    try:
        response = await async_client.get("/api/v1/user/export", headers=_auth_headers())
        assert response.status_code == 200, response.text
        profile = response.json()["profile"]
        assert profile["first_name"] == "Miguel"
        assert profile["last_name"] == "Fernández García"
        assert profile["birth_date"] == "1985-03-14", (
            "birth_date debe serializarse como ISO YYYY-MM-DD (rama date en jsonable)"
        )
    finally:
        app.dependency_overrides.pop(dep, None)
