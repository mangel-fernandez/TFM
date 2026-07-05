"""Tests F-021 market-monitor-watchlist — R-005 (CRUD watchlist).

Spec: proyecto/docs/specs/market-monitor-watchlist.md
Plan: proyecto/progress/plan_market-monitor-watchlist.md (GATE 1.5)
Naming convention: `test_R_<id>_<sub>_<descripcion>`.

Autoría: qa-engineer, F-021 Fase B — Lote L3 (R-004 + R-005).
R-004 (migración BD) se verifica vía MCP post-apply, no con test automatizado.
"""
from __future__ import annotations

from unittest.mock import patch, AsyncMock, MagicMock

import pytest
from httpx import AsyncClient, ASGITransport
from jose import jwt
from sqlalchemy.exc import IntegrityError

from main import app

TEST_SECRET = "test-jwt-secret-for-unit-tests"
TEST_USER_ID = "550e8400-e29b-41d4-a716-446655440000"
TEST_EMAIL = "test@example.com"


def _token() -> str:
    return jwt.encode(
        {"sub": TEST_USER_ID, "email": TEST_EMAIL, "aud": "authenticated"},
        TEST_SECRET, algorithm="HS256",
    )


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


def _override_session(mock_db):
    from db.session import get_session

    async def override():
        yield mock_db

    app.dependency_overrides[get_session] = override
    return get_session


def _make_db(watchlist_items=None):
    """Create a mock DB session for watchlist operations."""
    items = list(watchlist_items or [])
    mock_db = AsyncMock()

    async def mock_execute(query, params=None):
        sql = str(query.text) if hasattr(query, "text") else str(query)

        if "COUNT" in sql and "user_watchlist" in sql:
            res = MagicMock()
            res.scalar_one.return_value = len(items)
            return res

        if "INSERT INTO user_watchlist" in sql:
            ticker = params.get("ticker", "") if params else ""
            if any(i["ticker"] == ticker for i in items):
                raise IntegrityError("duplicate", {}, Exception())
            new_item = {"ticker": ticker, "added_at": "2026-07-05T00:00:00Z"}
            items.append(new_item)
            res = MagicMock()
            res.mappings.return_value.first.return_value = new_item
            return res

        if "DELETE FROM user_watchlist" in sql:
            res = MagicMock()
            return res

        if "SELECT" in sql and "user_watchlist" in sql:
            res = MagicMock()
            res.mappings.return_value.all.return_value = list(items)
            return res

        res = MagicMock()
        res.mappings.return_value.all.return_value = []
        return res

    mock_db.execute = mock_execute
    mock_db.commit = AsyncMock()
    return mock_db


# ── R-005.1: POST con ticker válido → 201 ──────────────────────────────

@pytest.mark.asyncio
async def test_R_005_1_post_watchlist_valid_ticker(async_client):
    mock_db = _make_db([])
    _override_session(mock_db)
    try:
        res = await async_client.post(
            "/api/v1/user/watchlist",
            json={"ticker": "AAPL"},
            headers=_auth_headers(),
        )
        assert res.status_code == 201
        data = res.json()
        assert data["ticker"] == "AAPL"
        assert "added_at" in data
    finally:
        app.dependency_overrides.clear()


# ── R-005.2: GET devuelve items del usuario ─────────────────────────────

@pytest.mark.asyncio
async def test_R_005_2_get_watchlist_returns_items(async_client):
    items = [
        {"ticker": "AAPL", "added_at": "2026-07-05T00:00:00Z"},
        {"ticker": "MSFT", "added_at": "2026-07-05T00:00:00Z"},
    ]
    mock_db = _make_db(items)
    _override_session(mock_db)
    try:
        res = await async_client.get("/api/v1/user/watchlist", headers=_auth_headers())
        assert res.status_code == 200
        data = res.json()
        assert "items" in data
        assert len(data["items"]) == 2
    finally:
        app.dependency_overrides.clear()


# ── R-005.3: POST duplicado → 409 ──────────────────────────────────────

@pytest.mark.asyncio
async def test_R_005_3_post_watchlist_duplicate_409(async_client):
    items = [{"ticker": "AAPL", "added_at": "2026-07-05T00:00:00Z"}]
    mock_db = _make_db(items)
    _override_session(mock_db)
    try:
        res = await async_client.post(
            "/api/v1/user/watchlist",
            json={"ticker": "AAPL"},
            headers=_auth_headers(),
        )
        assert res.status_code == 409
    finally:
        app.dependency_overrides.clear()


