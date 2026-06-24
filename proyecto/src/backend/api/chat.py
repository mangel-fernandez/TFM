from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from schemas.chat import ChatRequest, ChatResponse
from services.chat_service import handle_chat
from db.session import get_session

router = APIRouter(prefix="/chat", tags=["chat"])


@router.post("")
async def chat(body: ChatRequest, db: AsyncSession = Depends(get_session)):
    reply = await handle_chat(body.message, body.history, db)
    return ChatResponse(reply=reply)
