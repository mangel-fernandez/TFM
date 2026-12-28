"""Catálogo curado de modelos LLM seleccionables por el usuario (F-019).

Todos los modelos del catálogo están verificados con tool calling (requisito
del chat agentic) contra NVIDIA NIM con la clave del proyecto. La whitelist
operativa es `LLM_ALLOWED_MODELS` (CSV) ∩ este catálogo; si la env var no
está definida, se sirve el catálogo completo. Añadir un modelo nuevo exige
verificarlo antes con una sonda de tool calling (ver la Spec F-019).

Enmienda 2026-12-28: NVIDIA retiró (HTTP 410 "end of life", jul–nov 2026) los
6 modelos del catálogo original y el chat respondía siempre "saturado". El
catálogo se rehízo con modelos verificados el 2026-12-28 (bucle agentic
completo: tool call → resultado → respuesta en español). Como LLM_MODEL y
LLM_ALLOWED_MODELS viven en el dashboard de Render, los IDs retirados se
degradan aquí al default vigente en vez de romper el chat.
"""
import logging

from core.config import get_settings

logger = logging.getLogger(__name__)

# Default vigente: el más rápido de los verificados (4,6 s el bucle completo).
CATALOG_DEFAULT = "nvidia/nemotron-3.5-lightning-30b-a3b"

MODEL_CATALOG: dict[str, dict[str, str]] = {
    CATALOG_DEFAULT: {
        "label": "Nemotron 3.5 Lightning",
        "description": "MoE compacto y muy rápido. Opción por defecto.",
    },
    "nvidia/nemotron-3.5-super-vl-120b-a12b": {
        "label": "Nemotron 3.5 Super 120B",
        "description": "Mayor calidad de respuesta con tiempos similares.",
    },
    "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning": {
        "label": "Nemotron 3 Nano Reasoning",
        "description": "Razona antes de responder; algo más lento.",
    },
    "qwen/qwen4-35b-a3b": {
        "label": "Qwen4 35B",
        "description": "Redacción cuidada; puede tardar bastante bajo carga.",
    },
}

# Retirados por NVIDIA (410 Gone). Nunca se envían al proveedor.
RETIRED_MODELS: frozenset[str] = frozenset({
    "openai/gpt-oss-20b",
    "openai/gpt-oss-120b",
    "meta/llama-3.3-70b-instruct",
    "meta/llama-3.1-8b-instruct",
    "qwen/qwen3-next-80b-a3b-instruct",
    "nvidia/llama-3.3-nemotron-super-49b-v1.5",
})


def default_model(configured: str | None = None) -> str:
    """Default efectivo del servidor: LLM_MODEL salvo que esté retirado.

    Un LLM_MODEL fuera del catálogo pero no retirado (otro proveedor vía
    LLM_BASE_URL) se respeta tal cual.
    """
    if configured is None:
        configured = get_settings().llm_model
    if configured in RETIRED_MODELS:
        logger.warning(
            "LLM_MODEL apunta a un modelo retirado; se usa el default vigente",
            extra={"configured": configured, "fallback": CATALOG_DEFAULT},
        )
        return CATALOG_DEFAULT
    return configured


def allowed_models() -> list[str]:
    """IDs seleccionables: LLM_ALLOWED_MODELS (CSV, parseo tolerante) ∩ catálogo."""
    raw = get_settings().llm_allowed_models
    if raw and raw.strip():
        ids = [m.strip() for m in raw.split(",") if m.strip()]
    else:
        ids = list(MODEL_CATALOG)
    valid = [m for m in ids if m in MODEL_CATALOG]
    if not valid:
        # Whitelist definida pero sin ningún modelo vigente (p. ej. solo IDs
        # retirados en Render): mejor el catálogo completo que un selector vacío.
        logger.warning("LLM_ALLOWED_MODELS sin modelos vigentes; se sirve el catálogo")
        return list(MODEL_CATALOG)
    return valid


def resolve_model(preferred: str | None) -> str:
    """Modelo efectivo para una petición de chat.

    Preferencia válida (en whitelist) → la preferencia; sin preferencia o
    preferencia huérfana (modelo retirado de la whitelist) → default del
    servidor, sin error: el chat nunca se bloquea por una preferencia obsoleta.
    """
    default = default_model()
    if preferred is None or preferred == default:
        return default
    if preferred in allowed_models():
        return preferred
    logger.info(
        "llm_model preferido no está en la whitelist; degradado al default",
        extra={"preferred": str(preferred)[:60]},
    )
    return default
