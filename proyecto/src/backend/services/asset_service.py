import asyncio
import time
from datetime import datetime, timedelta, timezone

import httpx

from schemas.asset import AssetResult, AssetDetail, HistoryPoint, NewsItem
from services import finnhub_client as fh
from services.market_cache import (
    mem_get, mem_set, slow_get, slow_set, last_good_get,
    series_get, series_set, series_key,
    quote_key, profile_key, metrics_key, search_key, news_key, fx_key,
)


INDUSTRY_TO_TYPE = {
    "etf": "etf",
    "crypto": "crypto",
}

# Nombres legibles para las criptos más buscadas; no es un allowlist — cualquier
# ticker con forma "XXX-USD" se trata como cripto (ver _is_crypto) y cae aquí
# con su propio símbolo como nombre si no está en el diccionario.
CRYPTO_LABELS = {
    "BTC-USD": "Bitcoin",
    "ETH-USD": "Ethereum",
    "SOL-USD": "Solana",
    "XRP-USD": "XRP",
    "ADA-USD": "Cardano",
    "DOGE-USD": "Dogecoin",
    "BNB-USD": "BNB",
    "LTC-USD": "Litecoin",
}


def _is_crypto(symbol: str) -> bool:
    # Convención de ticker cripto de Yahoo Finance: "<SÍMBOLO>-USD". Ningún
    # ticker bursátil real usa este sufijo, así que basta con el patrón.
    upper = symbol.upper()
    return upper.endswith("-USD") and 4 <= len(upper) <= 12


def _asset_type(profile_data: dict | None, symbol: str) -> str:
    if profile_data:
        ft = (profile_data.get("finnhubIndustry") or "").lower()
        for key, val in INDUSTRY_TO_TYPE.items():
            if key in ft:
                return val
    return "stock"


def _is_resolvable_ticker(symbol: str) -> bool:
    if not symbol or len(symbol) > 10:
        return False
    # F-020: Bloqueamos PUNTOS porque Finnhub los usa para sufijos
    # de exchange local (.TO, .V) que yfinance falla resolver (404).
    if any(c in symbol for c in (" ", ":", ".")):
        return False
    return True


async def search_assets(query: str) -> list[AssetResult]:
    ck = search_key(query)
    cached = mem_get(ck)
    if cached is not None:
        return cached

    raw = await fh.search(query)
    results = []
    seen = set()

    # Inyección nativa de Criptomonedas principales si la query coincide
    # (Finnhub usa un formato cripto con ':' que nosotros bloqueamos y a YFinance no le gusta)
    q_lower = query.lower()
    for symbol, label in CRYPTO_LABELS.items():
        if q_lower in symbol.lower() or q_lower in label.lower():
            seen.add(symbol)
            results.append(AssetResult(
                ticker=symbol,
                name=label,
                type="crypto",
                price=None,
                currency=None,
                change_pct=None,
            ))

    for item in raw[:20]:
        symbol = item.get("symbol", "")
        if not symbol or symbol in seen:
            continue
        if not _is_resolvable_ticker(symbol):
            continue
        seen.add(symbol)
        results.append(AssetResult(
            ticker=symbol,
            name=item.get("description", symbol),
            type="stock",
            price=None,
            currency=None,
            change_pct=None,
        ))

    if results:
        quotes = await asyncio.gather(*[_get_quote(r.ticker) for r in results[:10]])
        enriched = []
        for r, q in zip(results[:10], quotes):
            if q and q.get("c"):
                r.price = q.get("c")
                r.change_pct = q.get("dp", 0) / 100 if q.get("dp") else None
                enriched.append(r)
        results = enriched[:8]

    mem_set(ck, results)
    return results


async def _get_quote(symbol: str) -> dict | None:
    ck = quote_key(symbol)
    cached = mem_get(ck)
    if cached is not None:
        return cached
    # Finnhub no cotiza tickers cripto estilo Yahoo (BTC-USD)
    q = await fh.yahoo_quote(symbol) if _is_crypto(symbol) else await fh.quote(symbol)
    if not q and not _is_crypto(symbol):
        # Fallback a Yahoo Finance si Finnhub falla (ej: límites de cuota agotados F-033/Render)
        q = await fh.yahoo_quote(symbol)
    if q:
        mem_set(ck, q)
    return q


