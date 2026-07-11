"""Tests del hardening de proveedores de mercado (2026-07-10).

Cubre: circuit breaker tras 429 de Finnhub, fallback a Yahoo en quotes
(alertas, ficha de activo y market overview), filtrado de filas null en
candles de Yahoo, y degradación de KPIs (caché "último valor bueno" +
meta de Yahoo para nombre/52 semanas).
"""
from __future__ import annotations

import time
from unittest.mock import AsyncMock, MagicMock, patch

import httpx
import pytest

from services import finnhub_client as fh
from services import market_cache as mc
from services.asset_service import _get_metrics, _get_profile, _get_quote

YAHOO_QUOTE = {
    "c": 316.22, "dp": 0.9, "v": 44882363,
    "name": "Apple Inc.", "currency": "USD",
    "wk52h": 317.4, "wk52l": 201.5,
}


def _mock_http_client(response: httpx.Response) -> MagicMock:
    # raise_for_status() exige que la respuesta tenga un request asociado
    response.request = httpx.Request("GET", "http://test")
    client = MagicMock()
    client.get = AsyncMock(return_value=response)
    return client


# ── Circuit breaker (429) ────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_429_activates_cooldown_and_skips_finnhub():
    """Un 429 de Finnhub activa el cooldown; la siguiente llamada ni siquiera
    sale a la red (0 peticiones durante el cooldown)."""
    client = _mock_http_client(httpx.Response(429))
    with patch("services.finnhub_client._get_client", return_value=client):
        assert await fh.quote("AAPL") is None
        assert fh._rate_limit_until > time.time()
        calls_after_429 = client.get.call_count
        assert await fh.quote("MSFT") is None
        assert client.get.call_count == calls_after_429  # sin nueva petición


@pytest.mark.asyncio
async def test_quote_falls_back_to_yahoo_during_cooldown():
    """El camino de las alertas (_get_quote) sirve precio vía Yahoo aunque
    Finnhub esté en cooldown."""
    fh._rate_limit_until = time.time() + 60
    with patch("services.finnhub_client.yahoo_quote", new_callable=AsyncMock, return_value=YAHOO_QUOTE):
        q = await _get_quote("AAPL")
    assert q is not None
    assert q["c"] == 316.22


# ── Candles de Yahoo con huecos null ─────────────────────────────────────

@pytest.mark.asyncio
async def test_yahoo_candles_filters_null_rows():
    """Yahoo devuelve null en huecos sin cotización; esas filas se descartan
    en vez de romper con float(None) a los consumidores (sparklines, histórico)."""
    payload = {"chart": {"result": [{
        "timestamp": [1, 2, 3],
        "indicators": {"quote": [{
            "open": [10.0, None, 12.0],
            "high": [11.0, None, 13.0],
            "low": [9.0, None, 11.0],
            "close": [10.5, None, 12.5],
            "volume": [100, None, None],
        }]},
    }]}}
    client = _mock_http_client(httpx.Response(200, json=payload))
    with patch("services.finnhub_client._get_client", return_value=client):
        data = await fh._yahoo_candles("AAPL", 0, 3)
    assert data is not None
    assert data["t"] == [1, 3]
    assert data["c"] == [10.5, 12.5]
    assert data["v"] == [100, 0]  # volumen null degrada a 0, no rompe


# ── Degradación de KPIs ──────────────────────────────────────────────────

@pytest.mark.asyncio
async def test_profile_and_metrics_serve_last_good_when_provider_fails():
    """Si la TTL caducó y el proveedor falla, se sirve el último valor bueno
    (mejor un PE/market cap viejo que un hueco)."""
    mc.slow_set(mc.profile_key("AAPL"), {"name": "Apple Inc", "marketCapitalization": 3000000})
    mc.slow_set(mc.metrics_key("AAPL"), {"peNormalizedAnnual": 30.5})
    mc._slow_cache.clear()  # simula la caducidad de la TTL

    with patch("services.asset_service.fh.profile", new_callable=AsyncMock, return_value=None), \
         patch("services.asset_service.fh.metrics", new_callable=AsyncMock, return_value=None):
        profile = await _get_profile("AAPL")
        metrics = await _get_metrics("AAPL")

    assert profile == {"name": "Apple Inc", "marketCapitalization": 3000000}
    assert metrics == {"peNormalizedAnnual": 30.5}


