from fastapi import APIRouter, HTTPException
import httpx
from services.market_overview import get_market_overview

router = APIRouter(prefix="/market", tags=["market"])


@router.get("/overview")
async def market_overview():
    return await get_market_overview()


@router.get("/fx")
async def get_fx_rate(base: str = "USD", target: str = "EUR"):
    if base.upper() == target.upper():
        return {"rate": 1.0}
    symbol = f"{base.upper()}{target.upper()}=X"
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            r = await client.get(
                f"https://query1.finance.yahoo.com/v8/finance/chart/{symbol}",
                headers={"User-Agent": "Mozilla/5.0"}
            )
            r.raise_for_status()
            data = r.json()
            rate = data.get("chart", {}).get("result", [{}])[0].get("meta", {}).get("regularMarketPrice")
            if not rate:
                raise ValueError("Rate not found in payload")
            return {"rate": float(rate)}
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Failed to fetch FX rate: {e}")
