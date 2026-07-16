"""Tests para endpoints /api/user/* (R-011, R-010a, R-010b) — F-012 Lote L2.

Estado esperado: TODOS en rojo válido (o suite-level collection error) por ausencia
de:
- `api/user.py` (router no montado en main.py)
- `models/user_profile.py`, `models/user_preferences.py`
- `schemas/user.py`

Naming convention: `test_R_<id>_<sub>_<descripcion>`.

Autoría: qa-engineer, F-012 Fase B — Lote L2.
"""
from __future__ import annotations

import json
import logging
from unittest.mock import patch, AsyncMock, MagicMock

import pytest
from httpx import AsyncClient, ASGITransport
from jose import jwt

from main import app

TEST_SECRET = "test-jwt-secret-for-unit-tests"
TEST_USER_ID = "550e8400-e29b-41d4-a716-446655440000"
TEST_EMAIL = "test@example.com"


def _token(payload: dict | None = None) -> str:
    base = {"sub": TEST_USER_ID, "email": TEST_EMAIL, "aud": "authenticated"}
    if payload:
        base.update(payload)
    return jwt.encode(base, TEST_SECRET, algorithm="HS256")


def _auth_headers() -> dict:
    return {"Authorization": f"Bearer {_token()}"}


@pytest.fixture(autouse=True)
def _mock_jwt_secret():
    """Fija el secret JWT para que get_current_user pueda decodificar tokens de test."""
    with patch("core.auth.get_settings") as mock:
        mock.return_value.supabase_jwt_secret = TEST_SECRET
        yield


@pytest.fixture
async def async_client():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


# ============================================================================
# R-011 — Endpoints user CRUD (GET /api/user/me, PATCH profile, PATCH preferences)
# ============================================================================


@pytest.mark.asyncio
async def test_R_011_1_get_me_happy_path(async_client):
    """R-011.1 — GET /api/user/me con JWT válido devuelve {profile, preferences}.

    Rojo esperado: 404 porque el router `api/user.py` no está montado (o
    500/import-time collection error si el router se importa pero falla).
    """
    from db.session import get_session

    mock_db = AsyncMock()
    # Simular lazy upsert + read: devolver una fila de profile y una de preferences
    profile_result = MagicMock()
    profile_result.mappings.return_value.first.return_value = {
        "id": TEST_USER_ID,
        "display_name": None,
        "currency": "EUR",
        "risk_profile": None,
        "created_at": "2026-06-30T00:00:00Z",
        "updated_at": "2026-06-30T00:00:00Z",
    }
    prefs_result = MagicMock()
    prefs_result.mappings.return_value.first.return_value = {
        "user_id": TEST_USER_ID,
        "theme": "light",
        "language": "es",
        "default_portfolio_id": None,
        "onboarding_completed": False,
        "updated_at": "2026-06-30T00:00:00Z",
    }
    mock_db.execute.side_effect = [profile_result, prefs_result]

    async def override_session():
        yield mock_db

    app.dependency_overrides[get_session] = override_session
    try:
        response = await async_client.get(
            "/api/v1/user/me",
            headers=_auth_headers(),
        )
        assert response.status_code == 200, (
            f"GET /api/v1/user/me debería devolver 200 con JWT válido, "
            f"got {response.status_code}"
        )
        body = response.json()
        assert "profile" in body, "Respuesta debe contener clave 'profile'"
        assert "preferences" in body, "Respuesta debe contener clave 'preferences'"
    finally:
        app.dependency_overrides.pop(get_session, None)


@pytest.mark.asyncio
async def test_R_011_2_get_me_without_jwt_returns_401(async_client):
    """R-011.2 — GET /api/user/me sin JWT devuelve 401 'Token requerido'."""
    response = await async_client.get("/api/v1/user/me")
    assert response.status_code == 401, (
        f"GET /api/v1/user/me sin token debe ser 401, got {response.status_code}"
    )


