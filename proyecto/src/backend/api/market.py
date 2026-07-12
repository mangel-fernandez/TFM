from fastapi import APIRouter, HTTPException
from services.market_overview import get_market_overview
from services.asset_service import _get_fx_rate

router = APIRouter(prefix="/market", tags=["market"])


@router.get("/overview")
async def market_overview():
    return await get_market_overview()


@router.get("/fx")
async def get_fx_rate(base: str = "USD", target: str = "EUR"):
    rate = await _get_fx_rate(base, target)
    if rate is None:
        raise HTTPException(status_code=502, detail="Failed to fetch FX rate")
    return {"rate": rate}
