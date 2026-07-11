import re

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, field_validator
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from core.auth import AuthenticatedUser, get_current_user
from db.session import get_session

router = APIRouter(prefix="/user/watchlist", tags=["watchlist"])

WATCHLIST_LIMIT = 3
TICKER_RE = re.compile(r"^[A-Za-z0-9.\-]{1,20}$")


class WatchlistAdd(BaseModel):
    ticker: str

    @field_validator("ticker")
    @classmethod
    def _sanitize_ticker(cls, v: str) -> str:
        v = v.strip().upper()
        if not TICKER_RE.match(v):
            raise ValueError("Invalid ticker format")
        return v


@router.get("")
async def get_watchlist(
    user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    result = await db.execute(
        text("SELECT ticker, added_at FROM user_watchlist WHERE user_id = :uid ORDER BY added_at"),
        {"uid": user.user_id},
    )
    items = [dict(r) for r in result.mappings().all()]
    return {"items": items}


@router.post("", status_code=201)
async def add_to_watchlist(
    body: WatchlistAdd,
    user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    count_res = await db.execute(
        text("SELECT COUNT(*) FROM user_watchlist WHERE user_id = :uid"),
        {"uid": user.user_id},
    )
    count = count_res.scalar_one()
    if count >= WATCHLIST_LIMIT:
        raise HTTPException(status_code=422, detail=f"Watchlist limit is {WATCHLIST_LIMIT}")

    try:
        result = await db.execute(
            text(
                "INSERT INTO user_watchlist (user_id, ticker) VALUES (:uid, :ticker) "
                "RETURNING ticker, added_at"
            ),
            {"uid": user.user_id, "ticker": body.ticker},
        )
        row = result.mappings().first()
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(status_code=409, detail="Ticker already in watchlist")

    if not row:
        raise HTTPException(status_code=500, detail="Failed to insert into watchlist (No returning row)")
        
    return dict(row)


@router.delete("/{ticker}", status_code=204)
async def remove_from_watchlist(
    ticker: str,
    user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    sanitized = ticker.strip().upper()
    if not TICKER_RE.match(sanitized):
        raise HTTPException(status_code=422, detail="Invalid ticker format")
    await db.execute(
        text("DELETE FROM user_watchlist WHERE user_id = :uid AND ticker = :ticker"),
        {"uid": user.user_id, "ticker": sanitized},
    )
    await db.commit()
    return Response(status_code=204)