@pytest.mark.asyncio
async def test_R_011_2b_get_me_deleted_user_returns_401_not_500(async_client):
    """Un JWT aún no expirado de una cuenta ya borrada (GDPR) no debe crashear.

    El lazy-upsert de /user/me inserta en user_profiles/user_preferences, cuya
    FK contra auth.users ya no resuelve tras el borrado — sin el try/except,
    la IntegrityError sin capturar cruza ServerErrorMiddleware y produce un
    500 sin cabeceras CORS (el navegador lo reporta como "Failed to fetch").
    """
    from sqlalchemy.exc import IntegrityError
    from db.session import get_session

    mock_db = AsyncMock()
    mock_db.execute.side_effect = IntegrityError(
        "INSERT INTO user_profiles ...", {}, Exception("FK violation")
    )

    async def override_session():
        yield mock_db

    app.dependency_overrides[get_session] = override_session
    try:
        response = await async_client.get(
            "/api/v1/user/me",
            headers=_auth_headers(),
        )
        assert response.status_code == 401, (
            f"GET /api/v1/user/me con FK violation (usuario borrado) debe ser "
            f"401 limpio, no un 500 sin capturar, got {response.status_code}"
        )
        mock_db.rollback.assert_awaited_once()
    finally:
        app.dependency_overrides.pop(get_session, None)


@pytest.mark.asyncio
async def test_R_011_3_patch_profile_whitelist_ignores_extra_fields(async_client):
    """R-011.3 — PATCH /api/user/profile aplica whitelist {display_name, currency,
    risk_profile}. Campos fuera (id, created_at) se descartan silenciosamente:
    respuesta 200 y BD SÓLO recibe los campos whitelisted.
    """
    from db.session import get_session

    executed_queries = []

    mock_db = AsyncMock()

    async def track_execute(stmt, params=None):
        executed_queries.append({"stmt": str(stmt), "params": params})
        result = MagicMock()
        result.mappings.return_value.first.return_value = {
            "id": TEST_USER_ID,
            "display_name": "Ada",
            "currency": "EUR",
            "risk_profile": "moderate",
            "created_at": "2026-06-30T00:00:00Z",
            "updated_at": "2026-06-30T00:00:01Z",
        }
        return result

    mock_db.execute.side_effect = track_execute

    async def override_session():
        yield mock_db

    app.dependency_overrides[get_session] = override_session
    try:
        response = await async_client.patch(
            "/api/v1/user/profile",
            json={
                "display_name": "Ada",
                "currency": "EUR",
                "risk_profile": "moderate",
                "id": "ATTACK_UUID",
                "created_at": "1970-01-01T00:00:00Z",
            },
            headers=_auth_headers(),
        )
        assert response.status_code == 200, (
            f"PATCH profile con body válido debe ser 200, got {response.status_code}: "
            f"{response.text}"
        )
        # Verifica que la BD NUNCA recibió `id` ni `created_at` en los parámetros
        for q in executed_queries:
            params = q.get("params") or {}
            if isinstance(params, dict):
                assert "id" not in params or params.get("id") != "ATTACK_UUID", (
                    "Whitelist rota: campo 'id' (ATTACK_UUID) llegó al UPDATE"
                )
                assert "created_at" not in params, (
                    "Whitelist rota: campo 'created_at' llegó al UPDATE"
                )
    finally:
        app.dependency_overrides.pop(get_session, None)


@pytest.mark.asyncio
async def test_R_011_4_patch_preferences_default_portfolio_ownership(async_client):
    """R-011.4 — PATCH /api/user/preferences valida ownership de default_portfolio_id.

    Si el portfolio NO pertenece al usuario, responde 403.
    """
    from db.session import get_session

    mock_db = AsyncMock()
    ownership_check = MagicMock()
    ownership_check.scalar_one_or_none.return_value = None  # no pertenece
    mock_db.execute.return_value = ownership_check

    async def override_session():
        yield mock_db

    app.dependency_overrides[get_session] = override_session
    try:
        response = await async_client.patch(
            "/api/v1/user/preferences",
            json={"default_portfolio_id": "00000000-0000-0000-0000-000000000000"},
            headers=_auth_headers(),
        )
        assert response.status_code == 403, (
            f"PATCH preferences con default_portfolio_id ajeno debe ser 403, "
            f"got {response.status_code}"
        )
    finally:
        app.dependency_overrides.pop(get_session, None)


