import asyncio
import logging

from fastapi import APIRouter, HTTPException, Query

from schemas.quant import DispersionResponse
from services.asset_service import get_price_series
from quant.dispersion_model import compute_dispersion

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/quant", tags=["quant"])

DISCLAIMER = (
    "El cono muestra bandas de dispersión bajo un modelo browniano geométrico "
    "(percentiles 10/50/90 escalados con la raíz del horizonte) calibrado con la "
    "volatilidad histórica del activo; la deriva del centro incorpora, acotada, la "
    "predicción a un día de un modelo XGBoost entrenado sobre los retornos. NO es "
    "una predicción del precio futuro: los mercados financieros son impredecibles. "
    "Este análisis tiene carácter exclusivamente académico y estadístico."
)

TIMEOUT_SECONDS = 10


@router.get("/dispersion/{symbol}", response_model=DispersionResponse)
async def dispersion(symbol: str, horizon: int = Query(default=30, ge=5, le=90)):
    prices = await get_price_series(symbol, days=730)
    if not prices or len(prices) < 60:
        raise HTTPException(status_code=400, detail=f"Datos históricos insuficientes para {symbol}")

    try:
        result = await asyncio.wait_for(
            asyncio.get_event_loop().run_in_executor(
                None, compute_dispersion, prices, horizon
            ),
            timeout=TIMEOUT_SECONDS,
        )
    except asyncio.TimeoutError:
        raise HTTPException(status_code=503, detail="Modelo temporalmente no disponible")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    return DispersionResponse(disclaimer=DISCLAIMER, **result)
