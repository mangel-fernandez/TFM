"""Datos macro (F-043 R-003): risk-free rate real desde FRED.

Serie DGS3MO (T-bill 3M, diaria). Una llamada al día como máximo (caché TTL
24h); sin FRED_API_KEY, con FRED caído o sin observaciones numéricas se
degrada al fallback histórico del 5% — el análisis de cartera nunca falla ni
se bloquea por este proveedor.
"""
import logging

import httpx
from cachetools import TTLCache

from core.config import get_settings

logger = logging.getLogger(__name__)

FRED_URL = "https://api.stlouisfed.org/fred/series/observations"
FALLBACK_RATE = 0.05
REQUEST_TIMEOUT_SECONDS = 10.0

_rf_cache: TTLCache = TTLCache(maxsize=1, ttl=86400)


async def _fetch_dgs3mo() -> float | None:
    """Última observación numérica de DGS3MO, en decimal (5.25% → 0.0525).
    FRED marca los días sin dato con value "." — se piden las 7 últimas en
    orden descendente y se toma la primera numérica."""
    async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT_SECONDS) as client:
        res = await client.get(FRED_URL, params={
            "series_id": "DGS3MO",
            "api_key": get_settings().fred_api_key,
            "file_type": "json",
            "sort_order": "desc",
            "limit": 7,
        })
        res.raise_for_status()
        for obs in res.json().get("observations", []):
            value = obs.get("value", ".")
            if value != ".":
                return float(value) / 100
    return None


async def get_risk_free_rate() -> float:
    cached = _rf_cache.get("rf")
    if cached is not None:
        return cached

    if not get_settings().fred_api_key:
        return FALLBACK_RATE

    try:
        rate = await _fetch_dgs3mo()
    except Exception as e:
        # Sin exc_info ni str(e): las excepciones de httpx incluyen la URL
        # completa y FRED lleva la api_key como query param — un traceback
        # aquí filtraría el secreto a los logs (política corporativa §2.1).
        logger.warning(
            "FRED no disponible (%s); risk-free rate de fallback", type(e).__name__
        )
        return FALLBACK_RATE

    if rate is None:
        return FALLBACK_RATE

    _rf_cache["rf"] = rate
    return rate
