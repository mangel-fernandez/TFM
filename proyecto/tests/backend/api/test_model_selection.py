"""Tests F-019 chat-model-selection — R-001, R-002, R-003, R-004, R-005.

Spec: proyecto/docs/specs/model-selection.md
Plan: proyecto/progress/plan_model-selection.md (GATE 1.5)
Naming convention: `test_R_<id>_<sub>_<descripcion>`.

Autoría: qa-engineer, F-019 Fase B — Lotes L1 (R-001+R-002), L2 (R-003+R-004), L3 (R-005).
"""
from __future__ import annotations

from unittest.mock import patch, AsyncMock, MagicMock

import pytest
from httpx import AsyncClient, ASGITransport
import jwt

from main import app

TEST_SECRET = "test-jwt-secret-for-unit-tests"
TEST_USER_ID = "550e8400-e29b-41d4-a716-446655440000"
TEST_EMAIL = "test@example.com"

VALID_MODEL = "qwen/qwen4-35b-a3b"
DEFAULT_MODEL = "nvidia/nemotron-3.5-lightning-30b-a3b"


def _token(payload: dict | None = None) -> str:
    base = {"sub": TEST_USER_ID, "email": TEST_EMAIL, "aud": "authenticated"}
    if payload:
        base.update(payload)
    return jwt.encode(base, TEST_SECRET, algorithm="HS256")


def _auth_headers() -> dict:
    return {"Authorization": f"Bearer {_token()}"}


def _prefs_row(**overrides) -> dict:
    row = {
        "user_id": TEST_USER_ID,
        "theme": "light",
        "language": "es",
        "default_portfolio_id": None,
        "llm_model": None,
        "onboarding_completed": False,
        "updated_at": "2026-07-04T00:00:00Z",
    }
    row.update(overrides)
    return row


def _profile_row() -> dict:
    return {
        "id": TEST_USER_ID,
        "display_name": None,
        "first_name": None,
        "last_name": None,
        "birth_date": None,
        "currency": "EUR",
        "risk_profile": None,
        "created_at": "2026-06-30T00:00:00Z",
        "updated_at": "2026-06-30T00:00:00Z",
    }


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


def _override_session(mock_db):
    from db.session import get_session

    async def override():
        yield mock_db

    app.dependency_overrides[get_session] = override
    return get_session


# ============================================================================
# R-001 — Esquema: columna llm_model expuesta por modelo y API
# ============================================================================


def test_R_001_1_modelo_sqlalchemy_expone_llm_model():
    """R-001.1 — UserPreferences tiene columna llm_model varchar(120) nullable."""
    from models.user_preferences import UserPreferences

    col = UserPreferences.__table__.columns.get("llm_model")
    assert col is not None, "user_preferences debe tener columna llm_model"
    assert col.nullable is True, "llm_model debe ser nullable (NULL = default servidor)"
    assert col.type.length == 120, "llm_model debe ser varchar(120)"


@pytest.mark.asyncio
async def test_R_001_2_get_me_devuelve_llm_model(async_client):
    """R-001.2 — GET /user/me incluye preferences.llm_model (null si no informado)."""
    mock_db = AsyncMock()
    profile_result = MagicMock()
    profile_result.mappings.return_value.first.return_value = _profile_row()
    prefs_result = MagicMock()
    prefs_result.mappings.return_value.first.return_value = _prefs_row()
    mock_db.execute.side_effect = [profile_result, prefs_result]

    key = _override_session(mock_db)
    try:
        response = await async_client.get("/api/v1/user/me", headers=_auth_headers())
        assert response.status_code == 200
        prefs = response.json()["preferences"]
        assert "llm_model" in prefs, "preferences debe incluir llm_model"
        assert prefs["llm_model"] is None
    finally:
        app.dependency_overrides.pop(key, None)


# ============================================================================
# R-002 — GET /chat/models (público, whitelist ∩ catálogo)
# ============================================================================


@pytest.mark.asyncio
async def test_R_002_1_get_chat_models_publico(async_client):
    """R-002.1 — GET /chat/models sin auth → 200 con default y models[{id,label,description}]."""
    response = await async_client.get("/api/v1/chat/models")
    assert response.status_code == 200
    body = response.json()
    assert "default" in body and isinstance(body["default"], str)
    assert isinstance(body["models"], list) and len(body["models"]) >= 1
    for m in body["models"]:
        assert set(m) == {"id", "label", "description"}
        assert m["id"] and m["label"] and m["description"]


