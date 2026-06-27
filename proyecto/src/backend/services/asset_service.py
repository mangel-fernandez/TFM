import asyncio
import math

from schemas.asset import AssetResult, AssetDetail, HistoryPoint, NewsItem
from .yfinance_setup import get_ticker

def _clean(val: float | None) -> float | None:
    if val is None:
        return None
    if isinstance(val, float) and math.isnan(val):
        return None
    return val


ASSET_TYPE_MAP = {
    "EQUITY": "stock",
    "ETF": "etf",
    "MUTUALFUND": "fund",
    "CRYPTOCURRENCY": "crypto",
}


def _map_quote_type(quote_type: str | None) -> str:
    return ASSET_TYPE_MAP.get(quote_type, "other")


def _info_to_result(info: dict) -> AssetResult | None:
    symbol = info.get("symbol")
    if not symbol:
        return None
    name = info.get("longName") or info.get("shortName") or symbol
    return AssetResult(
        ticker=symbol,
        name=name,
        type=_map_quote_type(info.get("quoteType")),
        price=_clean(info.get("regularMarketPrice")),
        currency=info.get("currency"),
        change_pct=_clean(info.get("regularMarketChangePercent")),
    )


async def search_by_ticker(query: str) -> list[AssetResult]:
    ticker = get_ticker(query)
    try:
        info = ticker.info
        if info and info.get("symbol"):
            result = _info_to_result(info)
            return [result] if result else []
    except Exception:
        pass
    try:
        df = ticker.history(period="1mo")
        if not df.empty:
            return [AssetResult(ticker=query.upper(), name=query.upper(), type="stock", price=None, currency=None, change_pct=None)]
    except Exception:
        pass
    return []


async def search_by_name(query: str) -> list[AssetResult]:
    import yfinance as yf
    search = yf.Search(query, max_results=10)
    if not search.quotes:
        return []
    results = []
    for quote in search.quotes:
        result = _info_to_result(quote)
        if result:
            results.append(result)
    return results


async def search_assets(query: str) -> list[AssetResult]:
    seen: set[str] = set()
    results: list[AssetResult] = []

    ticker_results = await search_by_ticker(query)
    for r in ticker_results:
        if r.ticker.upper() not in seen:
            seen.add(r.ticker.upper())
            results.append(r)

    name_results = await search_by_name(query)
    for r in name_results:
        if r.ticker.upper() not in seen:
            seen.add(r.ticker.upper())
            results.append(r)

    return results


def _validate_ticker(ticker_symbol: str):
    ticker = get_ticker(ticker_symbol)
    try:
        info = ticker.info
        if info and info.get("symbol"):
            return ticker, info
    except Exception:
        pass
    try:
        df = ticker.history(period="1mo")
        if not df.empty:
            return ticker, {"symbol": ticker_symbol}
    except Exception:
        pass
    return None, None


async def get_asset_detail_batch(tickers: list[str]) -> list[AssetDetail | None]:
    tasks = [get_asset_detail(t) for t in tickers]
    return list(await asyncio.gather(*tasks))


async def get_asset_detail(ticker_symbol: str) -> AssetDetail | None:
    ticker, info = _validate_ticker(ticker_symbol)
    if not info:
        return None

    price_data = None
    try:
        df = ticker.history(period="1mo")
        if not df.empty:
            close_val = float(df["Close"].iloc[-1])
            price_data = {
                "price": close_val if not math.isnan(close_val) else None,
                "currency": "USD",
            }
    except Exception:
        pass

    news_list: list[NewsItem] | None = None
    try:
        raw_news = ticker.news or []
        news_list = [
            NewsItem(
                title=item.get("content", {}).get("title")
                    or item.get("title", ""),
                publisher=item.get("content", {}).get("provider", {}).get("displayName")
                    or item.get("publisher", ""),
                link=item.get("content", {}).get("canonicalUrl", {}).get("url")
                    or item.get("content", {}).get("clickThroughUrl", {}).get("url")
                    or item.get("link", ""),
                published_date=item.get("content", {}).get("pubDate")
                    or item.get("providerPublishTime"),
            )
            for item in raw_news[:5]
        ]
    except Exception:
        news_list = None

    return AssetDetail(
        ticker=info.get("symbol", ticker_symbol),
        name=info.get("longName") or info.get("shortName") or ticker_symbol,
        type=_map_quote_type(info.get("quoteType")),
        sector=info.get("sector"),
        industry=info.get("industry"),
        market_cap=_clean(info.get("marketCap")),
        pe_ratio=_clean(info.get("trailingPE")),
        volume=info.get("volume"),
        week_52_low=_clean(info.get("fiftyTwoWeekLow")),
        week_52_high=_clean(info.get("fiftyTwoWeekHigh")),
        price=_clean(price_data["price"]) if price_data else _clean(info.get("regularMarketPrice")),
        currency=price_data["currency"] if price_data else (info.get("currency") or "USD"),
        change_pct=_clean(info.get("regularMarketChangePercent")),
        news=news_list,
    )


async def get_asset_history(ticker_symbol: str, period: str = "1y") -> list[HistoryPoint]:
    ticker = get_ticker(ticker_symbol)
    try:
        df = ticker.history(period=period)
    except Exception:
        return []
    if df.empty:
        return []

    points = []
    for idx, row in df.iterrows():
        o = float(row["Open"])
        h = float(row["High"])
        l = float(row["Low"])
        c = float(row["Close"])
        v = int(row["Volume"])
        if any(math.isnan(x) for x in (o, h, l, c)):
            continue
        date_str = idx.isoformat() if hasattr(idx, "isoformat") else str(idx)
        points.append(HistoryPoint(
            date=date_str,
            open=o,
            high=h,
            low=l,
            close=c,
            volume=v,
        ))
    return points
