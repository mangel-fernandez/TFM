import pytest
from unittest.mock import patch, AsyncMock, MagicMock
from jose import jwt

from main import app
from db.session import get_session

TEST_SECRET = "test-jwt-secret-for-unit-tests"
TEST_USER_ID = "550e8400-e29b-41d4-a716-446655440000"


def _token() -> str:
    return jwt.encode(
        {"sub": TEST_USER_ID, "email": "test@example.com", "aud": "authenticated"},
        TEST_SECRET,
        algorithm="HS256",
    )


def _auth_headers() -> dict:
    return {"Authorization": f"Bearer {_token()}"}


@pytest.fixture(autouse=True)
def _mock_jwt():
    with patch("core.auth.get_settings") as mock:
        mock.return_value.supabase_jwt_secret = TEST_SECRET
        yield


@pytest.mark.asyncio
async def test_alerts_requires_auth(async_client):
    r = await async_client.get("/api/v1/alerts")
    assert r.status_code == 401

    r = await async_client.post("/api/v1/alerts", json={"symbol": "AAPL", "threshold": 200})
    assert r.status_code == 401

    r = await async_client.delete("/api/v1/alerts/fake-id")
    assert r.status_code == 401


@pytest.mark.asyncio
async def test_list_alerts_empty(async_client):
    mock_db = AsyncMock()
    result = MagicMock()
    result.mappings.return_value.all.return_value = []
    mock_db.execute.return_value = result

    async def override():
        yield mock_db

    app.dependency_overrides[get_session] = override
    try:
        r = await async_client.get("/api/v1/alerts", headers=_auth_headers())
        assert r.status_code == 200
        assert r.json() == []
    finally:
        app.dependency_overrides.pop(get_session, None)


@pytest.mark.asyncio
async def test_create_alert_limit_reached(async_client):
    mock_db = AsyncMock()
    count_result = MagicMock()
    count_result.scalar_one.return_value = 10
    mock_db.execute.return_value = count_result

    async def override():
        yield mock_db

    app.dependency_overrides[get_session] = override
    try:
        r = await async_client.post(
            "/api/v1/alerts",
            json={"symbol": "AAPL", "alert_type": "price_above", "threshold": 200},
            headers=_auth_headers(),
        )
        assert r.status_code == 422
        assert "10 alertas" in r.json()["detail"]
    finally:
        app.dependency_overrides.pop(get_session, None)