@pytest.mark.asyncio
async def test_R_002_2_whitelist_recortada_filtra(async_client):
    """R-002.2 — Con LLM_ALLOWED_MODELS recortada solo se sirven esos modelos."""
    with patch("services.model_catalog.get_settings") as mock:
        mock.return_value.llm_allowed_models = (
            "nvidia/nemotron-3.5-lightning-30b-a3b,qwen/qwen4-35b-a3b"
        )
        mock.return_value.llm_model = DEFAULT_MODEL
        response = await async_client.get("/api/v1/chat/models")
    assert response.status_code == 200
    ids = [m["id"] for m in response.json()["models"]]
    assert ids == ["nvidia/nemotron-3.5-lightning-30b-a3b", "qwen/qwen4-35b-a3b"]


@pytest.mark.asyncio
async def test_R_002_3_whitelist_mal_formada_parseo_tolerante(async_client):
    """R-002.3 — Entradas vacías/espacios/desconocidas se descartan sin error."""
    with patch("services.model_catalog.get_settings") as mock:
        mock.return_value.llm_allowed_models = (
            "  ,, nvidia/nemotron-3.5-lightning-30b-a3b ,  modelo/inexistente , ,"
        )
        mock.return_value.llm_model = DEFAULT_MODEL
        response = await async_client.get("/api/v1/chat/models")
    assert response.status_code == 200
    ids = [m["id"] for m in response.json()["models"]]
    assert ids == ["nvidia/nemotron-3.5-lightning-30b-a3b"], (
        "solo el modelo válido del CSV debe sobrevivir al parseo"
    )


# ============================================================================
# R-003 — PATCH /user/preferences con llm_model validado por whitelist
# ============================================================================


@pytest.mark.asyncio
async def test_R_003_1_patch_llm_model_valido_persiste(async_client):
    """R-003.1 — PATCH con modelo de la whitelist → 200 y se persiste."""
    mock_db = AsyncMock()
    update_result = MagicMock()
    update_result.mappings.return_value.first.return_value = _prefs_row(
        llm_model=VALID_MODEL
    )
    mock_db.execute.return_value = update_result

    key = _override_session(mock_db)
    try:
        response = await async_client.patch(
            "/api/v1/user/preferences",
            headers=_auth_headers(),
            json={"llm_model": VALID_MODEL},
        )
        assert response.status_code == 200, response.text
        assert response.json()["llm_model"] == VALID_MODEL
        # El UPDATE debe incluir la columna llm_model.
        sql = str(mock_db.execute.call_args_list[0].args[0])
        assert "llm_model" in sql
    finally:
        app.dependency_overrides.pop(key, None)


@pytest.mark.asyncio
async def test_R_003_2_patch_llm_model_invalido_422(async_client):
    """R-003.2 — Modelo fuera de whitelist / "" / 300 chars → 422 sin persistir."""
    mock_db = AsyncMock()
    key = _override_session(mock_db)
    try:
        for bad in ["foo/evil-model", "", "x" * 300]:
            response = await async_client.patch(
                "/api/v1/user/preferences",
                headers=_auth_headers(),
                json={"llm_model": bad},
            )
            assert response.status_code == 422, (
                f"llm_model={bad!r} debe rechazarse con 422, got {response.status_code}"
            )
        mock_db.execute.assert_not_called()
    finally:
        app.dependency_overrides.pop(key, None)


@pytest.mark.asyncio
async def test_R_003_3_patch_llm_model_null_resetea(async_client):
    """R-003.3 — llm_model: null → 200, vuelve a NULL (default del servidor)."""
    mock_db = AsyncMock()
    update_result = MagicMock()
    update_result.mappings.return_value.first.return_value = _prefs_row(llm_model=None)
    mock_db.execute.return_value = update_result

    key = _override_session(mock_db)
    try:
        response = await async_client.patch(
            "/api/v1/user/preferences",
            headers=_auth_headers(),
            json={"llm_model": None},
        )
        assert response.status_code == 200, response.text
        assert response.json()["llm_model"] is None
    finally:
        app.dependency_overrides.pop(key, None)


# ============================================================================
# R-004 — Resolución de modelo por petición (unidad sobre resolve_model)
# ============================================================================


def test_R_004_1_resolve_model_preferencia_valida():
    """R-004.1 — Preferencia en whitelist → se usa la preferencia."""
    from services.model_catalog import resolve_model

    with patch("services.model_catalog.get_settings") as mock:
        mock.return_value.llm_allowed_models = ""
        mock.return_value.llm_model = DEFAULT_MODEL
        assert resolve_model(VALID_MODEL) == VALID_MODEL


