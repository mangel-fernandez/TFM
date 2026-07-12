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


# ── Portfolio endpoints require auth ─────────

@pytest.mark.asyncio
async def test_list_portfolios_requires_auth(async_client):
    response = await async_client.get("/api/v1/portfolios")
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_create_portfolio_requires_auth(async_client):
    response = await async_client.post(
        "/api/v1/portfolios",
        json={"name": "Test"},
    )
    assert response.status_code == 401


# ── Portfolio CRUD with mocked DB ────────────

@pytest.mark.asyncio
async def test_create_portfolio_limit_reached(async_client):
    mock_db = AsyncMock()
    count_result = MagicMock()
    count_result.scalar_one.return_value = 5
    mock_db.execute.return_value = count_result

    async def override_session():
        yield mock_db

    app.dependency_overrides[get_session] = override_session
    try:
        response = await async_client.post(
            "/api/v1/portfolios",
            json={"name": "Test Portfolio"},
            headers=_auth_headers(),
        )
        assert response.status_code == 422
        assert "5 carteras" in response.json()["detail"]
    finally:
        app.dependency_overrides.pop(get_session, None)


@pytest.mark.asyncio
async def test_list_portfolios_empty(async_client):
    mock_db = AsyncMock()
    result = MagicMock()
    result.mappings.return_value.all.return_value = []
    mock_db.execute.return_value = result

    async def override_session():
        yield mock_db

    app.dependency_overrides[get_session] = override_session
    try:
        response = await async_client.get(
            "/api/v1/portfolios",
            headers=_auth_headers(),
        )
        assert response.status_code == 200
        assert response.json() == []
    finally:
        app.dependency_overrides.pop(get_session, None)


# ── Endpoints exist and respond ──────────────

@pytest.mark.asyncio
async def test_portfolios_endpoints_exist(async_client):
    endpoints = [
        ("GET", "/api/v1/portfolios"),
        ("POST", "/api/v1/portfolios"),
        ("GET", "/api/v1/portfolios/fake-id"),
        ("PUT", "/api/v1/portfolios/fake-id"),
        ("DELETE", "/api/v1/portfolios/fake-id"),
        ("GET", "/api/v1/portfolios/fake-id/assets"),
        ("POST", "/api/v1/portfolios/fake-id/assets"),
        ("POST", "/api/v1/portfolios/fake-id/stress-test"),
        ("GET", "/api/v1/portfolios/fake-id/stress-tests"),
        ("POST", "/api/v1/portfolios/fake-id/rebalance"),
    ]
    for method, path in endpoints:
        if method == "GET":
            r = await async_client.get(path)
        elif method == "POST":
            r = await async_client.post(path, json={})
        elif method == "PUT":
            r = await async_client.put(path, json={})
        elif method == "DELETE":
            r = await async_client.delete(path)
        assert r.status_code == 401, f"{method} {path} should require auth, got {r.status_code}"


@pytest.mark.asyncio
async def test_stress_test_requires_auth(async_client):
    response = await async_client.post(
        "/api/v1/portfolios/fake-id/stress-test",
        json={"scenarios": [{"name": "crash", "shock_pct": -10}]},
    )
    assert response.status_code == 401


@pytest.mark.asyncio
async def test_rebalance_requires_auth(async_client):
    response = await async_client.post(
        "/api/v1/portfolios/fake-id/rebalance",
        json={"targets": [{"symbol": "AAPL", "target_weight": 0.5}]},
    )
    assert response.status_code == 401


# ── Cartera principal (is_default) ───────────

@pytest.mark.asyncio
async def test_update_portfolio_set_default_unsets_others():
    """Marcar una cartera como principal desmarca las demás del usuario."""
    from datetime import datetime, timezone

    from schemas.portfolio import PortfolioUpdate
    from services.portfolio_crud_service import update_portfolio

    now = datetime.now(tz=timezone.utc)
    update_result = MagicMock()
    update_result.mappings.return_value.first.return_value = {
        "id": "p1", "name": "Test", "description": None, "currency": "EUR",
        "benchmark": "SPY", "is_default": True, "created_at": now, "updated_at": now,
    }
    mock_db = AsyncMock()
    # 1ª query: desmarcar otras; 2ª query: UPDATE de la cartera
    mock_db.execute.side_effect = [MagicMock(), update_result]

    out = await update_portfolio(TEST_USER_ID, "p1", PortfolioUpdate(is_default=True), mock_db)

    assert out is not None
    assert out.is_default is True
    assert mock_db.execute.call_count == 2
    unset_sql = str(mock_db.execute.call_args_list[0].args[0])
    assert "is_default = false" in unset_sql
    assert "id != :pid" in unset_sql


@pytest.mark.asyncio
async def test_update_portfolio_name_only_does_not_touch_default():
    """Actualizar solo el nombre no ejecuta el desmarcado de otras carteras."""
    from datetime import datetime, timezone

    from schemas.portfolio import PortfolioUpdate
    from services.portfolio_crud_service import update_portfolio

    now = datetime.now(tz=timezone.utc)
    update_result = MagicMock()
    update_result.mappings.return_value.first.return_value = {
        "id": "p1", "name": "Renamed", "description": None, "currency": "EUR",
        "benchmark": "SPY", "is_default": False, "created_at": now, "updated_at": now,
    }
    mock_db = AsyncMock()
    mock_db.execute.side_effect = [update_result]

    out = await update_portfolio(TEST_USER_ID, "p1", PortfolioUpdate(name="Renamed"), mock_db)

    assert out is not None
    assert out.name == "Renamed"
    assert mock_db.execute.call_count == 1