@pytest.mark.asyncio
async def test_asset_detail_degrades_name_and_52w_from_yahoo(async_client):
    """Con Finnhub caído del todo y sin last-good, la ficha carga igualmente:
    precio, nombre, moneda y 52 semanas salen del meta de Yahoo."""
    with patch("services.asset_service.fh.quote", new_callable=AsyncMock, return_value=None), \
         patch("services.asset_service.fh.yahoo_quote", new_callable=AsyncMock, return_value=YAHOO_QUOTE), \
         patch("services.asset_service.fh.profile", new_callable=AsyncMock, return_value=None), \
         patch("services.asset_service.fh.metrics", new_callable=AsyncMock, return_value=None), \
         patch("services.asset_service.fh.company_news", new_callable=AsyncMock, return_value=[]):
        response = await async_client.get("/api/v1/assets/AAPL")

    assert response.status_code == 200
    data = response.json()
    assert data["price"] == 316.22
    assert data["name"] == "Apple Inc."
    assert data["currency"] == "USD"
    assert data["week_52_high"] == 317.4
    assert data["week_52_low"] == 201.5
    assert data["pe_ratio"] is None  # sin fuente alternativa, degrada a vacío


@pytest.mark.asyncio
async def test_market_overview_survives_finnhub_outage(async_client):
    """El overview devuelve los 9 índices vía Yahoo cuando Finnhub falla
    (antes _fetch_index llamaba a fh.quote sin fallback y se quedaba vacío)."""
    candles = {"s": "ok", "t": list(range(20)), "o": [1.0] * 20, "h": [1.0] * 20,
               "l": [1.0] * 20, "c": [1.0] * 20, "v": [1] * 20}
    with patch("services.finnhub_client.quote", new_callable=AsyncMock, return_value=None), \
         patch("services.finnhub_client.yahoo_quote", new_callable=AsyncMock, return_value=YAHOO_QUOTE), \
         patch("services.finnhub_client.candles", new_callable=AsyncMock, return_value=candles):
        response = await async_client.get("/api/v1/market/overview")

    assert response.status_code == 200
    data = response.json()
    assert len(data["indices"]) == 9
    assert all(i["price"] == 316.22 for i in data["indices"])


# ── Caché de series históricas (lote cuota/latencia 2026-07-11) ──────────

_CANDLES_OK = {"s": "ok", "t": [1720000000, 1720086400], "o": [1.0, 2.0],
               "h": [1.0, 2.0], "l": [1.0, 2.0], "c": [1.5, 2.5], "v": [10, 20]}


@pytest.mark.asyncio
async def test_price_series_cached_within_ttl():
    """Dos llamadas seguidas a get_price_series solo pegan una vez al
    proveedor: la segunda sale de la caché de series (antes no cacheaba y
    cada análisis de cartera re-pedía 365 días de velas por ticker)."""
    from services.asset_service import get_price_series

    mock = AsyncMock(return_value=_CANDLES_OK)
    with patch("services.asset_service.fh.candles", mock):
        first = await get_price_series("AAPL", days=365)
        second = await get_price_series("AAPL", days=365)

    assert first == second
    assert len(first) == 2
    assert mock.call_count == 1


@pytest.mark.asyncio
async def test_price_series_empty_result_not_cached():
    """Un fallo del proveedor ({} vacío) NO queda cacheado: la siguiente
    llamada reintenta y puede recuperarse — la caché no debe suprimir la
    cadena de fallback."""
    from services.asset_service import get_price_series

    mock = AsyncMock(side_effect=[None, _CANDLES_OK])
    with patch("services.asset_service.fh.candles", mock):
        assert await get_price_series("AAPL", days=365) == {}
        recovered = await get_price_series("AAPL", days=365)

    assert len(recovered) == 2
    assert mock.call_count == 2


@pytest.mark.asyncio
async def test_asset_history_cache_key_is_stable():
    """La clave de caché de get_asset_history ya no rota con time.time():
    dos peticiones seguidas del mismo (símbolo, periodo) producen una sola
    llamada al proveedor."""
    from services.asset_service import get_asset_history

    mock = AsyncMock(return_value=_CANDLES_OK)
    with patch("services.asset_service.fh.candles", mock):
        first = await get_asset_history("AAPL", period="1y")
        second = await get_asset_history("AAPL", period="1y")

    assert len(first) == 2
    assert first == second
    assert mock.call_count == 1
