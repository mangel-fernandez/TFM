from fastapi import APIRouter, Query, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from schemas.news import FetchRequest, FetchResponse, NewsArticleOut, SearchResponse, RecentResponse
from services.news_service import fetch_news_for_tickers, search_news, recent_news
from db.session import get_session, get_session_fallback

router = APIRouter(prefix="/news", tags=["news"])


def _format(articles: list[dict]) -> list[NewsArticleOut]:
    return [NewsArticleOut(**a) for a in articles]


@router.post("/fetch")
async def fetch_news(body: FetchRequest, db: AsyncSession = Depends(get_session_fallback)):
    try:
        fetched = await fetch_news_for_tickers(body.tickers, db)
    except Exception as e:
        raise HTTPException(status_code=503, detail=str(e))
    return FetchResponse(fetched=fetched)


@router.get("/search")
async def search_news_endpoint(q: str = Query(min_length=2), db: AsyncSession = Depends(get_session_fallback)):
    try:
        results = await search_news(q, db)
    except Exception as e:
        raise HTTPException(status_code=503, detail=str(e))
    return SearchResponse(query=q, results=_format(results))


@router.get("/recent")
async def recent_news_endpoint(limit: int = Query(default=20, le=100), db: AsyncSession = Depends(get_session_fallback)):
    try:
        results = await recent_news(db, limit=limit)
    except Exception as e:
        raise HTTPException(status_code=503, detail=str(e))
    return RecentResponse(results=_format(results))
