import asyncio

import yfinance as yf
import requests

_session = requests.Session()
_session.headers["User-Agent"] = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
yf.set_session(_session)
from schemas.asset import AssetResult, AssetDetail, HistoryPoint, NewsItem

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
        price=info.get("regularMarketPrice"),
        currency=info.get("currency"),
        change_pct=info.get("regularMarketChangePercent"),
    )


async def search_by_ticker(query: str) -> list[AssetResult]:
    ticker = yf.Ticker(query)
    info = ticker.info
    if not info or not info.get("symbol"):
        return []
    result = _info_to_result(info)
    return [result] if result else []


async def search_by_name(query: str) -> list[AssetResult]:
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
    ticker = yf.Ticker(ticker_symbol)
    info = ticker.info
    if not info or not info.get("symbol"):
        return None, None
    return ticker, info


async def get_asset_detail_batch(tickers: list[str]) -> list[AssetDetail | None]:
    tasks = [get_asset_detail(t) for t in tickers]
    return list(await asyncio.gather(*tasks))


async def get_asset_detail(ticker_symbol: str) -> AssetDetail | None:
    ticker, info = _validate_ticker(ticker_symbol)
    if not info:
        return None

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
        market_cap=info.get("marketCap"),
        pe_ratio=info.get("trailingPE"),
        volume=info.get("volume"),
        week_52_low=info.get("fiftyTwoWeekLow"),
        week_52_high=info.get("fiftyTwoWeekHigh"),
        price=info.get("regularMarketPrice"),
        currency=info.get("currency"),
        change_pct=info.get("regularMarketChangePercent"),
        news=news_list,
    )


async def get_asset_history(ticker_symbol: str, period: str = "1y") -> list[HistoryPoint]:
    ticker, info = _validate_ticker(ticker_symbol)
    if not info:
        return []

    df = ticker.history(period=period)
    if df.empty:
        return []

    points = []
    for idx, row in df.iterrows():
        date_str = idx.isoformat() if hasattr(idx, "isoformat") else str(idx)
        points.append(HistoryPoint(
            date=date_str,
            open=float(row["Open"]),
            high=float(row["High"]),
            low=float(row["Low"]),
            close=float(row["Close"]),
            volume=int(row["Volume"]),
        ))
    return points
