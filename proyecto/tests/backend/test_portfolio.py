import pytest
from unittest.mock import Mock, patch
import pandas as pd
from datetime import datetime, timezone


def _make_price_df(prices: list[float], start="2024-01-01") -> pd.DataFrame:
    dates = pd.date_range(start, periods=len(prices), freq="D", tz="UTC")
    return pd.DataFrame({
        "Open": prices,
        "High": [p * 1.02 for p in prices],
        "Low": [p * 0.98 for p in prices],
        "Close": prices,
        "Volume": [1_000_000] * len(prices),
    }, index=dates)


def _mock_ticker(info: dict, history_df: pd.DataFrame | None = None) -> Mock:
    t = Mock()
    t.info = info
    t.history = Mock(return_value=history_df if history_df is not None else pd.DataFrame())
    return t


HOLDINGS = [
    {"ticker": "AAPL", "weight": 0.50},
    {"ticker": "SPY", "weight": 0.30},
    {"ticker": "BTC-USD", "weight": 0.20},
]


@pytest.mark.asyncio
async def test_portfolio_analyze_returns_metrics(async_client):
    prices = [100 + i * 0.5 for i in range(252)]
    mock_df = _make_price_df(prices)

    def side_effect(ticker_symbol):
        return _mock_ticker(
            {"symbol": ticker_symbol, "longName": ticker_symbol},
            mock_df,
        )

    with patch("services.portfolio_service.yf.Ticker", side_effect=side_effect):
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
    prices = [100 + i * 0.5 for i in range(252)]
    mock_df = _make_price_df(prices)

    def side_effect(ticker_symbol):
        return _mock_ticker({"symbol": ticker_symbol, "longName": ticker_symbol}, mock_df)

    with patch("services.portfolio_service.yf.Ticker", side_effect=side_effect):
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
    prices = [100 + i * 0.5 for i in range(252)]
    mock_df = _make_price_df(prices)

    def side_effect(ticker_symbol):
        return _mock_ticker({"symbol": ticker_symbol, "longName": ticker_symbol}, mock_df)

    with patch("services.portfolio_service.yf.Ticker", side_effect=side_effect):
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
    def side_effect(ticker_symbol):
        return _mock_ticker({})

    with patch("services.portfolio_service.yf.Ticker", side_effect=side_effect):
        response = await async_client.post("/api/v1/portfolio/analyze", json={
            "holdings": [{"ticker": "ZZZZNOEXISTE", "weight": 1.0}]
        })

    assert response.status_code == 400
    data = response.json()
    assert "detail" in data
    assert "ZZZZNOEXISTE" in data["detail"]


@pytest.mark.asyncio
async def test_portfolio_normalizes_weights(async_client):
    prices = [100 + i * 0.5 for i in range(252)]
    mock_df = _make_price_df(prices)

    def side_effect(ticker_symbol):
        return _mock_ticker({"symbol": ticker_symbol, "longName": ticker_symbol}, mock_df)

    with patch("services.portfolio_service.yf.Ticker", side_effect=side_effect):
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
