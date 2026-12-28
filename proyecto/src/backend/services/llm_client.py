"""Cliente LLM agnóstico del proveedor (F-014 R-001).

Único punto de acoplamiento al proveedor: cualquier endpoint compatible con
la API de OpenAI (NVIDIA NIM por defecto; Anthropic vía su capa de
compatibilidad) se configura con LLM_API_KEY / LLM_BASE_URL / LLM_MODEL.
"""
from functools import lru_cache

from openai import AsyncOpenAI

from core.config import get_settings
from services.model_catalog import default_model


# NIM free tier encola bajo carga: medidos 126 s para un prompt trivial en
# gpt-oss-120b (2026-07-04). Con 60 s el chat moría por timeout del cliente.
REQUEST_TIMEOUT_SECONDS = 240.0


@lru_cache(maxsize=4)
def _build_client(api_key: str, base_url: str) -> AsyncOpenAI:
    return AsyncOpenAI(
        api_key=api_key, base_url=base_url, timeout=REQUEST_TIMEOUT_SECONDS
    )


def get_client() -> AsyncOpenAI:
    settings = get_settings()
    return _build_client(settings.llm_api_key, settings.llm_base_url)


def get_model() -> str:
    return default_model(get_settings().llm_model)


def is_configured() -> bool:
    return bool(get_settings().llm_api_key)
