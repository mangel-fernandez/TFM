from fastapi import APIRouter, Query, Depends, HTTPException, Request
from slowapi import Limiter
from sqlalchemy.ext.asyncio import AsyncSession

from core.net import client_ip
from schemas.news import FetchRequest, FetchResponse, NewsArticleOut, SearchResponse, RecentResponse
from services.news_service import fetch_news_for_tickers, search_news, recent_news
from db.session import get_session_fallback

router = APIRouter(prefix="/news", tags=["news"])

# El fetch encadena Finnhub (noticias) + HuggingFace (embeddings) + escrituras
# en BD por cada ticker — el endpoint más caro de los públicos.
limiter = Limiter(key_func=client_ip)


def _format(articles: list[dict]) -> list[NewsArticleOut]:
    return [NewsArticleOut(**a) for a in articles]


@router.post("/fetch")
@limiter.limit("10/minute")
async def fetch_news(request: Request, body: FetchRequest, db: AsyncSession = Depends(get_session_fallback)):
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
