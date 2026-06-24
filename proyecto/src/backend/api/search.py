from fastapi import APIRouter, Query, HTTPException
from schemas.asset import SearchResponse
from services.asset_service import search_assets as search_service

router = APIRouter(prefix="/assets", tags=["assets"])


@router.get("/search")
async def search_assets(q: str = Query(min_length=2)):
    try:
        results = await search_service(q)
    except Exception:
        raise HTTPException(status_code=503, detail="Servicio de datos no disponible. Inténtalo de nuevo.")

    return SearchResponse(query=q, results=results)
