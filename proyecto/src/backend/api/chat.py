import logging
from datetime import datetime, timezone

from cachetools import TTLCache
from fastapi import APIRouter, Depends, Request, HTTPException
from slowapi import Limiter
from slowapi.util import get_remote_address
from sqlalchemy.ext.asyncio import AsyncSession

from schemas.chat import ChatRequest, ChatResponse
from services.chat_service import handle_chat
from db.session import get_session
from core.auth import AuthenticatedUser, get_optional_user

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
