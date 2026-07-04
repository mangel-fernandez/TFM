import json
import logging
from datetime import datetime, timezone

from cachetools import TTLCache
from fastapi import APIRouter, Depends, Request, HTTPException
from fastapi.responses import StreamingResponse
from slowapi import Limiter
from slowapi.util import get_remote_address
from sqlalchemy.ext.asyncio import AsyncSession

from schemas.chat import ChatRequest, ChatResponse
from services.chat_service import handle_chat, run_agent_stream
from services.model_catalog import MODEL_CATALOG, allowed_models
from db.session import get_session
from core.auth import AuthenticatedUser, get_optional_user
from core.config import get_settings

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/chat", tags=["chat"])

GUEST_DAILY_LIMIT = 10
_guest_counts: TTLCache = TTLCache(maxsize=10000, ttl=86400)


def _check_guest_limit(request: Request):
    ip = request.client.host if request.client else "unknown"
    today = datetime.now(tz=timezone.utc).strftime("%Y-%m-%d")
    key = f"{today}:{ip}"
    count = _guest_counts.get(key, 0) + 1
    _guest_counts[key] = count
    if count > GUEST_DAILY_LIMIT:
        raise HTTPException(
            status_code=429,
            detail="Límite de 10 mensajes/día para invitados. Regístrate para acceso ilimitado.",
        )


limiter = Limiter(key_func=get_remote_address)


@router.get("/models")
async def chat_models():
    """Catálogo de modelos seleccionables (F-019 R-002). Público: solo
    metadatos estáticos — nunca credenciales ni configuración interna."""
    return {
        "default": get_settings().llm_model,
        "models": [
            {
                "id": m,
                "label": MODEL_CATALOG[m]["label"],
                "description": MODEL_CATALOG[m]["description"],
            }
            for m in allowed_models()
        ],
    }


@router.post("")
@limiter.limit("30/minute")
async def chat(
    request: Request,
    body: ChatRequest,
    db: AsyncSession = Depends(get_session),
    user: AuthenticatedUser | None = Depends(get_optional_user),
):
    if user is None:
        _check_guest_limit(request)

    user_id = user.user_id if user else None
    reply = await handle_chat(body.message, body.history, db, user_id=user_id)
    return ChatResponse(reply=reply, is_guest=user is None)


def _sse_event(event_type: str, data: dict) -> str:
    return f"event: {event_type}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


@router.post("/stream")
@limiter.limit("30/minute")
async def chat_stream(
    request: Request,
    body: ChatRequest,
    db: AsyncSession = Depends(get_session),
    user: AuthenticatedUser | None = Depends(get_optional_user),
):
    """Variante streaming SSE del chat (F-014 R-005). Mismos controles que /chat."""
    if user is None:
        _check_guest_limit(request)

    user_id = user.user_id if user else None
    is_guest = user is None

    async def event_source():
        had_error = False
        async for event in run_agent_stream(body.message, body.history, db, user_id=user_id):
            event_type = event.pop("type")
            if event_type == "error":
                had_error = True
            yield _sse_event(event_type, event)
        if not had_error:
            yield _sse_event("done", {"is_guest": is_guest})

    return StreamingResponse(
        event_source(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",  # evita buffering en proxies (Render)
        },
    )