async def _get_profile(symbol: str) -> dict | None:
    ck = profile_key(symbol)
    cached = slow_get(ck)
    if cached is not None:
        return cached
    p = await fh.profile(symbol)
    if p:
        slow_set(ck, p)
        return p
    # Proveedor caído: mejor un perfil viejo que KPIs vacíos
    return last_good_get(ck)


async def _get_fx_rate(base: str, target: str) -> float | None:
    """Tipo de cambio con caché de 1h (services/market_cache._slow_cache) — las
    divisas no fluctúan tan rápido como una cotización y sin caché cada carga
    de cartera con activos no-USD dispararía una llamada a Yahoo Finance."""
    if base.upper() == target.upper():
        return 1.0
    ck = fx_key(base, target)
    cached = slow_get(ck)
    if cached is not None:
        return cached
    symbol = f"{base.upper()}{target.upper()}=X"
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            r = await client.get(
                f"https://query1.finance.yahoo.com/v8/finance/chart/{symbol}",
                headers={"User-Agent": "Mozilla/5.0"},
            )
            r.raise_for_status()
            data = r.json()
            rate = data.get("chart", {}).get("result", [{}])[0].get("meta", {}).get("regularMarketPrice")
            if rate:
                rate = float(rate)
                slow_set(ck, rate)
                return rate
    except Exception:
        pass
    # Proveedor caído: mejor un tipo de cambio viejo que romper el cálculo de ganancia
    return last_good_get(ck)


async def _get_metrics(symbol: str) -> dict | None:
    ck = metrics_key(symbol)
    cached = slow_get(ck)
    if cached is not None:
        return cached
    m = await fh.metrics(symbol)
    if m:
        slow_set(ck, m)
        return m
    return last_good_get(ck)


async def get_asset_detail(ticker_symbol: str) -> AssetDetail | None:
    symbol = ticker_symbol.upper()

    if _is_crypto(symbol):
        return await _get_crypto_detail(symbol)

    quote_data, profile_data, metrics_data = await asyncio.gather(
        _get_quote(symbol),
        _get_profile(symbol),
        _get_metrics(symbol),
    )

    if not quote_data and not profile_data:
        return None

    name = symbol
    sector = None
    industry = None
    market_cap = None
    currency = "USD"

    if profile_data:
        name = profile_data.get("name", symbol)
        sector = profile_data.get("finnhubIndustry")
        industry = profile_data.get("finnhubIndustry")
        market_cap = profile_data.get("marketCapitalization")
        if market_cap:
            market_cap = market_cap * 1_000_000
        currency = profile_data.get("currency", "USD")
    elif quote_data:
        # Degradación: el quote de Yahoo trae nombre y moneda en su meta
        name = quote_data.get("name") or symbol
        currency = quote_data.get("currency") or "USD"

    price = None
    change_pct = None
    if quote_data:
        price = quote_data.get("c")
        dp = quote_data.get("dp")
        change_pct = dp / 100 if dp else None

    pe_ratio = None
    week_52_high = None
    week_52_low = None
    if metrics_data:
        pe_ratio = metrics_data.get("peNormalizedAnnual")
        week_52_high = metrics_data.get("52WeekHigh")
        week_52_low = metrics_data.get("52WeekLow")
    elif quote_data:
        week_52_high = quote_data.get("wk52h")
        week_52_low = quote_data.get("wk52l")

    volume = None
    if quote_data:
        volume = int(quote_data.get("v", 0)) if quote_data.get("v") else None

    news_list = await _get_ticker_news(symbol)

    return AssetDetail(
        ticker=symbol,
        name=name,
        type=_asset_type(profile_data, symbol),
        sector=sector,
        industry=industry,
        market_cap=market_cap,
        pe_ratio=pe_ratio,
        volume=volume,
        week_52_low=week_52_low,
        week_52_high=week_52_high,
        price=price,
        currency=currency,
        change_pct=change_pct,
        news=news_list,
    )


