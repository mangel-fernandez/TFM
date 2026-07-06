import pytest
from unittest.mock import AsyncMock, patch
import time


MOCK_QUOTE = {"c": 198.50, "dp": 1.25, "h": 200, "l": 197, "o": 198, "pc": 196, "t": 0, "v": 50000000}
MOCK_PROFILE = {
    "ticker": "AAPL",
    "name": "Apple Inc",
    "finnhubIndustry": "Technology",
    "marketCapitalization": 3000000,
    "currency": "USD",
    "country": "US",
}
MOCK_METRICS = {
    "peNormalizedAnnual": 30.5,
    "52WeekHigh": 250.0,
    "52WeekLow": 150.0,
}

now = int(time.time())
MOCK_CANDLES = {
    "s": "ok",
    "t": [now - 86400 * i for i in range(5, 0, -1)],
    "o": [190.0, 191.0, 192.0, 193.0, 194.0],
    "h": [195.0, 196.0, 197.0, 198.0, 199.0],
    "l": [189.0, 190.0, 191.0, 192.0, 193.0],
    "c": [194.0, 195.0, 196.0, 197.0, 198.0],
    "v": [40000000, 41000000, 42000000, 43000000, 44000000],
}


@pytest.mark.asyncio
async def test_asset_detail_returns_full_info(async_client):
    with patch("services.asset_service.fh.quote", new_callable=AsyncMock, return_value=MOCK_QUOTE), \
         patch("services.asset_service.fh.profile", new_callable=AsyncMock, return_value=MOCK_PROFILE), \
         patch("services.asset_service.fh.metrics", new_callable=AsyncMock, return_value=MOCK_METRICS), \
         patch("services.asset_service.fh.company_news", new_callable=AsyncMock, return_value=[]):
        response = await async_client.get("/api/v1/assets/AAPL")

    assert response.status_code == 200
    data = response.json()
    assert data["ticker"] == "AAPL"
    assert data["name"] == "Apple Inc"
    assert data["type"] == "stock"
    assert data["sector"] == "Technology"
    assert data["market_cap"] == 3000000000000
    assert data["pe_ratio"] == 30.5
    assert data["week_52_low"] == 150.0
    assert data["week_52_high"] == 250.0
    assert data["price"] == 198.50
    assert data["currency"] == "USD"


@pytest.mark.asyncio
async def test_asset_detail_not_found(async_client):
    with patch("services.asset_service.fh.quote", new_callable=AsyncMock, return_value=None), \
         patch("services.asset_service.fh.profile", new_callable=AsyncMock, return_value=None), \
         patch("services.asset_service.fh.metrics", new_callable=AsyncMock, return_value=None):
        response = await async_client.get("/api/v1/assets/ZZZZNOEXISTE")

    assert response.status_code == 404


@pytest.mark.asyncio
async def test_asset_history_returns_data(async_client):
    with patch("services.asset_service.fh.quote", new_callable=AsyncMock, return_value=MOCK_QUOTE), \
         patch("services.asset_service.fh.profile", new_callable=AsyncMock, return_value=MOCK_PROFILE), \
         patch("services.asset_service.fh.candles", new_callable=AsyncMock, return_value=MOCK_CANDLES):
        response = await async_client.get("/api/v1/assets/AAPL/history?period=1y")

    assert response.status_code == 200
    data = response.json()
    assert len(data) == 5
    assert data[0]["open"] == 190.0
    assert data[0]["close"] == 194.0
    assert data[0]["volume"] == 40000000


@pytest.mark.asyncio
async def test_asset_history_not_found(async_client):
    with patch("services.asset_service.fh.candles", new_callable=AsyncMock, return_value=None):
        response = await async_client.get("/api/v1/assets/ZZZZNOEXISTE/history")

    assert response.status_code == 404


# ── Cripto genérica (opción B): cualquier ticker "XXX-USD", no un allowlist ──

@pytest.mark.asyncio
async def test_asset_detail_generic_crypto_ticker_not_in_labels(async_client):
    """Un ticker cripto fuera de CRYPTO_LABELS (ej: DOT-USD) debe resolverse
    igualmente vía Yahoo, mostrando su propio símbolo como nombre."""
    yahoo_quote_mock = {"c": 7.25, "dp": 1.5}
    with patch("services.asset_service.fh.yahoo_quote", new_callable=AsyncMock, return_value=yahoo_quote_mock):
        response = await async_client.get("/api/v1/assets/DOT-USD")

    assert response.status_code == 200
    data = response.json()
    assert data["ticker"] == "DOT-USD"
    assert data["type"] == "crypto"
    assert data["name"] == "DOT-USD"
    assert data["price"] == 7.25


@pytest.mark.asyncio
async def test_asset_detail_known_crypto_uses_friendly_name(async_client):
    """Un ticker cripto SÍ presente en CRYPTO_LABELS muestra su nombre legible."""
    yahoo_quote_mock = {"c": 62000.0, "dp": 2.1}
    with patch("services.asset_service.fh.yahoo_quote", new_callable=AsyncMock, return_value=yahoo_quote_mock):
        response = await async_client.get("/api/v1/assets/BTC-USD")

    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Bitcoin"


@pytest.mark.parametrize("symbol", ["AAPL", "BRK.B", "MSFT"])
def test_is_crypto_rejects_stock_tickers(symbol):
    from services.asset_service import _is_crypto
    assert _is_crypto(symbol) is False


@pytest.mark.parametrize("symbol", ["BTC-USD", "DOT-USD", "shib-usd"])
def test_is_crypto_accepts_any_usd_pair(symbol):
    from services.asset_service import _is_crypto
    assert _is_crypto(symbol) is True