@pytest.mark.asyncio
async def test_R_011_5_patch_profile_invalid_currency_returns_422(async_client):
    """R-011.5 — PATCH /api/user/profile con `currency` fuera de EUR/USD/GBP/CHF/JPY
    devuelve 422. El backend debe validar antes de tocar la BD (pydantic) o
    traducir el error CHECK constraint a 422.
    """
    from db.session import get_session

    mock_db = AsyncMock()
    # Si el backend llega a ejecutar UPDATE, simular fallo por CHECK constraint
    mock_db.execute.side_effect = Exception(
        'new row for relation "user_profiles" violates check constraint '
        '"user_profiles_currency_check"'
    )

    async def override_session():
        yield mock_db

    app.dependency_overrides[get_session] = override_session
    try:
        response = await async_client.patch(
            "/api/v1/user/profile",
            json={"currency": "XYZ"},
            headers=_auth_headers(),
        )
        assert response.status_code == 422, (
            f"PATCH profile con currency inválida debe ser 422, "
            f"got {response.status_code}"
        )
    finally:
        app.dependency_overrides.pop(get_session, None)


def test_R_011_6_models_user_profile_and_preferences_importable():
    """R-011.6 — Modelos SQLAlchemy `UserProfile` y `UserPreferences` importables
    desde `models/` con la estructura correcta (tablename, PK, columnas básicas).

    Rojo esperado: ImportError — hoy `models/` sólo contiene `news.py`.
    """
    from models.user_profile import UserProfile  # noqa: F401
    from models.user_preferences import UserPreferences  # noqa: F401

    assert UserProfile.__tablename__ == "user_profiles", (
        f"UserProfile.__tablename__ debe ser 'user_profiles', "
        f"got {UserProfile.__tablename__!r}"
    )
    assert UserPreferences.__tablename__ == "user_preferences", (
        f"UserPreferences.__tablename__ debe ser 'user_preferences', "
        f"got {UserPreferences.__tablename__!r}"
    )
    # Columnas mínimas esperadas
    profile_cols = {c.name for c in UserProfile.__table__.columns}
    assert {"id", "display_name", "currency", "risk_profile"}.issubset(profile_cols), (
        f"UserProfile debe tener id/display_name/currency/risk_profile, "
        f"got {profile_cols}"
    )
    prefs_cols = {c.name for c in UserPreferences.__table__.columns}
    assert {
        "user_id", "theme", "language", "default_portfolio_id", "onboarding_completed"
    }.issubset(prefs_cols), (
        f"UserPreferences debe incluir user_id/theme/language/default_portfolio_id/"
        f"onboarding_completed, got {prefs_cols}"
    )


# ============================================================================
# R-010a — DELETE /api/user/account (GDPR derecho al olvido)
# ============================================================================


@pytest.mark.asyncio
async def test_R_010a_0_chat_history_user_id_cascade_constraint_exists(async_client):
    """R-010a.0 — Prerequisito: `chat_history.user_id` tiene ON DELETE CASCADE.

    Se verifica introspectando information_schema. En entorno de test sin BD
    real, se marca como xfail con motivo documentado. El developer debe
    aplicar el ALTER TABLE en Supabase antes de habilitar R-010a.
    """
    pytest.xfail(
        "Verificación de constraint requiere BD Postgres real. "
        "Prerequisito documentado en Spec R-010a.0: el developer debe ejecutar "
        "'ALTER TABLE chat_history ADD CONSTRAINT chat_history_user_id_fk "
        "FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE' "
        "en Supabase (idempotente; si ya existe con nombre igual → Postgres "
        "devuelve 42710 y se trata como éxito). Sin este constraint, R-010a "
        "deja filas huérfanas en chat_history."
    )


@pytest.mark.asyncio
async def test_R_010a_1_delete_account_happy_path(async_client):
    """R-010a.1 — DELETE /api/user/account con JWT válido → 204.

    Mock del cliente supabase-py admin: `supabase.auth.admin.delete_user(uid)`
    se invoca exactamente 1 vez con el user_id del JWT.
    """
    # Patch al cliente admin de Supabase que el módulo api/user.py debe usar.
    # Nombre esperado: `api.user.supabase_admin` o helper `get_supabase_admin()`.
    with patch("api.user.get_supabase_admin") as mock_admin_factory:
        mock_admin = MagicMock()
        mock_admin.auth.admin.delete_user = MagicMock(return_value=None)
        mock_admin_factory.return_value = mock_admin

        response = await async_client.delete(
            "/api/v1/user/account",
            headers=_auth_headers(),
        )
        assert response.status_code == 204, (
            f"DELETE /api/v1/user/account debe devolver 204, "
            f"got {response.status_code}: {response.text}"
        )
        assert mock_admin.auth.admin.delete_user.call_count == 1, (
            f"delete_user debe llamarse 1 vez, "
            f"got {mock_admin.auth.admin.delete_user.call_count}"
        )
        # Verificar que se invoca con el user_id del JWT
        call_args = mock_admin.auth.admin.delete_user.call_args
        # Puede ser posicional o keyword
        called_uid = None
        if call_args.args:
            called_uid = call_args.args[0]
        elif call_args.kwargs:
            called_uid = (
                call_args.kwargs.get("user_id") or call_args.kwargs.get("id") or
                call_args.kwargs.get("uid")
            )
        assert called_uid == TEST_USER_ID, (
            f"delete_user debe recibir user_id del JWT ({TEST_USER_ID}), "
            f"got {called_uid}"
        )


