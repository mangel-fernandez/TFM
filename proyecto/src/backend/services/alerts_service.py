from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from schemas.chat import AlertCreate, AlertOut

MAX_ALERTS = 10


async def list_alerts(user_id: str, db: AsyncSession) -> list[AlertOut]:
    result = await db.execute(text("""
        SELECT id, symbol, alert_type, threshold, is_active, triggered_at, created_at
        FROM alerts
        WHERE user_id = :uid
        ORDER BY created_at DESC
    """), {"uid": user_id})
    return [AlertOut(
        id=str(r["id"]), symbol=r["symbol"], alert_type=r["alert_type"],
        threshold=float(r["threshold"]), is_active=r["is_active"],
        triggered_at=r["triggered_at"], created_at=r["created_at"],
    ) for r in result.mappings().all()]


async def create_alert(user_id: str, data: AlertCreate, db: AsyncSession) -> AlertOut:
    count = await db.execute(
        text("SELECT COUNT(*) FROM alerts WHERE user_id = :uid"),
        {"uid": user_id},
    )
    if count.scalar_one() >= MAX_ALERTS:
        raise ValueError("ALERT_LIMIT_REACHED")

    if data.alert_type not in ("price_above", "price_below", "change_pct"):
        raise ValueError("Invalid alert_type")

    result = await db.execute(text("""
        INSERT INTO alerts (user_id, symbol, alert_type, threshold)
        VALUES (:uid, :sym, :atype, :threshold)
        RETURNING id, symbol, alert_type, threshold, is_active, triggered_at, created_at
    """), {
        "uid": user_id, "sym": data.symbol,
        "atype": data.alert_type, "threshold": data.threshold,
    })
    await db.commit()
    r = result.mappings().one()
    return AlertOut(
        id=str(r["id"]), symbol=r["symbol"], alert_type=r["alert_type"],
        threshold=float(r["threshold"]), is_active=r["is_active"],
        triggered_at=r["triggered_at"], created_at=r["created_at"],
    )


async def delete_alert(user_id: str, alert_id: str, db: AsyncSession) -> bool:
    result = await db.execute(
        text("DELETE FROM alerts WHERE id = :aid AND user_id = :uid RETURNING id"),
        {"aid": alert_id, "uid": user_id},
    )
    await db.commit()
    return result.rowcount > 0