async def _get_crypto_detail(symbol: str) -> AssetDetail | None:
    quote_data = await fh.yahoo_quote(symbol)
    if not quote_data:
        return None

    price = quote_data.get("c")
    dp = quote_data.get("dp", 0)
    change_pct = dp / 100 if dp else None

    return AssetDetail(
        ticker=symbol,
        name=CRYPTO_LABELS.get(symbol, symbol),
        type="crypto",
        sector="Cryptocurrency",
        industry="Cryptocurrency",
        market_cap=None,
        pe_ratio=None,
        volume=None,
        week_52_low=None,
        week_52_high=None,
        price=price,
        currency="USD",
        change_pct=change_pct,
        news=None,
    )


async def _get_ticker_news(symbol: str) -> list[NewsItem] | None:
    ck = news_key(symbol)
    cached = mem_get(ck)
    if cached is not None:
        return cached

    today = datetime.now(tz=timezone.utc).strftime("%Y-%m-%d")
    week_ago = (datetime.now(tz=timezone.utc) - timedelta(days=7)).strftime("%Y-%m-%d")
    raw = await fh.company_news(symbol, week_ago, today)
    if not raw:
        return None

    items = [
        NewsItem(
            title=n.get("headline", ""),
            publisher=n.get("source", ""),
            link=n.get("url", ""),
            published_date=datetime.fromtimestamp(n["datetime"], tz=timezone.utc).isoformat() if n.get("datetime") else None,
        )
        for n in raw[:5]
    ]
    mem_set(ck, items)
    return items


async def get_asset_detail_batch(tickers: list[str]) -> list[AssetDetail | None]:
    tasks = [get_asset_detail(t) for t in tickers]
    return list(await asyncio.gather(*tasks))


async def get_asset_history(ticker_symbol: str, period: str = "1y") -> list[HistoryPoint]:
    symbol = ticker_symbol.upper()

    period_days = {"1mo": 30, "3mo": 90, "6mo": 180, "1y": 365, "2y": 730, "5y": 1825}
    days = period_days.get(period, 365)

    now = int(time.time())
    from_ts = now - (days * 86400)

    # Clave estable por (símbolo, periodo) — la anterior incluía time.time()
    # y rotaba cada segundo, dejando la caché sin hits reales.
    ck = series_key(symbol, f"hist:{period}")
    cached = series_get(ck)
    if cached is not None:
        return cached

    data = await fh.candles(symbol, "D", from_ts, now)
    if not data or data.get("s") == "no_data":
        return []

    points = []
    timestamps = data.get("t", [])
    opens = data.get("o", [])
    highs = data.get("h", [])
    lows = data.get("l", [])
    closes = data.get("c", [])
    volumes = data.get("v", [])

    for i in range(len(timestamps)):
        dt = datetime.fromtimestamp(timestamps[i], tz=timezone.utc)
        points.append(HistoryPoint(
            date=dt.isoformat(),
            open=opens[i],
            high=highs[i],
            low=lows[i],
            close=closes[i],
            volume=volumes[i] if i < len(volumes) else 0,
        ))

    series_set(ck, points)
    return points


async def get_price_series(symbol: str, days: int = 365) -> dict[str, float]:
    # Es la función de datos que alimenta portfolio/risk/stress/quant; sin
    # caché, cada análisis re-pedía 365 días de velas por ticker. Solo se
    # cachean resultados con datos: un {} por fallo del proveedor no debe
    # suprimir el reintento/fallback de la siguiente llamada.
    ck = series_key(symbol, f"{days}d")
    cached = series_get(ck)
    if cached is not None:
        return cached

    now = int(time.time())
    from_ts = now - (days * 86400)
    data = await fh.candles(symbol.upper(), "D", from_ts, now)
    if not data or data.get("s") == "no_data":
        return {}
    result = {}
    for ts, close in zip(data.get("t", []), data.get("c", [])):
        dt = datetime.fromtimestamp(ts, tz=timezone.utc).strftime("%Y-%m-%d")
        result[dt] = close
    if result:
        series_set(ck, result)
    return result