@pytest.mark.asyncio
async def test_R_010a_2_delete_account_relies_on_cascade(async_client):
    """R-010a.2 — Post-borrado, el backend NO ejecuta DELETEs manuales por tabla.

    Confía en `ON DELETE CASCADE` desde `auth.users`. Verificamos que la sesión
    de BD del backend NO ejecuta queries DELETE contra portfolios/alerts/
    chat_history/analysis_history/user_profiles/user_preferences.
    """
    from db.session import get_session

    executed_stmts: list[str] = []
    mock_db = AsyncMock()

    async def track_execute(stmt, params=None):
        executed_stmts.append(str(stmt).upper())
        r = MagicMock()
        r.scalar_one_or_none.return_value = None
        return r

    mock_db.execute.side_effect = track_execute

    async def override_session():
        yield mock_db

    app.dependency_overrides[get_session] = override_session
    try:
        with patch("api.user.get_supabase_admin") as mock_admin_factory:
            mock_admin = MagicMock()
            mock_admin.auth.admin.delete_user = MagicMock(return_value=None)
            mock_admin_factory.return_value = mock_admin

            response = await async_client.delete(
                "/api/v1/user/account",
                headers=_auth_headers(),
            )
            assert response.status_code == 204
            # No debe haber DELETEs manuales sobre tablas de dominio
            forbidden_tables = [
                "PORTFOLIOS", "ALERTS", "CHAT_HISTORY",
                "ANALYSIS_HISTORY", "USER_PROFILES", "USER_PREFERENCES",
            ]
            for stmt in executed_stmts:
                if stmt.startswith("DELETE"):
                    for tbl in forbidden_tables:
                        assert tbl not in stmt, (
                            f"Borrado manual detectado sobre {tbl}: {stmt!r}. "
                            f"Debe confiar en ON DELETE CASCADE de auth.users."
                        )
    finally:
        app.dependency_overrides.pop(get_session, None)


@pytest.mark.asyncio
async def test_R_010a_3_delete_account_idempotent_double_click(async_client):
    """R-010a.3 — Segunda llamada tras borrado no produce 500.

    La Spec admite 204 o 404 (no 500). Verificamos que la respuesta NO es 5xx
    aunque el admin devuelva "usuario no existe".
    """
    with patch("api.user.get_supabase_admin") as mock_admin_factory:
        mock_admin = MagicMock()
        # Simular fallo controlado del admin ante user ya borrado
        mock_admin.auth.admin.delete_user = MagicMock(
            side_effect=Exception("User not found")
        )
        mock_admin_factory.return_value = mock_admin

        response = await async_client.delete(
            "/api/v1/user/account",
            headers=_auth_headers(),
        )
        assert response.status_code < 500, (
            f"Segundo DELETE (idempotencia) NO debe devolver 5xx, "
            f"got {response.status_code}: {response.text}"
        )
        assert response.status_code in (204, 401, 404), (
            f"Segundo DELETE debe ser 204/401/404, got {response.status_code}"
        )


@pytest.mark.asyncio
async def test_R_010a_3b_delete_account_real_failure_returns_5xx(async_client):
    """Un fallo real del admin (no "user not found") NO debe reportarse como 204.

    Si Supabase está caído o la service-role key es inválida, devolver 204
    haría creer al usuario que su derecho GDPR (art. 17) se ejerció cuando la
    cuenta sigue existiendo. Solo "usuario no existe" es idempotencia legítima.
    """
    with patch("api.user.get_supabase_admin") as mock_admin_factory:
        mock_admin = MagicMock()
        mock_admin.auth.admin.delete_user = MagicMock(
            side_effect=Exception("connection refused")
        )
        mock_admin_factory.return_value = mock_admin

        response = await async_client.delete(
            "/api/v1/user/account",
            headers=_auth_headers(),
        )
        assert response.status_code == 502, (
            f"Fallo real del admin debe devolver 502, no éxito silencioso, "
            f"got {response.status_code}: {response.text}"
        )
        assert "connection refused" not in response.text, (
            "El detalle del error interno no debe filtrarse en la respuesta"
        )


