import logging
from datetime import datetime, timedelta, timezone
from sqlalchemy import select, desc
from sqlalchemy.ext.asyncio import AsyncSession

from models.news import NewsArticle
from services import finnhub_client as fh

logger = logging.getLogger("services.news")


async def _fetch_finnhub_news(symbol: str) -> list[dict]:
    today = datetime.now(tz=timezone.utc).strftime("%Y-%m-%d")
    week_ago = (datetime.now(tz=timezone.utc) - timedelta(days=7)).strftime("%Y-%m-%d")
    raw = await fh.company_news(symbol, week_ago, today)
    return [
        {
            "url": n.get("url", ""),
            "ticker": symbol.upper(),
            "title": n.get("headline", ""),
            "publisher": n.get("source", ""),
            "published_at": datetime.fromtimestamp(n["datetime"], tz=timezone.utc) if n.get("datetime") else None,
            "score": None,
        }
        for n in raw
        if n.get("headline")
    ]


async def recent_news_fallback(limit: int = 20) -> list[dict]:
    general = await fh.general_news()
    items = [
        {
            "url": n.get("url", ""),
            "ticker": n.get("related", "MARKET"),
            "title": n.get("headline", ""),
            "publisher": n.get("source", ""),
            "published_at": datetime.fromtimestamp(n["datetime"], tz=timezone.utc) if n.get("datetime") else None,
            "score": None,
        }
        for n in general
        if n.get("headline")
    ]
    return items[:limit]


async def search_news_fallback(query: str, limit: int = 10) -> list[dict]:
    news = await recent_news_fallback(limit=50)
    if not news:
        return []

    try:
        import numpy as np
        from services.embedding_service import get_embedding, get_embeddings

        q_emb = np.array(await get_embedding(query))
        texts = [f"{n['ticker']}: {n['title']}" for n in news]
        n_embs = np.array(await get_embeddings(texts))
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
        raw = await _fetch_finnhub_news(ticker)
        if not raw:
            continue

        texts = []
        articles = []
        for item in raw:
            url = item.get("url", "")
            if not url:
                continue
            title = item.get("title", "")
            articles.append(item)
            texts.append(f"{ticker}: {title}")

        if texts and db is not None:
            try:
                from services.embedding_service import get_embeddings
                embs = await get_embeddings(texts)
            except Exception:
                embs = [None] * len(texts)
            added = 0
            for art, emb in zip(articles, embs):
                try:
                    stmt = select(NewsArticle).where(NewsArticle.url == art["url"])
                    result = await db.execute(stmt)
                    existing = result.scalar_one_or_none()
                    if existing:
                        continue
                    kwargs = {
                        "url": art["url"],
                        "ticker": art["ticker"],
                        "title": art["title"],
                        "publisher": art["publisher"],
                        "published_at": art["published_at"],
                    }
                    if emb is not None:
                        kwargs["embedding"] = emb
                    db.add(NewsArticle(**kwargs))
                    added += 1
                except Exception:
                    logger.warning(
                        "No se pudo preparar el artículo %s para inserción",
                        art.get("url", "<sin url>"), exc_info=True,
                    )

            # `imported` solo cuenta artículos realmente persistidos: si el
            # commit falla, nada de este ticker llegó a la BD y no se suma.
            try:
                await db.commit()
                imported += added
            except Exception:
                logger.exception("Commit de noticias fallido para %s", ticker)
                try:
                    await db.rollback()
                except Exception:
                    logger.warning("Rollback tras commit fallido también falló", exc_info=True)
    return imported


async def search_news(query: str, db: AsyncSession | None, limit: int = 10) -> list[dict]:
    if db is None:
        return await search_news_fallback(query, limit)
    try:
        from services.embedding_service import get_embedding
        emb = await get_embedding(query)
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
        if not rows:
            return await search_news_fallback(query, limit)
            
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
        # Fallback to pure SQL LIKE search if HuggingFace/AI fails
        query_words = [f"%{w.lower()}%" for w in query.split()]
        if not query_words:
            return []
            
        # Simplistic SQL matching since vector failed
        from sqlalchemy import or_, func
        conditions = [func.lower(NewsArticle.title).like(w) for w in query_words]
        stmt = (
            select(NewsArticle)
            .where(or_(*conditions))
            .order_by(desc(NewsArticle.published_at))
            .limit(limit)
        )
        try:
            res = await db.execute(stmt)
            fallback_rows = res.scalars().all()
            if fallback_rows:
                return [
                    {
                        "url": r.url,
                        "ticker": r.ticker,
                        "title": r.title,
                        "publisher": r.publisher,
                        "published_at": r.published_at,
                        "score": 0.5, # Mid-score for lexical fallback
                    }
                    for r in fallback_rows
                ]
        except Exception:
            pass
            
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
        
        # If the Database is completely empty, grab raw Finnhub news instead of returning []
        if not rows:
            return await recent_news_fallback(limit)
            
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
