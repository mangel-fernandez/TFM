"""Catálogo curado de modelos LLM seleccionables por el usuario (F-019).

Todos los modelos del catálogo están verificados con tool calling (requisito
del chat agentic) contra NVIDIA NIM con la clave del proyecto (2026-07-04).
La whitelist operativa es `LLM_ALLOWED_MODELS` (CSV) ∩ este catálogo; si la
env var no está definida, se sirve el catálogo completo. Añadir un modelo
nuevo exige verificarlo antes con una sonda de tool calling (ver
`proyecto/progress/db_model-selection.md` y la Spec F-019).
"""
import logging

from core.config import get_settings

logger = logging.getLogger(__name__)

MODEL_CATALOG: dict[str, dict[str, str]] = {
    "openai/gpt-oss-20b": {
        "label": "GPT-OSS 20B",
        "description": "Razonamiento compacto y eficiente. Opción por defecto.",
    },
    "openai/gpt-oss-120b": {
        "label": "GPT-OSS 120B",
        "description": "Razonamiento profundo, mejor calidad de respuesta.",
    },
    "meta/llama-3.3-70b-instruct": {
        "label": "Llama 3.3 70B",
        "description": "Razonamiento avanzado, matemáticas y function calling.",
    },
    "meta/llama-3.1-8b-instruct": {
        "label": "Llama 3.1 8B",
        "description": "Compacto y muy rápido. Buena opción bajo carga.",
    },
    "qwen/qwen3-next-80b-a3b-instruct": {
        "label": "Qwen3 Next 80B",
        "description": "Híbrido MoE optimizado para contexto largo.",
    },
    "nvidia/llama-3.3-nemotron-super-49b-v1.5": {
        "label": "Nemotron Super 49B",
        "description": "Eficiente en razonamiento avanzado y tool calling.",
    },
}


def allowed_models() -> list[str]:
    """IDs seleccionables: LLM_ALLOWED_MODELS (CSV, parseo tolerante) ∩ catálogo."""
    raw = get_settings().llm_allowed_models
    if raw and raw.strip():
        ids = [m.strip() for m in raw.split(",") if m.strip()]
    else:
        ids = list(MODEL_CATALOG)
    return [m for m in ids if m in MODEL_CATALOG]


def resolve_model(preferred: str | None) -> str:
    """Modelo efectivo para una petición de chat.

    Preferencia válida (en whitelist) → la preferencia; sin preferencia o
    preferencia huérfana (modelo retirado de la whitelist) → default del
    servidor, sin error: el chat nunca se bloquea por una preferencia obsoleta.
    """
    default = get_settings().llm_model
    if preferred is None or preferred == default:
        return default
    if preferred in allowed_models():
        return preferred
    logger.info(
        "llm_model preferido no está en la whitelist; degradado al default",
        extra={"preferred": str(preferred)[:60]},
    )
    return default