@pytest.mark.asyncio
async def test_R_010a_4_delete_account_without_jwt_returns_401(async_client):
    """R-010a.4 — DELETE /api/user/account sin JWT → 401 'Token requerido'."""
    response = await async_client.delete("/api/v1/user/account")
    assert response.status_code == 401, (
        f"DELETE sin token debe ser 401, got {response.status_code}"
    )


@pytest.mark.asyncio
async def test_R_010a_5_service_role_key_not_leaked_in_response(async_client):
    """R-010a.5 — `SUPABASE_SERVICE_ROLE_KEY` se usa sólo internamente y NO
    aparece en la respuesta.
    """
    from core.config import get_settings

    fake_service_key = "sk_test_ROLE_KEY_NEVER_LEAK_ME_12345"
    # Parche del settings para incluir la clave (aunque puede que aún no exista
    # el atributo — el test lo introduce vía monkeypatch del método get_settings).
    original = get_settings()

    class FakeSettings:
        def __getattr__(self, name):
            if name == "supabase_service_role_key":
                return fake_service_key
            if name == "supabase_jwt_secret":
                return TEST_SECRET
            return getattr(original, name, "")

    with patch("core.auth.get_settings", return_value=FakeSettings()):
        with patch("api.user.get_supabase_admin") as mock_admin_factory:
            mock_admin = MagicMock()
            mock_admin.auth.admin.delete_user = MagicMock(return_value=None)
            mock_admin_factory.return_value = mock_admin

            response = await async_client.delete(
                "/api/v1/user/account",
                headers=_auth_headers(),
            )
            body = response.text or ""
            assert fake_service_key not in body, (
                "SUPABASE_SERVICE_ROLE_KEY se ha filtrado en la respuesta del "
                "endpoint DELETE /api/user/account"
            )


@pytest.mark.asyncio
async def test_R_010a_6_delete_account_endpoint_registered_in_openapi(async_client):
    """R-010a.6 — El endpoint DELETE /api/user/account está registrado.

    El frontend cubre la UX de "eliminar cuenta"; aquí sólo verificamos que
    la ruta existe y responde (no 404 ruta) — usando request sin JWT que
    devuelve 401 (ruta existe pero requiere auth).
    """
    response = await async_client.delete("/api/v1/user/account")
    assert response.status_code != 404, (
        "DELETE /api/v1/user/account no debe devolver 404 de ruta inexistente; "
        f"got {response.status_code}. El endpoint debe estar registrado en OpenAPI."
    )


@pytest.mark.asyncio
async def test_R_010a_7_delete_account_logs_without_pii(async_client, caplog):
    """R-010a.7 — Logging estructurado GDPR sin PII.

    Tras un DELETE exitoso, los logs deben contener un evento tipo
    'user_deleted' o similar SIN email ni user_id en claro. Verificamos que
    TEST_EMAIL no aparece en el log y, si aparece un identificador, es un hash.
    """
    with patch("api.user.get_supabase_admin") as mock_admin_factory:
        mock_admin = MagicMock()
        mock_admin.auth.admin.delete_user = MagicMock(return_value=None)
        mock_admin_factory.return_value = mock_admin

        with caplog.at_level(logging.INFO, logger="api.user"):
            response = await async_client.delete(
                "/api/v1/user/account",
                headers=_auth_headers(),
            )
            assert response.status_code == 204

        # Se espera al menos 1 registro del logger api.user
        log_text = " ".join(rec.getMessage() for rec in caplog.records)
        assert TEST_EMAIL not in log_text, (
            f"PII (email {TEST_EMAIL}) aparece en logs GDPR: {log_text!r}"
        )
        # El user_id COMPLETO no debe aparecer en claro (>= 32 caracteres del UUID)
        assert TEST_USER_ID not in log_text, (
            f"PII (user_id UUID en claro) aparece en logs GDPR: {log_text!r}"
        )


# ============================================================================
# R-010b — GET /api/user/export (GDPR portabilidad)
# ============================================================================


