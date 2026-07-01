import pytest
from unittest.mock import AsyncMock, patch


@pytest.mark.asyncio
async def test_search_by_ticker_returns_asset(async_client):
    with patch("services.asset_service.fh.search", new_callable=AsyncMock, return_value=[
        {"symbol": "AAPL", "description": "Apple Inc.", "type": "Common Stock"}
    ]), patch("services.asset_service.fh.quote", new_callable=AsyncMock, return_value={
        "c": 198.50, "dp": 1.25, "h": 200, "l": 197, "o": 198, "pc": 196, "t": 0, "v": 50000000
    }):
        response = await async_client.get("/api/v1/assets/search?q=AAPL")

    assert response.status_code == 200
    data = response.json()
    assert data["query"] == "AAPL"
    assert len(data["results"]) >= 1
    result = data["results"][0]
    assert result["ticker"] == "AAPL"
    assert result["name"] == "Apple Inc."
    assert result["price"] == 198.50
    assert result["change_pct"] == pytest.approx(0.0125)


@pytest.mark.asyncio
async def test_search_no_results_returns_empty(async_client):
    with patch("services.asset_service.fh.search", new_callable=AsyncMock, return_value=[]):
        response = await async_client.get("/api/v1/assets/search?q=ZZZZNOEXISTE")

    assert response.status_code == 200
    data = response.json()
    assert len(data["results"]) == 0


@pytest.mark.asyncio
async def test_search_results_have_complete_metadata(async_client):
    with patch("services.asset_service.fh.search", new_callable=AsyncMock, return_value=[
        {"symbol": "AAPL", "description": "Apple Inc.", "type": "Common Stock"}
    ]), patch("services.asset_service.fh.quote", new_callable=AsyncMock, return_value={
        "c": 198.50, "dp": 1.25, "h": 200, "l": 197, "o": 198, "pc": 196, "t": 0, "v": 50000000
    }):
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
    with patch("services.asset_service.fh.search", new_callable=AsyncMock, side_effect=Exception("API timeout")):
        response = await async_client.get("/api/v1/assets/search?q=ERRORTEST")

    assert response.status_code == 503
