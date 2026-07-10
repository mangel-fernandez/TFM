import httpx
import logging
import time
from core.config import get_settings

logger = logging.getLogger(__name__)
logging.getLogger("httpx").setLevel(logging.WARNING)

_client: httpx.AsyncClient | None = None
_BASE = "https://finnhub.io/api/v1"

# Circuit breaker: tras un 429 de Finnhub dejamos de llamarle durante este
# tiempo y los callers caen directamente a Yahoo, en vez de quemar cuota y
# latencia en peticiones condenadas a fallar.
RATE_LIMIT_COOLDOWN = 60.0
_rate_limit_until: float = 0.0


async def _fh_get(path: str, params: dict) -> httpx.Response | None:
    """GET a Finnhub. Devuelve None si el cooldown por 429 está activo o si
    la respuesta es un 429 (activando el cooldown). El caller decide el
    fallback; los demás códigos de estado se devuelven sin evaluar."""
    global _rate_limit_until
    if time.time() < _rate_limit_until:
        return None
    r = await _get_client().get(
        f"{_BASE}{path}", params={**params, "token": _token()}
    )
    if r.status_code == 429:
        _rate_limit_until = time.time() + RATE_LIMIT_COOLDOWN
        logger.warning(
            "finnhub 429 en %s — cooldown de %.0fs, usando fallbacks",
            path, RATE_LIMIT_COOLDOWN,
        )
        return None
    return r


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
        r = await _fh_get("/quote", {"symbol": symbol})
        if r is None:
            return None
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
        r = await _fh_get("/stock/profile2", {"symbol": symbol})
        if r is None:
            return None
        r.raise_for_status()
        data = r.json()
        return data if data.get("ticker") else None
    except Exception:
        logger.warning("finnhub profile failed symbol=%s", symbol)
        return None


async def metrics(symbol: str) -> dict | None:
    try:
        r = await _fh_get("/stock/metric", {"symbol": symbol, "metric": "all"})
        if r is None:
            return None
        r.raise_for_status()
        return r.json().get("metric")
    except Exception:
        logger.warning("finnhub metrics failed symbol=%s", symbol)
        return None


async def candles(symbol: str, resolution: str = "D", from_ts: int = 0, to_ts: int = 0) -> dict | None:
    try:
        r = await _fh_get("/stock/candle", {
            "symbol": symbol,
            "resolution": resolution,
            "from": from_ts,
            "to": to_ts,
        })
        if r is None:
            return await _yahoo_candles(symbol, from_ts, to_ts)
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
        # Yahoo mete null en los huecos sin cotización; los consumidores hacen
        # float()/pydantic sobre los valores, así que descartamos esas filas.
        n = len(timestamps)
        pad = [None] * n
        rows = zip(
            timestamps,
            ohlcv.get("open") or pad,
            ohlcv.get("high") or pad,
            ohlcv.get("low") or pad,
            ohlcv.get("close") or pad,
            ohlcv.get("volume") or pad,
        )
        out: dict = {"t": [], "o": [], "h": [], "l": [], "c": [], "v": [], "s": "ok"}
        for ts, o, h, low, c, v in rows:
            if None in (o, h, low, c):
                continue
            out["t"].append(ts)
            out["o"].append(o)
            out["h"].append(h)
            out["l"].append(low)
            out["c"].append(c)
            out["v"].append(v if v is not None else 0)
        return out if out["t"] else None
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
        # Campos extra del meta de Yahoo: permiten degradar KPIs (nombre,
        # 52 semanas, volumen) cuando profile/metrics de Finnhub no responden.
        return {
            "c": price,
            "dp": dp,
            "v": meta.get("regularMarketVolume"),
            "name": meta.get("longName") or meta.get("shortName"),
            "currency": meta.get("currency"),
            "wk52h": meta.get("fiftyTwoWeekHigh"),
            "wk52l": meta.get("fiftyTwoWeekLow"),
        }
    except Exception:
        logger.warning("yahoo quote failed symbol=%s", symbol)
        return None


async def search(query: str) -> list[dict]:
    try:
        r = await _fh_get("/search", {"q": query})
        if r is None:
            return []
        r.raise_for_status()
        return r.json().get("result", [])
    except Exception:
        logger.warning("finnhub search failed query=%s", query)
        return []


async def company_news(symbol: str, from_date: str, to_date: str) -> list[dict]:
    try:
        r = await _fh_get("/company-news", {"symbol": symbol, "from": from_date, "to": to_date})
        if r is None:
            return []
        r.raise_for_status()
        return r.json()[:10]
    except Exception:
        logger.warning("finnhub company_news failed symbol=%s", symbol)
        return []


async def general_news() -> list[dict]:
    try:
        r = await _fh_get("/news", {"category": "general"})
        if r is None:
            return []
        r.raise_for_status()
        return r.json()[:20]
    except Exception:
        logger.warning("finnhub general_news failed")
        return []


async def peers(symbol: str) -> list[str]:
    try:
        r = await _fh_get("/stock/peers", {"symbol": symbol})
        if r is None:
            return []
        r.raise_for_status()
        return r.json()
    except Exception:
        return []