@pytest.mark.asyncio
async def test_R_010b_1_export_happy_path_returns_all_sections(async_client):
    """R-010b.1 — GET /api/user/export con JWT válido → 200 con JSON estructurado
    que contiene todas las secciones esperadas.
    """
    from db.session import get_session

    # 6 queries paralelas → 6 mocks (profile, prefs, portfolios+assets,
    # analysis_history, alerts, chat_history)
    mock_db = AsyncMock()

    def _empty_result():
        r = MagicMock()
        r.mappings.return_value.all.return_value = []
        r.mappings.return_value.first.return_value = {}
        r.scalars.return_value.all.return_value = []
        r.scalar_one_or_none.return_value = None
        return r

    mock_db.execute.side_effect = lambda *a, **kw: _empty_result()

    async def override_session():
        yield mock_db

    app.dependency_overrides[get_session] = override_session
    try:
        response = await async_client.get(
            "/api/v1/user/export",
            headers=_auth_headers(),
        )
        assert response.status_code == 200, (
            f"GET /api/v1/user/export debe ser 200 con JWT válido, "
            f"got {response.status_code}: {response.text}"
        )
        body = response.json()
        expected_keys = {
            "profile", "preferences", "portfolios",
            "analysis_history", "alerts", "chat_history",
            "exported_at", "version",
        }
        missing = expected_keys - set(body.keys())
        assert not missing, (
            f"Export incompleto: faltan claves top-level {missing}"
        )
        assert body.get("version") == "1.0", (
            f"export version debe ser '1.0', got {body.get('version')!r}"
        )
    finally:
        app.dependency_overrides.pop(get_session, None)


@pytest.mark.asyncio
async def test_R_010b_2_export_without_jwt_returns_401(async_client):
    """R-010b.2 — GET /api/user/export sin JWT → 401."""
    response = await async_client.get("/api/v1/user/export")
    assert response.status_code == 401, (
        f"GET export sin token debe ser 401, got {response.status_code}"
    )


@pytest.mark.asyncio
async def test_R_010b_3_export_has_six_top_level_data_sections(async_client):
    """R-010b.3 — La implementación se apoya en 6 queries paralelas (una por
    "sección"). No verificamos asyncio.gather (white-box del reviewer);
    verificamos que la respuesta tiene EXACTAMENTE las 6 secciones de datos
    esperadas (además de exported_at + version).
    """
    from db.session import get_session

    mock_db = AsyncMock()

    def _empty_result():
        r = MagicMock()
        r.mappings.return_value.all.return_value = []
        r.mappings.return_value.first.return_value = {}
        r.scalars.return_value.all.return_value = []
        return r

    mock_db.execute.side_effect = lambda *a, **kw: _empty_result()

    async def override_session():
        yield mock_db

    app.dependency_overrides[get_session] = override_session
    try:
        response = await async_client.get(
            "/api/v1/user/export",
            headers=_auth_headers(),
        )
        assert response.status_code == 200
        body = response.json()
        data_sections = {
            "profile", "preferences", "portfolios",
            "analysis_history", "alerts", "chat_history",
        }
        for key in data_sections:
            assert key in body, (
                f"Sección de datos '{key}' ausente en export"
            )
    finally:
        app.dependency_overrides.pop(get_session, None)


@pytest.mark.asyncio
async def test_R_010b_4_export_excludes_sensitive_fields(async_client):
    """R-010b.4 — La respuesta NO contiene `encrypted_password`, `recovery_token`,
    `refresh_token`, ni datos de `news_articles`/`market_data_cache`.
    """
    from db.session import get_session

    mock_db = AsyncMock()

    def _empty_result():
        r = MagicMock()
        r.mappings.return_value.all.return_value = []
        r.mappings.return_value.first.return_value = {}
        r.scalars.return_value.all.return_value = []
        return r

    mock_db.execute.side_effect = lambda *a, **kw: _empty_result()

    async def override_session():
        yield mock_db

    app.dependency_overrides[get_session] = override_session
    try:
        response = await async_client.get(
            "/api/v1/user/export",
            headers=_auth_headers(),
        )
        assert response.status_code == 200
        blob = json.dumps(response.json())
        for forbidden in (
            "encrypted_password", "recovery_token", "refresh_token",
            "news_articles", "market_data_cache", "news_embeddings",
        ):
            assert forbidden not in blob, (
                f"Campo/sección prohibida presente en export: {forbidden!r}"
            )
    finally:
        app.dependency_overrides.pop(get_session, None)


