from pydantic import BaseModel


class AssetResult(BaseModel):
    ticker: str
    name: str
    type: str
    price: float | None = None
    currency: str | None = None
    change_pct: float | None = None


class SearchResponse(BaseModel):
    query: str
    results: list[AssetResult]


class NewsItem(BaseModel):
    title: str
    publisher: str
    link: str
    published_date: str | None = None


class AssetDetail(BaseModel):
    ticker: str
    name: str
    type: str
    sector: str | None = None
    industry: str | None = None
    market_cap: float | None = None
    pe_ratio: float | None = None
    volume: int | None = None
    week_52_low: float | None = None
    week_52_high: float | None = None
    price: float | None = None
    currency: str | None = None
    change_pct: float | None = None
    news: list[NewsItem] | None = None


class HistoryPoint(BaseModel):
    date: str
    open: float
    high: float
    low: float
    close: float
    volume: int
