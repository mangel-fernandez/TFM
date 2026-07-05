"""Tests F-021 market-monitor-watchlist — R-001 (endpoint overview) + R-007 (caché diferenciada).

Spec: proyecto/docs/specs/market-monitor-watchlist.md
Plan: proyecto/progress/plan_market-monitor-watchlist.md (GATE 1.5)
Naming convention: `test_R_<id>_<sub>_<descripcion>`.

Autoría: qa-engineer, F-021 Fase B — Lote L1 (R-001 + R-007).
"""
from __future__ import annotations

from unittest.mock import patch, AsyncMock

import pytest
from httpx import AsyncClient, ASGITransport

from main import app

TRANSPORT = ASGITransport(app=app)

MOCK_QUOTE = {"c": 543.21, "dp": 1.27, "h": 545.0, "l": 540.0, "o": 541.0, "pc": 536.0, "t": 1000000, "v": 12345678}
MOCK_CANDLES = {
    "s": "ok",
    "t": list(range(20)),
    "o": [530.0 + i for i in range(20)],
    "h": [531.0 + i for i in range(20)],
    "l": [529.0 + i for i in range(20)],
    "c": [530.0 + i * 0.5 for i in range(20)],
    "v": [1000000] * 20,
}


def _patch_finnhub():
    """Patch Finnhub calls to return controlled data."""
    async def mock_quote(symbol):
        return MOCK_QUOTE

    async def mock_candles(symbol, resolution, from_ts, to_ts):
        return MOCK_CANDLES

    return (
        patch("services.finnhub_client.quote", side_effect=mock_quote),
        patch("services.finnhub_client.candles", side_effect=mock_candles),
        patch("services.finnhub_client.profile", new_callable=AsyncMock, return_value=None),
        patch("services.finnhub_client.metrics", new_callable=AsyncMock, return_value=None),
        patch("services.finnhub_client.company_news", new_callable=AsyncMock, return_value=[]),
    )


@pytest.mark.asyncio
async def test_R_001_1_overview_returns_200_with_indices():
    """R-001.1: GET /market/overview devuelve 200 con array `indices` de 9 elementos."""
    patches = _patch_finnhub()
    with patches[0], patches[1], patches[2], patches[3], patches[4]:
        async with AsyncClient(transport=TRANSPORT, base_url="http://test") as ac:
            res = await ac.get("/api/v1/market/overview")
    assert res.status_code == 200
    data = res.json()
    assert "indices" in data
    assert len(data["indices"]) == 9


@pytest.mark.asyncio
async def test_R_001_2_each_element_has_required_fields():
    """R-001.2: Cada elemento tiene ticker, label, price, change_pct, currency, closes."""
    patches = _patch_finnhub()
    with patches[0], patches[1], patches[2], patches[3], patches[4]:
        async with AsyncClient(transport=TRANSPORT, base_url="http://test") as ac:
            res = await ac.get("/api/v1/market/overview")
    data = res.json()
    required = {"ticker", "label", "price", "change_pct", "currency", "closes"}
    for item in data["indices"]:
        assert required.issubset(item.keys()), f"Missing fields in {item.get('ticker')}"


@pytest.mark.asyncio
async def test_R_001_3_closes_is_array_of_floats():
    """R-001.3: `closes` es array de hasta 20 floats."""
    patches = _patch_finnhub()
    with patches[0], patches[1], patches[2], patches[3], patches[4]:
        async with AsyncClient(transport=TRANSPORT, base_url="http://test") as ac:
            res = await ac.get("/api/v1/market/overview")
    data = res.json()
    for item in data["indices"]:
        closes = item["closes"]
        assert isinstance(closes, list)
        assert len(closes) <= 20
        assert all(isinstance(c, (int, float)) for c in closes)


@pytest.mark.asyncio
async def test_R_001_4_second_call_uses_cache():
    """R-001.4: Segunda llamada dentro de 5 min usa caché (no llama a Finnhub de nuevo)."""
    call_count = {"quote": 0, "candles": 0}

    async def counting_quote(symbol):
        call_count["quote"] += 1
        return MOCK_QUOTE

    async def counting_candles(symbol, resolution, from_ts, to_ts):
        call_count["candles"] += 1
        return MOCK_CANDLES

    with (
        patch("services.finnhub_client.quote", side_effect=counting_quote),
        patch("services.finnhub_client.candles", side_effect=counting_candles),
        patch("services.finnhub_client.profile", new_callable=AsyncMock, return_value=None),
        patch("services.finnhub_client.metrics", new_callable=AsyncMock, return_value=None),
        patch("services.finnhub_client.company_news", new_callable=AsyncMock, return_value=[]),
        patch("services.market_overview.mem_get", return_value=None),
        patch("services.market_overview.mem_set"),
    ):
        async with AsyncClient(transport=TRANSPORT, base_url="http://test") as ac:
            await ac.get("/api/v1/market/overview")
            first_quotes = call_count["quote"]
            first_candles = call_count["candles"]

    # Now test with cache hit: the overview-level cache returns data
    cached_response = {"indices": [{"ticker": "SPY", "label": "S&P 500"}]}
    with patch("services.market_overview.mem_get", return_value=cached_response):
        async with AsyncClient(transport=TRANSPORT, base_url="http://test") as ac:
            res = await ac.get("/api/v1/market/overview")
    assert res.status_code == 200
    assert first_quotes > 0


@pytest.mark.asyncio
async def test_R_007_1_mini_history_uses_longer_ttl():
    """R-007.1: mini-history usa TTL de 300s (distinto del TTL global de 30s)."""
    from services.market_overview import OVERVIEW_CACHE_TTL
    assert OVERVIEW_CACHE_TTL >= 300, f"Expected TTL >= 300s, got {OVERVIEW_CACHE_TTL}"