# ── R-005.4: POST con 3 existentes → 422 ───────────────────────────────

@pytest.mark.asyncio
async def test_R_005_4_post_watchlist_limit_422(async_client):
    items = [
        {"ticker": "AAPL", "added_at": "2026-07-05T00:00:00Z"},
        {"ticker": "MSFT", "added_at": "2026-07-05T00:00:00Z"},
        {"ticker": "GOOG", "added_at": "2026-07-05T00:00:00Z"},
    ]
    mock_db = _make_db(items)
    _override_session(mock_db)
    try:
        res = await async_client.post(
            "/api/v1/user/watchlist",
            json={"ticker": "NVDA"},
            headers=_auth_headers(),
        )
        assert res.status_code == 422
    finally:
        app.dependency_overrides.clear()


# ── R-005.5: DELETE → 204 ──────────────────────────────────────────────

@pytest.mark.asyncio
async def test_R_005_5_delete_watchlist_204(async_client):
    items = [{"ticker": "AAPL", "added_at": "2026-07-05T00:00:00Z"}]
    mock_db = _make_db(items)
    _override_session(mock_db)
    try:
        res = await async_client.delete("/api/v1/user/watchlist/AAPL", headers=_auth_headers())
        assert res.status_code == 204
    finally:
        app.dependency_overrides.clear()


# ── R-005.6: DELETE inexistente → 204 (idempotente) ────────────────────

@pytest.mark.asyncio
async def test_R_005_6_delete_watchlist_nonexistent_204(async_client):
    mock_db = _make_db([])
    _override_session(mock_db)
    try:
        res = await async_client.delete("/api/v1/user/watchlist/NVDA", headers=_auth_headers())
        assert res.status_code == 204
    finally:
        app.dependency_overrides.clear()


# ── R-005.7: Sin auth → 401 ────────────────────────────────────────────

@pytest.mark.asyncio
async def test_R_005_7_no_auth_returns_401(async_client):
    res_post = await async_client.post("/api/v1/user/watchlist", json={"ticker": "AAPL"})
    res_get = await async_client.get("/api/v1/user/watchlist")
    res_del = await async_client.delete("/api/v1/user/watchlist/AAPL")
    assert res_post.status_code == 401
    assert res_get.status_code == 401
    assert res_del.status_code == 401


# ── R-005.8: GET /user/export incluye watchlist ─────────────────────────

@pytest.mark.asyncio
async def test_R_005_8_export_includes_watchlist(async_client):
    mock_db = AsyncMock()

    async def mock_execute(query, params=None):
        sql = str(query.text) if hasattr(query, "text") else str(query)
        res = MagicMock()
        if "user_watchlist" in sql:
            res.mappings.return_value.all.return_value = [
                {"ticker": "AAPL", "added_at": "2026-07-05T00:00:00Z"},
            ]
        elif "user_profiles" in sql:
            res.mappings.return_value.all.return_value = [
                res.mappings.return_value.first.return_value
            ]
            res.mappings.return_value.first.return_value = {
                "id": TEST_USER_ID, "display_name": None, "first_name": None,
                "last_name": None, "birth_date": None, "currency": "EUR",
                "risk_profile": None, "created_at": "2026-01-01T00:00:00Z",
                "updated_at": "2026-01-01T00:00:00Z",
            }
            res.mappings.return_value.all.return_value = [res.mappings.return_value.first.return_value]
        elif "user_preferences" in sql:
            res.mappings.return_value.all.return_value = [{
                "user_id": TEST_USER_ID, "theme": "light", "language": "es",
                "default_portfolio_id": None, "llm_model": None,
                "onboarding_completed": False, "updated_at": "2026-01-01T00:00:00Z",
            }]
        else:
            res.mappings.return_value.all.return_value = []
        return res

    mock_db.execute = mock_execute
    _override_session(mock_db)
    try:
        res = await async_client.get("/api/v1/user/export", headers=_auth_headers())
        assert res.status_code == 200
        data = res.json()
        assert "watchlist" in data
        assert len(data["watchlist"]) == 1
        assert data["watchlist"][0]["ticker"] == "AAPL"
    finally:
        app.dependency_overrides.clear()
