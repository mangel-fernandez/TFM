from fastapi import APIRouter
from services.market_overview import get_market_overview

router = APIRouter(prefix="/market", tags=["market"])


@router.get("/overview")
async def market_overview():
    return await get_market_overview()
