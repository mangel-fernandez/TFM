import asyncio
import logging

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from schemas.chat import AlertCreate, AlertOut
from services.asset_service import _get_quote

logger = logging.getLogger(__name__)

MAX_ALERTS = 10


async def evaluate_alerts(user_id: str, db: AsyncSession) -> None:
    """Evaluación perezosa (F-033): comprueba las alertas activas y no
    disparadas del usuario contra el precio actual y marca `triggered_at` si
    se cumple la condición. Se llama desde `GET /alerts` — no hay scheduler
    en segundo plano (Render free duerme el servicio sin tráfico), así que
    solo se evalúa cuando el usuario ya está consultando sus alertas.
    """
    result = await db.execute(text("""
        SELECT id, symbol, alert_type, threshold
        FROM alerts
        WHERE user_id = :uid AND is_active = true AND triggered_at IS NULL
    """), {"uid": user_id})
    pending = result.mappings().all()
    if not pending:
        return

    print(f"--- EVALUATING ALERTS FOR USER {user_id} ---")
    print(f"PENDING ALERTS ({len(pending)}): {[dict(a) for a in pending]}")
    
    quotes = await asyncio.gather(
        *[_get_quote(a["symbol"]) for a in pending], return_exceptions=True
    )
    print(f"FETCHED QUOTES: {quotes}")

    triggered_ids = []
    for alert, quote in zip(pending, quotes):
        if isinstance(quote, Exception) or not quote:
            print(f"Quote failed for {alert['symbol']}, skipping.")
            continue
        price = quote.get("c")
        change_pct = quote.get("dp")
        print(f"Evaluating {alert['symbol']}: type={alert['alert_type']}, threshold={alert['threshold']}, cur_price={price}")
        if price is None:
            continue

        hit = False
        if alert["alert_type"] == "price_above":
            hit = price > alert["threshold"]
            print(f"price_above: {price} > {alert['threshold']} -> {hit}")
        elif alert["alert_type"] == "price_below":
            hit = price < alert["threshold"]
            print(f"price_below: {price} < {alert['threshold']} -> {hit}")
        elif alert["alert_type"] == "change_pct":
            hit = change_pct is not None and abs(change_pct) >= alert["threshold"]
            print(f"change_pct: {abs(change_pct) if change_pct else None} >= {alert['threshold']} -> {hit}")

        if hit:
            triggered_ids.append(alert["id"])

    print(f"TRIGGERED IDS: {triggered_ids}")
    if not triggered_ids:
        return

    try:
        for aid in triggered_ids:
            await db.execute(text("""
                UPDATE alerts SET triggered_at = NOW(), is_active = false
                WHERE id = :aid
            """), {"aid": aid})
        await db.commit()
    except Exception:
        logger.warning("No se pudieron marcar alertas disparadas", exc_info=True)
        await db.rollback()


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
