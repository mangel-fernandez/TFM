import httpx
from core.config import get_settings

API_URL = "https://api-inference.huggingface.co/pipeline/feature-extraction/sentence-transformers/all-MiniLM-L6-v2"

def _get_headers():
    token = get_settings().huggingface_api_key
    if token:
        return {"Authorization": f"Bearer {token}"}
    return {}

async def get_embedding(text: str) -> list[float]:
    async with httpx.AsyncClient() as client:
        res = await client.post(API_URL, headers=_get_headers(), json={"inputs": [text], "options": {"wait_for_model": True}})
        res.raise_for_status()
        return res.json()[0]

async def get_embeddings(texts: list[str]) -> list[list[float]]:
    async with httpx.AsyncClient() as client:
        res = await client.post(API_URL, headers=_get_headers(), json={"inputs": texts, "options": {"wait_for_model": True}})
        res.raise_for_status()
        return res.json()