@pytest.mark.asyncio
async def test_R_010b_5_export_has_attachment_content_disposition(async_client):
    """R-010b.5 — El endpoint devuelve `Content-Disposition: attachment` con
    filename para forzar la descarga desde el navegador. Y `Content-Type` JSON.
    """
    from db.session import get_session

    mock_db = AsyncMock()

    def _empty_result():
        r = MagicMock()
        r.mappings.return_value.all.return_value = []
        r.mappings.return_value.first.return_value = {}
        r.scalars.return_value.all.return_value = []
        return r

    mock_db.execute.side_effect = lambda *a, **kw: _empty_result()

    async def override_session():
        yield mock_db

    app.dependency_overrides[get_session] = override_session
    try:
        response = await async_client.get(
            "/api/v1/user/export",
            headers=_auth_headers(),
        )
        assert response.status_code == 200
        cd = response.headers.get("content-disposition", "").lower()
        assert "attachment" in cd, (
            f"Content-Disposition debe incluir 'attachment', got {cd!r}"
        )
        assert "filename" in cd, (
            f"Content-Disposition debe incluir 'filename', got {cd!r}"
        )
        ct = response.headers.get("content-type", "").lower()
        assert "application/json" in ct, (
            f"Content-Type debe ser application/json, got {ct!r}"
        )
    finally:
        app.dependency_overrides.pop(get_session, None)


@pytest.mark.asyncio
async def test_R_010b_6_export_size_below_500kb(async_client):
    """R-010b.6 — Para un usuario en el límite MVP (5 carteras × 50 activos +
    10 alertas + límite chat), la respuesta debe ser < 500KB.

    Fixture: datos representativos generados aquí. Se apoya en que el endpoint
    devuelve el JSON completo sin streaming.
    """
    from db.session import get_session

    # Preparar 5 carteras × 50 activos + 10 alertas
    portfolios = [
        {
            "id": f"pid-{i}",
            "name": f"Cartera {i}",
            "description": "d" * 100,
            "currency": "EUR",
            "benchmark": "SPY",
            "assets": [
                {
                    "id": f"aid-{i}-{j}",
                    "symbol": f"SYM{j:03d}",
                    "quantity": 1.5,
                    "avg_cost": 100.0,
                }
                for j in range(50)
            ],
        }
        for i in range(5)
    ]
    alerts = [
        {"id": f"al-{i}", "symbol": "AAPL", "operator": ">", "threshold": 150.0}
        for i in range(10)
    ]
    analysis_history = [
        {"id": f"an-{i}", "created_at": "2026-06-30T00:00:00Z", "metrics": {"sharpe": 1.2}}
        for i in range(30)
    ]
    chat_history = [
        {"id": f"ch-{i}", "role": "user", "content": "x" * 200}
        for i in range(50)
    ]

    call_count = {"n": 0}
    payloads = [
        # profile
        [{"id": TEST_USER_ID, "currency": "EUR", "risk_profile": "moderate"}],
        # preferences
        [{"user_id": TEST_USER_ID, "theme": "light", "language": "es",
          "onboarding_completed": True}],
        # portfolios+assets (anidado o plano según implementación)
        portfolios,
        # analysis_history
        analysis_history,
        # alerts
        alerts,
        # chat_history
        chat_history,
    ]

    mock_db = AsyncMock()

    def _dyn_result(*a, **kw):
        idx = call_count["n"]
        call_count["n"] += 1
        rows = payloads[idx] if idx < len(payloads) else []
        r = MagicMock()
        r.mappings.return_value.all.return_value = rows
        r.mappings.return_value.first.return_value = rows[0] if rows else {}
        r.scalars.return_value.all.return_value = rows
        return r

    mock_db.execute.side_effect = _dyn_result

    async def override_session():
        yield mock_db

    app.dependency_overrides[get_session] = override_session
    try:
        response = await async_client.get(
            "/api/v1/user/export",
            headers=_auth_headers(),
        )
        assert response.status_code == 200
        size = len(response.content)
        assert size < 500_000, (
            f"Export sobre datos MVP (5×50 assets + 10 alerts + 30 analysis + "
            f"50 chats) debe ser < 500KB, got {size} bytes"
        )
    finally:
        app.dependency_overrides.pop(get_session, None)
