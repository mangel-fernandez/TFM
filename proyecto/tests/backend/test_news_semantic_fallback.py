"""Tests de la búsqueda de noticias semántica y su degradación (2026-07-11).

El endpoint legacy de HF Inference fue desmantelado (la URL antigua ya no
resuelve); embedding_service apunta ahora al router `hf-inference` y, sin
HUGGINGFACE_API_KEY, corta en local sin salir a la red. news_service captura
cualquier fallo de embeddings y degrada a búsqueda por keywords.
"""
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from services import embedding_service
from services.news_service import search_news_fallback


@pytest.mark.asyncio
async def test_get_embedding_without_key_raises_before_network():
    """Sin HUGGINGFACE_API_KEY el servicio corta con RuntimeError sin abrir
    cliente HTTP — el router respondería 401 igualmente y cada búsqueda de
    noticias pagaría una llamada de red condenada."""
    settings = MagicMock(huggingface_api_key="")
    with patch("services.embedding_service.get_settings", return_value=settings), \
         patch("services.embedding_service.httpx.AsyncClient") as client_cls:
        with pytest.raises(RuntimeError):
            await embedding_service.get_embedding("hola")
    client_cls.assert_not_called()


@pytest.mark.asyncio
async def test_search_news_degrades_to_keyword_scoring():
    """Si los embeddings fallan (sin key o proveedor caído), la búsqueda
    devuelve resultados por coincidencia de keywords en vez de vaciarse."""
    general = [
        {"headline": "Apple lanza resultados récord", "url": "u1",
         "source": "s", "related": "AAPL", "datetime": 1720000000},
        {"headline": "El petróleo cae con fuerza", "url": "u2",
         "source": "s", "related": "OIL", "datetime": 1720000000},
    ]
    with patch("services.news_service.fh.general_news", new_callable=AsyncMock, return_value=general), \
         patch("services.embedding_service.get_embedding", new_callable=AsyncMock, side_effect=RuntimeError("sin key")):
        results = await search_news_fallback("apple", limit=5)

    assert len(results) == 1
    assert results[0]["ticker"] == "AAPL"
    assert results[0]["score"] > 0
