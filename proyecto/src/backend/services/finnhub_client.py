import httpx
import logging
from core.config import get_settings

logger = logging.getLogger(__name__)
logging.getLogger("httpx").setLevel(logging.WARNING)

_client: httpx.AsyncClient | None = None
_BASE = "https://finnhub.io/api/v1"


def _get_client() -> httpx.AsyncClient:
    global _client
    if _client is None or _client.is_closed:
        _client = httpx.AsyncClient(timeout=15.0)
    return _client


def _token() -> str:
    return get_settings().finnhub_api_key


async def close():
    global _client
    if _client is not None and not _client.is_closed:
        await _client.aclose()
        _client = None


async def quote(symbol: str) -> dict | None:
    try:
        r = await _get_client().get(
            f"{_BASE}/quote", params={"symbol": symbol, "token": _token()}
        )
        r.raise_for_status()
        data = r.json()
        if data.get("c", 0) == 0 and data.get("h", 0) == 0:
            return None
        return data
    except Exception:
        logger.warning("finnhub quote failed symbol=%s", symbol)
        return None


async def profile(symbol: str) -> dict | None:
    try:
        r = await _get_client().get(
            f"{_BASE}/stock/profile2", params={"symbol": symbol, "token": _token()}
        )
        r.raise_for_status()
        data = r.json()
        return data if data.get("ticker") else None
    except Exception:
        logger.warning("finnhub profile failed symbol=%s", symbol)
        return None


async def metrics(symbol: str) -> dict | None:
    try:
        r = await _get_client().get(
            f"{_BASE}/stock/metric",
            params={"symbol": symbol, "metric": "all", "token": _token()},
        )
        r.raise_for_status()
        return r.json().get("metric")
    except Exception:
        logger.warning("finnhub metrics failed symbol=%s", symbol)
        return None


async def candles(symbol: str, resolution: str = "D", from_ts: int = 0, to_ts: int = 0) -> dict | None:
    try:
        r = await _get_client().get(
            f"{_BASE}/stock/candle",
            params={
                "symbol": symbol,
                "resolution": resolution,
                "from": from_ts,
                "to": to_ts,
                "token": _token(),
            },
        )
        if r.status_code == 403:
            logger.info("finnhub candles 403, falling back to yahoo for %s", symbol)
            return await _yahoo_candles(symbol, from_ts, to_ts)
        r.raise_for_status()
        data = r.json()
        if data.get("s") == "no_data":
            return await _yahoo_candles(symbol, from_ts, to_ts)
        return data
    except Exception:
        logger.warning("finnhub candles failed symbol=%s", symbol)
        return None


async def _yahoo_candles(symbol: str, from_ts: int, to_ts: int) -> dict | None:
    """Fallback: Yahoo Finance chart API for historical OHLCV data."""
    try:
        r = await _get_client().get(
            f"https://query1.finance.yahoo.com/v8/finance/chart/{symbol}",
            params={"period1": from_ts, "period2": to_ts, "interval": "1d"},
            headers={"User-Agent": "Mozilla/5.0"},
        )
        r.raise_for_status()
        chart = r.json().get("chart", {}).get("result", [])
        if not chart:
            return None
        result = chart[0]
        timestamps = result.get("timestamp", [])
        ohlcv = result.get("indicators", {}).get("quote", [{}])[0]
        if not timestamps or not ohlcv:
            return None
        return {
            "t": timestamps,
            "o": ohlcv.get("open", []),
            "h": ohlcv.get("high", []),
            "l": ohlcv.get("low", []),
            "c": ohlcv.get("close", []),
            "v": ohlcv.get("volume", []),
            "s": "ok",
        }
    except Exception:
        logger.warning("yahoo candles fallback failed symbol=%s", symbol)
        return None


async def yahoo_quote(symbol: str) -> dict | None:
    try:
        r = await _get_client().get(
            f"https://query1.finance.yahoo.com/v8/finance/chart/{symbol}",
            params={"interval": "1d", "range": "1d"},
            headers={"User-Agent": "Mozilla/5.0"},
        )
        r.raise_for_status()
        chart = r.json().get("chart", {}).get("result", [])
        if not chart:
            return None
        meta = chart[0].get("meta", {})
        price = meta.get("regularMarketPrice")
        prev = meta.get("chartPreviousClose") or meta.get("previousClose")
        if not price:
            return None
        dp = ((price - prev) / prev * 100) if prev and prev > 0 else 0
        return {"c": price, "dp": dp}
    except Exception:
        logger.warning("yahoo quote failed symbol=%s", symbol)
        return None


async def search(query: str) -> list[dict]:
    try:
        r = await _get_client().get(
            f"{_BASE}/search", params={"q": query, "token": _token()}
        )
        r.raise_for_status()
        return r.json().get("result", [])
    except Exception:
        logger.warning("finnhub search failed query=%s", query)
        return []


async def company_news(symbol: str, from_date: str, to_date: str) -> list[dict]:
    try:
        r = await _get_client().get(
            f"{_BASE}/company-news",
            params={"symbol": symbol, "from": from_date, "to": to_date, "token": _token()},
        )
        r.raise_for_status()
        return r.json()[:10]
    except Exception:
        logger.warning("finnhub company_news failed symbol=%s", symbol)
        return []


async def general_news() -> list[dict]:
    try:
        r = await _get_client().get(
            f"{_BASE}/news", params={"category": "general", "token": _token()}
        )
        r.raise_for_status()
        return r.json()[:20]
    except Exception:
        logger.warning("finnhub general_news failed")
        return []


async def peers(symbol: str) -> list[str]:
    try:
        r = await _get_client().get(
            f"{_BASE}/stock/peers", params={"symbol": symbol, "token": _token()}
        )
        r.raise_for_status()
        return r.json()
    except Exception:
        return []
