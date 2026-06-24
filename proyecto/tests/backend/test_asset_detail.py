import pytest
from unittest.mock import Mock, patch
import pandas as pd
from datetime import datetime, timezone


def _mock_ticker(info: dict, history_df=None) -> Mock:
    t = Mock()
    t.info = info
    if history_df is not None:
        t.history = Mock(return_value=history_df)
    else:
        t.history = Mock(return_value=pd.DataFrame())
    return t


@pytest.mark.asyncio
async def test_asset_detail_returns_full_info(async_client):
    mock_info = {
        "symbol": "AAPL",
        "longName": "Apple Inc.",
        "quoteType": "EQUITY",
        "sector": "Technology",
        "industry": "Consumer Electronics",
        "marketCap": 3_000_000_000_000,
        "trailingPE": 30.5,
        "volume": 50_000_000,
        "fiftyTwoWeekLow": 150.0,
        "fiftyTwoWeekHigh": 250.0,
        "regularMarketPrice": 198.50,
        "currency": "USD",
        "regularMarketChangePercent": 1.25,
    }
    with patch("services.asset_service.yf.Ticker", return_value=_mock_ticker(mock_info)):
        response = await async_client.get("/api/v1/assets/AAPL")

    assert response.status_code == 200
    data = response.json()
    assert data["ticker"] == "AAPL"
    assert data["name"] == "Apple Inc."
    assert data["type"] == "stock"
    assert data["sector"] == "Technology"
    assert data["industry"] == "Consumer Electronics"
    assert data["market_cap"] == 3_000_000_000_000
    assert data["pe_ratio"] == 30.5
    assert data["volume"] == 50_000_000
    assert data["week_52_low"] == 150.0
    assert data["week_52_high"] == 250.0
    assert data["price"] == 198.50
    assert data["currency"] == "USD"
    assert data["change_pct"] == 1.25


@pytest.mark.asyncio
async def test_asset_detail_not_found(async_client):
    with patch("services.asset_service.yf.Ticker", return_value=_mock_ticker({})):
        response = await async_client.get("/api/v1/assets/ZZZZNOEXISTE")

    assert response.status_code == 404
    data = response.json()
    assert "detail" in data


@pytest.mark.asyncio
async def test_asset_detail_api_error(async_client):
    with patch("services.asset_service.yf.Ticker", side_effect=Exception("API timeout")):
        response = await async_client.get("/api/v1/assets/AAPL")

    assert response.status_code == 503
    data = response.json()
    assert "detail" in data


@pytest.mark.asyncio
async def test_asset_history_returns_data(async_client):
    dates = pd.date_range("2024-01-01", periods=5, freq="D", tz="UTC")
    history_df = pd.DataFrame({
        "Open": [190.0, 191.0, 192.0, 193.0, 194.0],
        "High": [195.0, 196.0, 197.0, 198.0, 199.0],
        "Low": [189.0, 190.0, 191.0, 192.0, 193.0],
        "Close": [194.0, 195.0, 196.0, 197.0, 198.0],
        "Volume": [40_000_000, 41_000_000, 42_000_000, 43_000_000, 44_000_000],
    }, index=dates)

    with patch("services.asset_service.yf.Ticker", return_value=_mock_ticker({"symbol": "AAPL", "longName": "Apple Inc."}, history_df)):
        response = await async_client.get("/api/v1/assets/AAPL/history?period=1y")

    assert response.status_code == 200
    data = response.json()
    assert len(data) == 5
    assert data[0]["date"] is not None
    assert data[0]["open"] == 190.0
    assert data[0]["close"] == 194.0
    assert data[0]["high"] == 195.0
    assert data[0]["low"] == 189.0
    assert data[0]["volume"] == 40_000_000


@pytest.mark.asyncio
async def test_asset_history_not_found(async_client):
    with patch("services.asset_service.yf.Ticker", return_value=_mock_ticker({})):
        response = await async_client.get("/api/v1/assets/ZZZZNOEXISTE/history")

    assert response.status_code == 404


@pytest.mark.asyncio
async def test_asset_history_api_error(async_client):
    with patch("services.asset_service.yf.Ticker", side_effect=Exception("API timeout")):
        response = await async_client.get("/api/v1/assets/AAPL/history")

    assert response.status_code == 503
