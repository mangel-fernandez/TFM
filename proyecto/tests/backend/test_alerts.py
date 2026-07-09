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


# ── F-033: evaluación perezosa de alertas ───────────────────────────────────

def _pending_result(rows: list[dict]):
    result = MagicMock()
    result.mappings.return_value.all.return_value = rows
    return result


@pytest.mark.asyncio
async def test_evaluate_alerts_price_above_triggers():
    from services import alerts_service

    mock_db = AsyncMock()
    mock_db.execute.side_effect = [
        _pending_result([{"id": "alert-1", "symbol": "AAPL", "alert_type": "price_above", "threshold": 150.0}]),
        MagicMock(),
    ]

    with patch("services.alerts_service._get_quote", new_callable=AsyncMock, return_value={"c": 160.0, "dp": 2.0}):
        await alerts_service.evaluate_alerts(TEST_USER_ID, mock_db)

    assert mock_db.execute.call_count == 2
    update_params = mock_db.execute.call_args_list[1].args[1]
    assert update_params == {"aid": "alert-1"}
    mock_db.commit.assert_awaited_once()


@pytest.mark.asyncio
async def test_evaluate_alerts_price_below_triggers():
    from services import alerts_service

    mock_db = AsyncMock()
    mock_db.execute.side_effect = [
        _pending_result([{"id": "alert-2", "symbol": "TSLA", "alert_type": "price_below", "threshold": 100.0}]),
        MagicMock(),
    ]

    with patch("services.alerts_service._get_quote", new_callable=AsyncMock, return_value={"c": 90.0, "dp": -3.1}):
        await alerts_service.evaluate_alerts(TEST_USER_ID, mock_db)

    assert mock_db.execute.call_count == 2
    mock_db.commit.assert_awaited_once()


@pytest.mark.asyncio
async def test_evaluate_alerts_change_pct_triggers_on_absolute_move():
    from services import alerts_service

    mock_db = AsyncMock()
    mock_db.execute.side_effect = [
        _pending_result([{"id": "alert-3", "symbol": "GME", "alert_type": "change_pct", "threshold": 5.0}]),
        MagicMock(),
    ]

    # Movimiento negativo grande: abs(-6.2) >= 5.0 debe disparar aunque el
    # umbral no distinga dirección.
    with patch("services.alerts_service._get_quote", new_callable=AsyncMock, return_value={"c": 20.0, "dp": -6.2}):
        await alerts_service.evaluate_alerts(TEST_USER_ID, mock_db)

    assert mock_db.execute.call_count == 2
    mock_db.commit.assert_awaited_once()


@pytest.mark.asyncio
async def test_evaluate_alerts_no_trigger_when_condition_not_met():
    from services import alerts_service

    mock_db = AsyncMock()
    mock_db.execute.return_value = _pending_result(
        [{"id": "alert-4", "symbol": "AAPL", "alert_type": "price_above", "threshold": 150.0}]
    )

    with patch("services.alerts_service._get_quote", new_callable=AsyncMock, return_value={"c": 140.0, "dp": 0.5}):
        await alerts_service.evaluate_alerts(TEST_USER_ID, mock_db)

    assert mock_db.execute.call_count == 1  # solo el SELECT, sin UPDATE
    mock_db.commit.assert_not_called()


@pytest.mark.asyncio
async def test_evaluate_alerts_skips_when_no_pending():
    from services import alerts_service

    mock_db = AsyncMock()
    mock_db.execute.return_value = _pending_result([])

    with patch("services.alerts_service._get_quote", new_callable=AsyncMock) as mock_quote:
        await alerts_service.evaluate_alerts(TEST_USER_ID, mock_db)
        mock_quote.assert_not_called()

    assert mock_db.execute.call_count == 1
    mock_db.commit.assert_not_called()


@pytest.mark.asyncio
async def test_list_alerts_endpoint_triggers_evaluation(async_client):
    mock_db = AsyncMock()
    mock_db.execute.return_value = _pending_result([])

    async def override():
        yield mock_db

    app.dependency_overrides[get_session] = override
    try:
        with patch("api.alerts.alerts_service.evaluate_alerts", new_callable=AsyncMock) as mock_eval:
            r = await async_client.get("/api/v1/alerts", headers=_auth_headers())
            assert r.status_code == 200
            mock_eval.assert_awaited_once_with(TEST_USER_ID, mock_db)
    finally:
        app.dependency_overrides.pop(get_session, None)
