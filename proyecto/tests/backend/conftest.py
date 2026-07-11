import pytest
from httpx import AsyncClient, ASGITransport

from main import app


@pytest.fixture(autouse=True)
def _clear_market_caches():
    """Aísla los tests de las cachés de mercado en memoria: la caché lenta
    (1h) y el last-good (sin TTL) sobreviven de un test a otro y el cooldown
    de Finnhub (429) haría que un test contaminase a los siguientes."""
    from services import finnhub_client as fh
    from services import macro_service, market_cache, market_overview

    market_cache._mem_cache.clear()
    market_cache._slow_cache.clear()
    market_cache._last_good.clear()
    market_cache._series_cache.clear()
    market_overview._overview_cache.clear()
    macro_service._rf_cache.clear()
    fh._rate_limit_until = 0.0
    yield


@pytest.fixture
async def client():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


@pytest.fixture
async def async_client():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
