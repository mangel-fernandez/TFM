import pytest
from unittest.mock import AsyncMock, patch
import time


def _make_candles(prices: list[float]) -> dict:
    now = int(time.time())
    n = len(prices)
    return {
        "s": "ok",
        "t": [now - 86400 * (n - i) for i in range(n)],
        "o": prices,
        "h": [p * 1.02 for p in prices],
        "l": [p * 0.98 for p in prices],
        "c": prices,
        "v": [1000000] * n,
    }


MOCK_PROFILE = {"ticker": "TEST", "name": "Test Corp", "finnhubIndustry": "Technology", "currency": "USD"}
PRICES = [100 + i * 0.5 for i in range(252)]
MOCK_CANDLES = _make_candles(PRICES)


HOLDINGS = [
    {"ticker": "AAPL", "weight": 0.50},
    {"ticker": "SPY", "weight": 0.30},
    {"ticker": "BTC-USD", "weight": 0.20},
]


@pytest.mark.asyncio
async def test_portfolio_analyze_returns_metrics(async_client):
    with patch("services.asset_service.fh.profile", new_callable=AsyncMock, return_value=MOCK_PROFILE), \
         patch("services.asset_service.fh.candles", new_callable=AsyncMock, return_value=MOCK_CANDLES):
        response = await async_client.post("/api/v1/portfolio/analyze", json={"holdings": HOLDINGS})

    assert response.status_code == 200
    data = response.json()
    assert "sharpe_ratio" in data
    assert "annualized_volatility" in data
    assert "max_drawdown" in data
    assert "total_return" in data
    assert "annualized_return" in data


@pytest.mark.asyncio
async def test_portfolio_concentration_metrics(async_client):
    with patch("services.asset_service.fh.profile", new_callable=AsyncMock, return_value=MOCK_PROFILE), \
         patch("services.asset_service.fh.candles", new_callable=AsyncMock, return_value=MOCK_CANDLES):
        response = await async_client.post("/api/v1/portfolio/analyze", json={
            "holdings": [
                {"ticker": "AAPL", "weight": 0.70},
                {"ticker": "SPY", "weight": 0.20},
                {"ticker": "BTC-USD", "weight": 0.10},
            ]
        })

    assert response.status_code == 200
    data = response.json()
    assert data["top_holding_pct"] == 70.0
    assert data["top3_pct"] == pytest.approx(100.0)
    assert data["hhi"] > 0.5


@pytest.mark.asyncio
async def test_portfolio_holdings_contributions(async_client):
    with patch("services.asset_service.fh.profile", new_callable=AsyncMock, return_value=MOCK_PROFILE), \
         patch("services.asset_service.fh.candles", new_callable=AsyncMock, return_value=MOCK_CANDLES):
        response = await async_client.post("/api/v1/portfolio/analyze", json={"holdings": HOLDINGS})

    data = response.json()
    for h in data["holdings"]:
        assert "ticker" in h
        assert "weight" in h
        assert "contribution_risk" in h
        assert "contribution_return" in h


@pytest.mark.asyncio
async def test_portfolio_empty_returns_422(async_client):
    response = await async_client.post("/api/v1/portfolio/analyze", json={"holdings": []})
    assert response.status_code == 422


@pytest.mark.asyncio
async def test_portfolio_invalid_ticker(async_client):
    with patch("services.asset_service.fh.profile", new_callable=AsyncMock, return_value=None), \
         patch("services.asset_service.fh.candles", new_callable=AsyncMock, return_value=None):
        response = await async_client.post("/api/v1/portfolio/analyze", json={
            "holdings": [{"ticker": "ZZZZNOEXISTE", "weight": 1.0}]
        })

    assert response.status_code == 400
    data = response.json()
    assert "detail" in data


@pytest.mark.asyncio
async def test_portfolio_normalizes_weights(async_client):
    with patch("services.asset_service.fh.profile", new_callable=AsyncMock, return_value=MOCK_PROFILE), \
         patch("services.asset_service.fh.candles", new_callable=AsyncMock, return_value=MOCK_CANDLES):
        response = await async_client.post("/api/v1/portfolio/analyze", json={
            "holdings": [
                {"ticker": "AAPL", "weight": 50},
                {"ticker": "SPY", "weight": 30},
                {"ticker": "BTC-USD", "weight": 20},
            ]
        })

    assert response.status_code == 200
    data = response.json()
    weights = [h["weight"] for h in data["holdings"]]
    assert abs(sum(weights) - 1.0) < 0.01
