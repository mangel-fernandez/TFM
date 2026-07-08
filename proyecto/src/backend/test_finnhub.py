import asyncio
from core.config import get_settings
import httpx

async def main():
    settings = get_settings()
    print("KEY:", settings.finnhub_api_key[:10])
    async with httpx.AsyncClient() as client:
        r = await client.get("https://finnhub.io/api/v1/news?category=general&token=" + settings.finnhub_api_key)
        print("Status:", r.status_code)
        print("Text:", r.text[:200])

asyncio.run(main())
