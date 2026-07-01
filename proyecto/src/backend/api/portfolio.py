import logging

from fastapi import APIRouter, HTTPException
from schemas.portfolio import PortfolioRequest
from services.portfolio_service import analyze_portfolio

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/portfolio", tags=["portfolio"])


@router.post("/analyze")
async def portfolio_analyze(req: PortfolioRequest):
    if not req.holdings:
        raise HTTPException(status_code=422, detail="La cartera debe contener al menos un activo")

    try:
        result = await analyze_portfolio([
            {"ticker": h.ticker, "weight": h.weight}
            for h in req.holdings
        ])
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.exception("Portfolio analyze failed: %s", str(e))
        raise HTTPException(status_code=503, detail="Servicio de datos no disponible. Inténtalo de nuevo.")

    return result
