"""Embeddings vía HuggingFace Inference (búsqueda semántica de noticias).

El endpoint legacy `api-inference.huggingface.co` fue desmantelado por HF
(verificado 2026-07-11: ya no resuelve) — la URL vigente es el router
`router.huggingface.co/hf-inference`. Sin `HUGGINGFACE_API_KEY` configurada
se corta en local sin salir a la red: el caller (`news_service.search_news_fallback`)
captura la excepción y degrada a búsqueda por keywords.
"""
import httpx
from core.config import get_settings

API_URL = (
    "https://router.huggingface.co/hf-inference/models/"
    "sentence-transformers/all-MiniLM-L6-v2/pipeline/feature-extraction"
)

# wait_for_model puede retener la petición mientras HF carga el modelo; el
# default de httpx (5s) cortaba antes de tiempo.
REQUEST_TIMEOUT_SECONDS = 30.0


def _get_headers() -> dict:
    token = get_settings().huggingface_api_key
    if not token:
        # El router responde 401 sin token: fallar aquí evita una llamada de
        # red condenada en cada búsqueda de noticias.
        raise RuntimeError("HUGGINGFACE_API_KEY no configurada")
    return {"Authorization": f"Bearer {token}"}


async def get_embedding(text: str) -> list[float]:
    headers = _get_headers()
    async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT_SECONDS) as client:
        res = await client.post(
            API_URL, headers=headers,
            json={"inputs": [text], "options": {"wait_for_model": True}},
        )
        res.raise_for_status()
        return res.json()[0]


async def get_embeddings(texts: list[str]) -> list[list[float]]:
    headers = _get_headers()
    async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT_SECONDS) as client:
        res = await client.post(
            API_URL, headers=headers,
            json={"inputs": texts, "options": {"wait_for_model": True}},
        )
        res.raise_for_status()
        return res.json()
