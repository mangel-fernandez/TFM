import pytest
from unittest.mock import Mock, patch


def _mock_ticker(info: dict) -> Mock:
    t = Mock()
    t.info = info
    return t


def _mock_search(quotes: list[dict]) -> Mock:
    s = Mock()
    s.quotes = quotes
    return s


@pytest.mark.asyncio
async def test_search_by_ticker_returns_asset(async_client):
    mock_info = {
        "symbol": "AAPL",
        "longName": "Apple Inc.",
        "regularMarketPrice": 198.50,
        "currency": "USD",
        "regularMarketChangePercent": 1.25,
        "quoteType": "EQUITY",
    }
    with patch("services.asset_service.yf.Ticker", return_value=_mock_ticker(mock_info)), \
         patch("services.asset_service.yf.Search", return_value=_mock_search([])):
        response = await async_client.get("/api/v1/assets/search?q=AAPL")

    assert response.status_code == 200
    data = response.json()
    assert data["query"] == "AAPL"
    assert len(data["results"]) >= 1
    result = data["results"][0]
    assert result["ticker"] == "AAPL"
    assert result["name"] == "Apple Inc."
    assert result["type"] == "stock"
    assert result["price"] == 198.50
    assert result["currency"] == "USD"
    assert result["change_pct"] == 1.25


@pytest.mark.asyncio
async def test_search_by_name_returns_matches(async_client):
    with patch("services.asset_service.yf.Ticker", return_value=_mock_ticker({})), \
         patch("services.asset_service.yf.Search", return_value=_mock_search([
             {
                 "symbol": "BTC-USD",
                 "longName": "Bitcoin USD",
                 "quoteType": "CRYPTOCURRENCY",
                 "regularMarketPrice": 67000.0,
                 "currency": "USD",
                 "regularMarketChangePercent": 2.5,
             }
         ])):
        response = await async_client.get("/api/v1/assets/search?q=Bitcoin")

    assert response.status_code == 200
    data = response.json()
    assert len(data["results"]) >= 1
    result = data["results"][0]
    assert result["ticker"] == "BTC-USD"
    assert result["name"] == "Bitcoin USD"
    assert result["type"] == "crypto"
    assert result["price"] == 67000.0


@pytest.mark.asyncio
async def test_search_no_results_returns_empty(async_client):
    with patch("services.asset_service.yf.Ticker", return_value=_mock_ticker({})), \
         patch("services.asset_service.yf.Search", return_value=_mock_search([])):
        response = await async_client.get("/api/v1/assets/search?q=ZZZZNOEXISTE")

    assert response.status_code == 200
    data = response.json()
    assert len(data["results"]) == 0


@pytest.mark.asyncio
async def test_search_multi_type(async_client):
    with patch("services.asset_service.yf.Ticker", return_value=_mock_ticker({
        "symbol": "SPY",
        "longName": "SPDR S&P 500 ETF",
        "quoteType": "ETF",
        "regularMarketPrice": 520.0,
        "currency": "USD",
        "regularMarketChangePercent": 0.5,
    })), \
         patch("services.asset_service.yf.Search", return_value=_mock_search([])):
        response = await async_client.get("/api/v1/assets/search?q=SPY")

    assert response.status_code == 200
    data = response.json()
    assert len(data["results"]) >= 1
    result = data["results"][0]
    assert result["ticker"] == "SPY"
    assert result["type"] == "etf"
    assert result["name"] == "SPDR S&P 500 ETF"


@pytest.mark.asyncio
async def test_search_results_have_complete_metadata(async_client):
    with patch("services.asset_service.yf.Ticker", return_value=_mock_ticker({
        "symbol": "AAPL",
        "longName": "Apple Inc.",
        "regularMarketPrice": 198.50,
        "currency": "USD",
        "regularMarketChangePercent": 1.25,
        "quoteType": "EQUITY",
    })), \
         patch("services.asset_service.yf.Search", return_value=_mock_search([])):
        response = await async_client.get("/api/v1/assets/search?q=AAPL")

    data = response.json()
    result = data["results"][0]
    assert set(result.keys()) == {"ticker", "name", "type", "price", "currency", "change_pct"}


@pytest.mark.asyncio
async def test_search_query_too_short(async_client):
    response = await async_client.get("/api/v1/assets/search?q=A")
    assert response.status_code == 422


@pytest.mark.asyncio
async def test_search_api_error_returns_friendly_message(async_client):
    with patch("services.asset_service.yf.Ticker", side_effect=Exception("API timeout")):
        response = await async_client.get("/api/v1/assets/search?q=AAPL")

    assert response.status_code == 503
    data = response.json()
    assert "detail" in data
