from fastapi import APIRouter, Query, HTTPException
from schemas.asset import SearchResponse
from services.asset_service import search_assets, get_asset_detail, get_asset_detail_batch, get_asset_history

router = APIRouter(prefix="/assets", tags=["assets"])


@router.get("/batch")
async def asset_batch(tickers: str = Query(description="Comma-separated tickers")):
    ticker_list = [t.strip() for t in tickers.split(",") if t.strip()]
    if not ticker_list:
        raise HTTPException(status_code=400, detail="No tickers provided")
    results = await get_asset_detail_batch(ticker_list)
    return [
        r for r in results if r is not None
    ]


@router.get("/search")
async def search_assets_endpoint(q: str = Query(min_length=2)):
    try:
        results = await search_assets(q)
    except Exception:
        raise HTTPException(status_code=503, detail="Servicio de datos no disponible. Inténtalo de nuevo.")

    return SearchResponse(query=q, results=results)


@router.get("/{ticker}")
async def asset_detail(ticker: str):
    try:
        detail = await get_asset_detail(ticker)
    except Exception:
        raise HTTPException(status_code=503, detail="Servicio de datos no disponible. Inténtalo de nuevo.")

    if detail is None:
        raise HTTPException(status_code=404, detail="Activo no encontrado")

    return detail


@router.get("/{ticker}/history")
async def asset_history(ticker: str, period: str = "1y"):
    try:
        history = await get_asset_history(ticker, period)
    except Exception:
        raise HTTPException(status_code=503, detail="Servicio de datos no disponible. Inténtalo de nuevo.")

    if not history:
        raise HTTPException(status_code=404, detail="Activo no encontrado")

    return history
