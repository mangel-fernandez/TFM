import logging
import traceback

from fastapi import APIRouter, HTTPException
from schemas.portfolio import PortfolioRequest
from services.portfolio_service import analyze_portfolio
from services.yfinance_setup import get_ticker, get_session

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/portfolio", tags=["portfolio"])


@router.get("/yfinance-test")
async def yfinance_test():
    t = get_ticker("AAPL")
    result = {"curl_cffi": True, "info": None, "history": None}
    try:
        import curl_cffi  # noqa: F401
    except ImportError:
        result["curl_cffi"] = False
    try:
        df = t.history(period="5d")
        result["history"] = {"rows": len(df)}
    except Exception as e:
        result["history"] = {"error": str(e)}
    try:
        finfo = t.fast_info
        result["fast_info"] = {"name": finfo.get("shortName") or finfo.get("longName")}
    except Exception as e:
        result["fast_info"] = {"error": str(e)}
    return result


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
