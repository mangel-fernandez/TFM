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
    import yfinance as yf
    errors = {}
    try:
        t = get_ticker("AAPL")
        info = t.info
        errors["info"] = {"symbol": info.get("symbol"), "name": info.get("longName")}
    except Exception as e:
        errors["info"] = {"error": str(e), "traceback": traceback.format_exc()}
    try:
        t = get_ticker("AAPL")
        df = t.history(period="5d")
        errors["history"] = {"rows": len(df), "columns": list(df.columns) if not df.empty else "empty"}
    except Exception as e:
        errors["history"] = {"error": str(e), "traceback": traceback.format_exc()}
    try:
        errors["curl_cffi"] = str(__import__("importlib").import_module("curl_cffi"))
    except Exception as e:
        errors["curl_cffi"] = f"not available: {e}"
    return errors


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
