import pytest
import numpy as np
from unittest.mock import patch, AsyncMock
from datetime import datetime, timedelta


def _make_price_series(n: int = 252, base: float = 100.0) -> dict[str, float]:
    np.random.seed(42)
    prices = [base]
    for _ in range(n - 1):
        ret = np.random.normal(0.0005, 0.015)
        prices.append(prices[-1] * (1 + ret))
    start = datetime(2024, 1, 1)
    return {(start + timedelta(days=i)).strftime("%Y-%m-%d"): round(p, 4) for i, p in enumerate(prices)}


@pytest.fixture(autouse=True)
def _mock_jwt():
    with patch("core.auth.get_settings") as mock:
        mock.return_value.supabase_jwt_secret = "test-secret"
        yield


@pytest.mark.asyncio
async def test_dispersion_endpoint_returns_cone(async_client):
    prices = _make_price_series(252)
    with patch("api.quant.get_price_series", new_callable=AsyncMock, return_value=prices):
        response = await async_client.get("/api/v1/quant/dispersion/AAPL")

    assert response.status_code == 200
    data = response.json()
    assert "disclaimer" in data
    assert "cone" in data
    assert len(data["cone"]["days"]) == 30
    assert len(data["cone"]["p10"]) == 30
    assert len(data["cone"]["p50"]) == 30
    assert len(data["cone"]["p90"]) == 30
    assert data["last_price"] > 0
    assert data["horizon_days"] == 30


@pytest.mark.asyncio
async def test_dispersion_cone_p10_below_p90(async_client):
    prices = _make_price_series(252)
    with patch("api.quant.get_price_series", new_callable=AsyncMock, return_value=prices):
        response = await async_client.get("/api/v1/quant/dispersion/AAPL")

    data = response.json()
    for p10, p90 in zip(data["cone"]["p10"], data["cone"]["p90"]):
        assert p10 <= p90


@pytest.mark.asyncio
async def test_dispersion_insufficient_data(async_client):
    short_prices = _make_price_series(20)
    with patch("api.quant.get_price_series", new_callable=AsyncMock, return_value=short_prices):
        response = await async_client.get("/api/v1/quant/dispersion/AAPL")

    assert response.status_code == 400


@pytest.mark.asyncio
async def test_dispersion_no_data(async_client):
    with patch("api.quant.get_price_series", new_callable=AsyncMock, return_value=None):
        response = await async_client.get("/api/v1/quant/dispersion/ZZZZZ")

    assert response.status_code == 400


@pytest.mark.asyncio
async def test_dispersion_includes_benchmark(async_client):
    prices = _make_price_series(252)
    with patch("api.quant.get_price_series", new_callable=AsyncMock, return_value=prices):
        response = await async_client.get("/api/v1/quant/dispersion/AAPL")

    data = response.json()
    assert "benchmark" in data
    assert "mean_daily_change_pct" in data["benchmark"]
    assert "std_daily_change_pct" in data["benchmark"]


@pytest.mark.asyncio
async def test_dispersion_includes_moving_average(async_client):
    prices = _make_price_series(252)
    with patch("api.quant.get_price_series", new_callable=AsyncMock, return_value=prices):
        response = await async_client.get("/api/v1/quant/dispersion/AAPL")

    data = response.json()
    assert "moving_average" in data
    assert data["moving_average"]["window"] > 0
    assert len(data["moving_average"]["values"]) > 0


@pytest.mark.asyncio
async def test_dispersion_model_stats(async_client):
    prices = _make_price_series(252)
    with patch("api.quant.get_price_series", new_callable=AsyncMock, return_value=prices):
        response = await async_client.get("/api/v1/quant/dispersion/AAPL")

    data = response.json()
    assert "model_stats" in data
    assert data["model_stats"]["training_samples"] > 0
    assert len(data["model_stats"]["features"]) > 0
    assert data["model_stats"]["annualized_volatility_pct"] > 0


@pytest.mark.asyncio
async def test_dispersion_custom_horizon(async_client):
    prices = _make_price_series(252)
    with patch("api.quant.get_price_series", new_callable=AsyncMock, return_value=prices):
        response = await async_client.get("/api/v1/quant/dispersion/AAPL?horizon=60")

    assert response.status_code == 200
    data = response.json()
    assert data["horizon_days"] == 60
    assert len(data["cone"]["days"]) == 60
