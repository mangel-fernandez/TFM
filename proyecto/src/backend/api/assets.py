from fastapi import APIRouter, Query, HTTPException, Request
from slowapi import Limiter

from core.net import client_ip
from schemas.asset import SearchResponse
from services.asset_service import search_assets, get_asset_detail, get_asset_detail_batch, get_asset_history

router = APIRouter(prefix="/assets", tags=["assets"])

# Rate limit por IP: estos endpoints consumen cuota de Finnhub (60 req/min
# globales en el free tier) — sin límite propio, un scraper o un bucle
# accidental del frontend la agota para todos los usuarios.
limiter = Limiter(key_func=client_ip)


@router.get("/batch")
@limiter.limit("30/minute")
async def asset_batch(request: Request, tickers: str = Query(description="Comma-separated tickers")):
    ticker_list = [t.strip() for t in tickers.split(",") if t.strip()]
    if not ticker_list:
        raise HTTPException(status_code=400, detail="No tickers provided")
    results = await get_asset_detail_batch(ticker_list)
    return [
        r for r in results if r is not None
    ]


@router.get("/search")
@limiter.limit("60/minute")
async def search_assets_endpoint(request: Request, q: str = Query(min_length=2)):
    try:
        results = await search_assets(q)
    except Exception:
        raise HTTPException(status_code=503, detail="Servicio de datos no disponible. Inténtalo de nuevo.")

    return SearchResponse(query=q, results=results)


@router.get("/{ticker}")
@limiter.limit("60/minute")
async def asset_detail(request: Request, ticker: str):
    try:
        detail = await get_asset_detail(ticker)
    except Exception:
        raise HTTPException(status_code=503, detail="Servicio de datos no disponible. Inténtalo de nuevo.")

    if detail is None:
        raise HTTPException(status_code=404, detail="Activo no encontrado")

    return detail


@router.get("/{ticker}/history")
@limiter.limit("30/minute")
async def asset_history(request: Request, ticker: str, period: str = "1y"):
    try:
        history = await get_asset_history(ticker, period)
    except Exception:
        raise HTTPException(status_code=503, detail="Servicio de datos no disponible. Inténtalo de nuevo.")

    if not history:
        raise HTTPException(status_code=404, detail="Activo no encontrado")

    return history