def test_R_004_2_resolve_model_sin_preferencia_default():
    """R-004.2 — None (anónimo / sin preferencia) → default del servidor."""
    from services.model_catalog import resolve_model

    with patch("services.model_catalog.get_settings") as mock:
        mock.return_value.llm_allowed_models = ""
        mock.return_value.llm_model = DEFAULT_MODEL
        assert resolve_model(None) == DEFAULT_MODEL


def test_R_004_3_resolve_model_preferencia_huerfana_degrada():
    """R-004.3 — Preferencia retirada de la whitelist → default, sin excepción."""
    from services.model_catalog import resolve_model

    with patch("services.model_catalog.get_settings") as mock:
        mock.return_value.llm_allowed_models = "nvidia/nemotron-3.5-lightning-30b-a3b"
        mock.return_value.llm_model = DEFAULT_MODEL
        assert resolve_model("qwen/qwen4-35b-a3b") == DEFAULT_MODEL
        assert resolve_model("foo/evil-model") == DEFAULT_MODEL


# Enmienda 2026-12-28: NVIDIA retiró (410 Gone) los 6 modelos del catálogo
# original. LLM_MODEL / LLM_ALLOWED_MODELS viven en el dashboard de Render y
# pueden seguir apuntando a IDs retirados: el backend no debe romper el chat.


def test_R_004_4_default_retirado_degrada_al_default_vigente():
    """R-004.4 — LLM_MODEL con un ID retirado → default vigente del catálogo."""
    from services.model_catalog import default_model, resolve_model

    with patch("services.model_catalog.get_settings") as mock:
        mock.return_value.llm_allowed_models = ""
        mock.return_value.llm_model = "openai/gpt-oss-20b"
        assert default_model() == DEFAULT_MODEL
        assert resolve_model(None) == DEFAULT_MODEL
        assert resolve_model("openai/gpt-oss-120b") == DEFAULT_MODEL


def test_R_004_5_default_fuera_de_catalogo_se_respeta():
    """R-004.5 — Un LLM_MODEL desconocido pero no retirado (p. ej. otro
    proveedor vía LLM_BASE_URL) se respeta tal cual."""
    from services.model_catalog import default_model

    with patch("services.model_catalog.get_settings") as mock:
        mock.return_value.llm_allowed_models = ""
        mock.return_value.llm_model = "claude-sonnet-5-6"
        assert default_model() == "claude-sonnet-5-6"


@pytest.mark.asyncio
async def test_R_002_4_whitelist_solo_retirados_sirve_catalogo(async_client):
    """R-002.4 — LLM_ALLOWED_MODELS con solo IDs retirados → catálogo completo
    y default vigente (nunca un selector vacío ni un default muerto)."""
    from services.model_catalog import MODEL_CATALOG

    with patch("services.model_catalog.get_settings") as mock:
        mock.return_value.llm_allowed_models = (
            "openai/gpt-oss-20b,meta/llama-3.1-8b-instruct"
        )
        mock.return_value.llm_model = "openai/gpt-oss-20b"
        response = await async_client.get("/api/v1/chat/models")
    assert response.status_code == 200
    body = response.json()
    assert [m["id"] for m in body["models"]] == list(MODEL_CATALOG)
    assert body["default"] == DEFAULT_MODEL


# ============================================================================
# R-005 — Export GDPR incluye llm_model
# ============================================================================


@pytest.mark.asyncio
async def test_R_005_1_export_incluye_llm_model(async_client):
    """R-005.1 — GET /user/export incluye preferences.llm_model."""
    mock_db = AsyncMock()

    def _result_with(rows):
        r = MagicMock()
        r.mappings.return_value.all.return_value = rows
        return r

    # 6 queries en asyncio.gather: profile, preferences, portfolios,
    # analysis_history, alerts, chat_history.
    mock_db.execute.side_effect = [
        _result_with([_profile_row()]),
        _result_with([_prefs_row(llm_model=VALID_MODEL)]),
        _result_with([]),
        _result_with([]),
        _result_with([]),
        _result_with([]),
    ]

    key = _override_session(mock_db)
    try:
        response = await async_client.get("/api/v1/user/export", headers=_auth_headers())
        assert response.status_code == 200
        prefs = response.json()["preferences"]
        assert prefs.get("llm_model") == VALID_MODEL, (
            "el export GDPR debe incluir la preferencia de modelo"
        )
    finally:
        app.dependency_overrides.pop(key, None)