# ── Activo duplicado en la misma cartera (UNIQUE portfolio_id, symbol) ──

@pytest.mark.asyncio
async def test_add_asset_duplicate_symbol_raises_value_error():
    """El servicio traduce la IntegrityError de la constraint UNIQUE en un
    ValueError legible, en vez de dejar propagar la excepción de SQLAlchemy
    (que el endpoint no captura y acaba en un 500 sin cabeceras CORS)."""
    from sqlalchemy.exc import IntegrityError
    from schemas.portfolio import AssetCreate
    from services.portfolio_crud_service import add_asset

    mock_db = AsyncMock()
    owner_result = MagicMock()
    owner_result.first.return_value = {"id": "p1"}
    count_result = MagicMock()
    count_result.scalar_one.return_value = 3
    mock_db.execute.side_effect = [
        owner_result, count_result,
        IntegrityError("INSERT ...", {}, Exception("duplicate key")),
    ]

    with pytest.raises(ValueError, match="ASSET_ALREADY_EXISTS"):
        await add_asset(TEST_USER_ID, "p1", AssetCreate(symbol="AAPL", quantity=1), mock_db)

    mock_db.rollback.assert_awaited_once()


@pytest.mark.asyncio
async def test_add_asset_duplicate_symbol_returns_409_with_clear_message(async_client):
    """El endpoint devuelve 409 con un mensaje accionable, no un 500 opaco."""
    with patch(
        "services.portfolio_crud_service.add_asset",
        new_callable=AsyncMock,
        side_effect=ValueError("ASSET_ALREADY_EXISTS"),
    ):
        async def override_session():
            yield AsyncMock()

        app.dependency_overrides[get_session] = override_session
        try:
            response = await async_client.post(
                "/api/v1/portfolios/p1/assets",
                json={"symbol": "AAPL", "quantity": 1},
                headers=_auth_headers(),
            )
        finally:
            app.dependency_overrides.pop(get_session, None)

    assert response.status_code == 409
    assert "AAPL" in response.json()["detail"]
    assert "ya está" in response.json()["detail"]


# ── Ganancia: conversión de moneda (bug reportado 2026-07-12) ────────────

@pytest.mark.asyncio
async def test_list_assets_converts_quote_currency_before_gain_pct():
    """Finnhub/Yahoo devuelven current_price siempre en USD, pero avg_buy_price
    se guarda en la moneda del propio activo (la que el usuario ve y teclea).
    Sin convertir antes de restar, la ganancia salía sin sentido en cualquier
    activo no-USD (ej: +17.2% con precio actual 123 y precio medio 120, que
    en la misma moneda solo puede dar un +2.6%)."""
    from services.portfolio_crud_service import list_assets

    mock_db = AsyncMock()
    owner_result = MagicMock()
    owner_result.first.return_value = {"id": "p1"}
    rows_result = MagicMock()
    rows_result.mappings.return_value.all.return_value = [
        {
            "id": "a1", "symbol": "ORCL", "asset_type": "stock", "name": "Oracle Corp",
            "quantity": 100, "avg_buy_price": 120, "currency": "EUR", "notes": None,
            "added_at": "2026-01-01T00:00:00+00:00", "updated_at": "2026-01-01T00:00:00+00:00",
        },
    ]
    mock_db.execute.side_effect = [owner_result, rows_result]

    with patch(
        "services.portfolio_crud_service._get_quote", new_callable=AsyncMock, return_value={"c": 133.87},
    ), patch(
        "services.portfolio_crud_service._get_fx_rate", new_callable=AsyncMock, return_value=0.92,
    ):
        result = await list_assets(TEST_USER_ID, "p1", mock_db)

    assert len(result) == 1
    asset = result[0]
    # current_price se devuelve tal cual en USD (el frontend lo convierte solo
    # para mostrarlo) — únicamente el cálculo interno de gain_pct usa el fx.
    assert asset.current_price == 133.87
    # 133.87 USD * 0.92 = 123.16 EUR -> (123.16 - 120) / 120 ≈ 0.0264
    assert asset.gain_pct == pytest.approx(0.0264, abs=0.001)


@pytest.mark.asyncio
async def test_list_assets_skips_gain_pct_when_fx_unavailable():
    """Si no hay tipo de cambio disponible (proveedor caído y sin caché
    previa), es mejor omitir la ganancia que mostrar un número mal calculado."""
    from services.portfolio_crud_service import list_assets

    mock_db = AsyncMock()
    owner_result = MagicMock()
    owner_result.first.return_value = {"id": "p1"}
    rows_result = MagicMock()
    rows_result.mappings.return_value.all.return_value = [
        {
            "id": "a1", "symbol": "ORCL", "asset_type": "stock", "name": "Oracle Corp",
            "quantity": 100, "avg_buy_price": 120, "currency": "EUR", "notes": None,
            "added_at": "2026-01-01T00:00:00+00:00", "updated_at": "2026-01-01T00:00:00+00:00",
        },
    ]
    mock_db.execute.side_effect = [owner_result, rows_result]

    with patch(
        "services.portfolio_crud_service._get_quote", new_callable=AsyncMock, return_value={"c": 133.87},
    ), patch(
        "services.portfolio_crud_service._get_fx_rate", new_callable=AsyncMock, return_value=None,
    ):
        result = await list_assets(TEST_USER_ID, "p1", mock_db)

    assert result[0].gain_pct is None
    assert result[0].tax_loss_flag is False
