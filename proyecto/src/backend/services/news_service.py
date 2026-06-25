import yfinance as yf
import requests
from datetime import datetime

_session = requests.Session()
_session.headers["User-Agent"] = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
yf.set_session(_session)
from sqlalchemy import select, desc, func as sa_func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import OperationalError
from pgvector.sqlalchemy import Vector

from models.news import NewsArticle
from services.embedding_service import get_embedding, get_embeddings


def _yf_news(ticker: str) -> list[dict]:
    try:
        t = yf.Ticker(ticker)
        raw = (t.news or [])[:10]
        return [{
            "url": item.get("content", {}).get("canonicalUrl", {}).get("url", "")
                    or item.get("content", {}).get("clickThroughUrl", {}).get("url", "")
                    or item.get("link", ""),
            "ticker": ticker.upper(),
            "title": item.get("content", {}).get("title")
                    or item.get("title", ""),
            "publisher": item.get("content", {}).get("provider", {}).get("displayName")
                    or item.get("publisher", ""),
            "published_at": _parse_time(item.get("content", {}).get("pubDate"))
                    or _parse_time(item.get("providerPublishTime")),
            "score": None,
        } for item in raw if item.get("content", {}).get("title") or item.get("title")]
    except Exception:
        return []


async def recent_news_fallback(limit: int = 20) -> list[dict]:
    tickers = ["^GSPC", "AAPL", "MSFT", "GOOGL", "TSLA", "NVDA", "AMZN", "META"]
    all_news = []
    for t in tickers:
        all_news.extend(_yf_news(t))
    all_news.sort(key=lambda x: x["published_at"] or datetime.min, reverse=True)
    return all_news[:limit]


async def search_news_fallback(query: str, limit: int = 10) -> list[dict]:
    news = await recent_news_fallback(limit=50)
    if not news:
        return []

    try:
        from services.embedding_service import get_embedding
        import numpy as np

        q_emb = np.array(get_embedding(query))
        texts = [f"{n['ticker']}: {n['title']}" for n in news]
        n_embs = np.array(get_embeddings(texts))
        sims = n_embs @ q_emb
        top_idx = np.argsort(sims)[-limit:][::-1]
        return [
            {**news[i], "score": round(float(sims[i]), 4)}
            for i in top_idx
        ]
    except Exception:
        query_lower = query.lower()
        scored = []
        for n in news:
            text = f"{n['ticker']} {n['title']}".lower()
            score = text.count(query_lower)
            if score > 0:
                scored.append({**n, "score": score / max(len(text.split()), 1)})
        scored.sort(key=lambda x: x["score"], reverse=True)
        return scored[:limit]


async def fetch_news_for_tickers(tickers: list[str], db: AsyncSession | None) -> int:
    imported = 0
    for ticker in tickers:
        try:
            t = yf.Ticker(ticker)
            raw = (t.news or [])[:10]
        except Exception:
            continue

        texts = []
        articles = []
        for item in raw:
            c = item.get("content", {})
            url = c.get("canonicalUrl", {}).get("url") or c.get("clickThroughUrl", {}).get("url") or item.get("link", "")
            if not url:
                continue
            title = c.get("title") or item.get("title", "")
            articles.append({
                "url": url,
                "ticker": ticker.upper(),
                "title": title,
                "publisher": c.get("provider", {}).get("displayName") or item.get("publisher", ""),
                "published_at": _parse_time(c.get("pubDate")) or _parse_time(item.get("providerPublishTime")),
            })
            texts.append(_embedding_text(title, ticker))

        if texts and db is not None:
            try:
                embs = get_embeddings(texts)
            except Exception:
                embs = [None] * len(texts)
            for art, emb in zip(articles, embs):
                try:
                    stmt = select(NewsArticle).where(NewsArticle.url == art["url"])
                    result = await db.execute(stmt)
                    existing = result.scalar_one_or_none()
                    if existing:
                        continue
                    kwargs = {**art}
                    if emb is not None:
                        kwargs["embedding"] = emb
                    db.add(NewsArticle(**kwargs))
                    imported += 1
                except Exception:
                    imported += 1

            try:
                await db.commit()
            except Exception:
                pass
    return imported


async def search_news(query: str, db: AsyncSession | None, limit: int = 10) -> list[dict]:
    if db is None:
        return await search_news_fallback(query, limit)
    try:
        emb = get_embedding(query)
        stmt = (
            select(
                NewsArticle,
                NewsArticle.embedding.cosine_distance(emb).label("distance"),
            )
            .where(NewsArticle.embedding.isnot(None))
            .order_by("distance")
            .limit(limit)
        )
        result = await db.execute(stmt)
        rows = result.all()
        return [
            {
                "url": r.NewsArticle.url,
                "ticker": r.NewsArticle.ticker,
                "title": r.NewsArticle.title,
                "publisher": r.NewsArticle.publisher,
                "published_at": r.NewsArticle.published_at,
                "score": 1 - float(r.distance),
            }
            for r in rows
        ]
    except Exception:
        return await search_news_fallback(query, limit)


async def recent_news(db: AsyncSession | None, limit: int = 20) -> list[dict]:
    if db is None:
        return await recent_news_fallback(limit)
    try:
        stmt = (
            select(NewsArticle)
            .order_by(desc(NewsArticle.published_at))
            .limit(limit)
        )
        result = await db.execute(stmt)
        rows = result.scalars().all()
        return [
            {
                "url": r.url,
                "ticker": r.ticker,
                "title": r.title,
                "publisher": r.publisher,
                "published_at": r.published_at,
                "score": None,
            }
            for r in rows
        ]
    except Exception:
        return await recent_news_fallback(limit)


def _parse_time(ts) -> datetime | None:
    if ts is None:
        return None
    try:
        return datetime.fromtimestamp(int(ts))
    except (ValueError, OSError):
        return None


def _embedding_text(title: str, ticker: str) -> str:
    return f"{ticker}: {title}"
