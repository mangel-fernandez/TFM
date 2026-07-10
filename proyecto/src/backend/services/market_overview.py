import asyncio
import time
from cachetools import TTLCache
from services import finnhub_client as fh
from services.asset_service import _get_quote

OVERVIEW_CACHE_TTL = 300

_overview_cache: TTLCache = TTLCache(maxsize=4, ttl=OVERVIEW_CACHE_TTL)

MARKET_ETFS: list[dict[str, str]] = [
    {"ticker": "SPY", "label": "S&P 500", "currency": "USD"},
    {"ticker": "QQQ", "label": "NASDAQ", "currency": "USD"},
    {"ticker": "DIA", "label": "Dow Jones", "currency": "USD"},
    {"ticker": "EWJ", "label": "Nikkei", "currency": "USD"},
    {"ticker": "FXI", "label": "China", "currency": "USD"},
    {"ticker": "EWG", "label": "DAX", "currency": "USD"},
    {"ticker": "EWU", "label": "FTSE", "currency": "USD"},
    {"ticker": "EWP", "label": "IBEX", "currency": "USD"},
    {"ticker": "EEM", "label": "Emergentes", "currency": "USD"},
]

CRYPTO_ASSETS: list[dict[str, str]] = [
    {"ticker": "BTC-USD", "label": "Bitcoin", "currency": "USD"},
    {"ticker": "ETH-USD", "label": "Ethereum", "currency": "USD"},
    {"ticker": "SOL-USD", "label": "Solana", "currency": "USD"},
]

CACHE_KEY = "market_overview"


def mem_get(key: str):
    return _overview_cache.get(key)


def mem_set(key: str, value):
    _overview_cache[key] = value


async def _fetch_mini_history(symbol: str, days: int = 30) -> list[float]:
    now = int(time.time())
    from_ts = now - (days * 86400)
    data = await fh.candles(symbol, "D", from_ts, now)
    if not data or data.get("s") == "no_data":
        return []
    closes = data.get("c", [])
    return [float(c) for c in closes[-20:]]


async def _fetch_index(etf: dict) -> dict | None:
    ticker = etf["ticker"]
    # _get_quote y no fh.quote: hereda la caché de 30s y el fallback a Yahoo
    # cuando Finnhub está en cooldown por rate limit (F-033).
    quote, closes = await asyncio.gather(
        _get_quote(ticker),
        _fetch_mini_history(ticker),
    )
    if not quote:
        return None
    return {
        "ticker": ticker,
        "label": etf["label"],
        "price": quote.get("c"),
        "change_pct": quote.get("dp", 0) / 100 if quote.get("dp") else 0,
        "currency": etf["currency"],
        "closes": closes,
    }


async def _fetch_crypto(asset: dict) -> dict | None:
    ticker = asset["ticker"]
    quote, closes = await asyncio.gather(
        fh.yahoo_quote(ticker),
        _fetch_mini_history(ticker),
    )
    if not quote:
        return None
    return {
        "ticker": ticker,
        "label": asset["label"],
        "price": quote.get("c"),
        "change_pct": quote.get("dp", 0) / 100 if quote.get("dp") else 0,
        "currency": asset["currency"],
        "closes": closes,
    }


async def get_market_overview() -> dict:
    cached = mem_get(CACHE_KEY)
    if cached is not None:
        return cached

    idx_results, crypto_results = await asyncio.gather(
        asyncio.gather(*[_fetch_index(etf) for etf in MARKET_ETFS]),
        asyncio.gather(*[_fetch_crypto(c) for c in CRYPTO_ASSETS]),
    )
    indices = [r for r in idx_results if r is not None]
    crypto = [r for r in crypto_results if r is not None]

    response = {"indices": indices, "crypto": crypto}
    mem_set(CACHE_KEY, response)
    return response
