import asyncio
from db.session import get_session_fallback
from services.news_service import fetch_news_for_tickers, recent_news
import logging

logging.basicConfig(level=logging.ERROR)

async def main():
    async for db in get_session_fallback():
        print("Fetching News...")
        imported = await fetch_news_for_tickers(["SPY", "AAPL"], db)
        print("Imported count:", imported)

        print("Recent News from DB...")
        news = await recent_news(db)
        print("DB News count:", len(news))

asyncio.run(main())
