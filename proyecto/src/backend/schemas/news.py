from datetime import datetime
from pydantic import BaseModel


class FetchRequest(BaseModel):
    tickers: list[str]


class FetchResponse(BaseModel):
    fetched: int


class NewsArticleOut(BaseModel):
    url: str
    ticker: str
    title: str
    publisher: str | None
    published_at: datetime | None
    score: float | None = None


class SearchResponse(BaseModel):
    query: str
    results: list[NewsArticleOut]


class RecentResponse(BaseModel):
    results: list[NewsArticleOut]
