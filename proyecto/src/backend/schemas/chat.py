from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"] = "user"
    content: str


class ChatRequest(BaseModel):
    message: str = Field(max_length=2000)
    history: list[ChatMessage] = []


class ChatResponse(BaseModel):
    reply: str
    is_guest: bool = True


class AlertCreate(BaseModel):
    symbol: str = Field(max_length=20, pattern=r"^[A-Za-z0-9\.\-\^]+$")
    alert_type: str = "price_above"
    threshold: float = Field(ge=0, le=1_000_000_000)


class AlertOut(BaseModel):
    id: str
    symbol: str
    alert_type: str
    threshold: float
    is_active: bool
    triggered_at: datetime | None
    created_at: datetime
