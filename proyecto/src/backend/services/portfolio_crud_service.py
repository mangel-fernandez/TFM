import asyncio
import logging
from datetime import datetime, timezone

from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from schemas.portfolio import (
    PortfolioCreate, PortfolioUpdate, PortfolioOut,
    AssetCreate, AssetUpdate, AssetOut,
)
from services.asset_service import _get_quote, _get_fx_rate

logger = logging.getLogger(__name__)

MAX_PORTFOLIOS = 5
MAX_ASSETS_PER_PORTFOLIO = 50


async def list_portfolios(user_id: str, db: AsyncSession) -> list[PortfolioOut]:
    result = await db.execute(text("""
        SELECT p.id, p.name, p.description, p.currency, p.benchmark,
               p.is_default, p.created_at, p.updated_at,
               COUNT(pa.id) AS asset_count
        FROM portfolios p
        LEFT JOIN portfolio_assets pa ON pa.portfolio_id = p.id
        WHERE p.user_id = :uid
        GROUP BY p.id
        ORDER BY p.created_at DESC
    """), {"uid": user_id})
    rows = result.mappings().all()
    return [PortfolioOut(
        id=str(r["id"]), name=r["name"], description=r["description"],
        currency=r["currency"], benchmark=r["benchmark"],
        is_default=r["is_default"], asset_count=r["asset_count"],
        created_at=r["created_at"], updated_at=r["updated_at"],
    ) for r in rows]


async def create_portfolio(user_id: str, data: PortfolioCreate, db: AsyncSession) -> PortfolioOut:
    count = await db.execute(
        text("SELECT COUNT(*) AS cnt FROM portfolios WHERE user_id = :uid"),
        {"uid": user_id},
    )
    if count.scalar_one() >= MAX_PORTFOLIOS:
        raise ValueError("PORTFOLIO_LIMIT_REACHED")

    result = await db.execute(text("""
        INSERT INTO portfolios (user_id, name, description, currency, benchmark)
        VALUES (:uid, :name, :desc, :cur, :bench)
        RETURNING id, name, description, currency, benchmark, is_default, created_at, updated_at
    """), {
        "uid": user_id, "name": data.name, "desc": data.description,
        "cur": data.currency, "bench": data.benchmark,
    })
    await db.commit()
    r = result.mappings().one()
    return PortfolioOut(
        id=str(r["id"]), name=r["name"], description=r["description"],
        currency=r["currency"], benchmark=r["benchmark"],
        is_default=r["is_default"], asset_count=0,
        created_at=r["created_at"], updated_at=r["updated_at"],
    )


async def get_portfolio(user_id: str, portfolio_id: str, db: AsyncSession) -> PortfolioOut | None:
    result = await db.execute(text("""
        SELECT p.id, p.name, p.description, p.currency, p.benchmark,
               p.is_default, p.created_at, p.updated_at,
               COUNT(pa.id) AS asset_count
        FROM portfolios p
        LEFT JOIN portfolio_assets pa ON pa.portfolio_id = p.id
        WHERE p.id = :pid AND p.user_id = :uid
        GROUP BY p.id
    """), {"pid": portfolio_id, "uid": user_id})
    r = result.mappings().first()
    if not r:
        return None
    return PortfolioOut(
        id=str(r["id"]), name=r["name"], description=r["description"],
        currency=r["currency"], benchmark=r["benchmark"],
        is_default=r["is_default"], asset_count=r["asset_count"],
        created_at=r["created_at"], updated_at=r["updated_at"],
    )


PORTFOLIO_UPDATE_FIELDS = {"name", "description", "currency", "benchmark", "is_default"}
ASSET_UPDATE_FIELDS = {"quantity", "avg_buy_price", "notes"}


async def update_portfolio(user_id: str, portfolio_id: str, data: PortfolioUpdate, db: AsyncSession) -> PortfolioOut | None:
    fields = {k: v for k, v in data.model_dump(exclude_unset=True).items() if v is not None}
    fields = {k: v for k, v in fields.items() if k in PORTFOLIO_UPDATE_FIELDS}
    if not fields:
        return await get_portfolio(user_id, portfolio_id, db)

    # Solo puede haber una cartera principal por usuario
    if fields.get("is_default") is True:
        await db.execute(text("""
            UPDATE portfolios SET is_default = false
            WHERE user_id = :uid AND id != :pid AND is_default = true
        """), {"uid": user_id, "pid": portfolio_id})

    sets = ", ".join(f"{k} = :{k}" for k in fields)
    fields["pid"] = portfolio_id
    fields["uid"] = user_id
    fields["now"] = datetime.now(tz=timezone.utc)
    result = await db.execute(text(f"""
        UPDATE portfolios SET {sets}, updated_at = :now
        WHERE id = :pid AND user_id = :uid
        RETURNING id, name, description, currency, benchmark, is_default, created_at, updated_at
    """), fields)
    await db.commit()
    r = result.mappings().first()
    if not r:
        return None
    return PortfolioOut(
        id=str(r["id"]), name=r["name"], description=r["description"],
        currency=r["currency"], benchmark=r["benchmark"],
        is_default=r["is_default"], asset_count=0,
        created_at=r["created_at"], updated_at=r["updated_at"],
    )


async def delete_portfolio(user_id: str, portfolio_id: str, db: AsyncSession) -> bool:
    result = await db.execute(
        text("DELETE FROM portfolios WHERE id = :pid AND user_id = :uid RETURNING id"),
        {"pid": portfolio_id, "uid": user_id},
    )
    await db.commit()
    return result.rowcount > 0


# ── Assets CRUD ──────────────────────────────

async def list_assets(user_id: str, portfolio_id: str, db: AsyncSession) -> list[AssetOut]:
    owner = await db.execute(
        text("SELECT id FROM portfolios WHERE id = :pid AND user_id = :uid"),
        {"pid": portfolio_id, "uid": user_id},
    )
    if not owner.first():
        return []

    result = await db.execute(text("""
        SELECT id, symbol, asset_type, name, quantity, avg_buy_price,
               currency, notes, added_at, updated_at
        FROM portfolio_assets
        WHERE portfolio_id = :pid
        ORDER BY added_at DESC
    """), {"pid": portfolio_id})
    rows = result.mappings().all()

    # Finnhub/Yahoo devuelven la cotización en USD (moneda del propio valor),
    # pero avg_buy_price se guarda en la moneda del activo (r["currency"],
    # la que el usuario ve y teclea en el formulario) — comparar ambas sin
    # convertir daba una ganancia sin sentido salvo que esa moneda fuera USD
    # (bug reportado 2026-07-12: +17.2% con precio actual 123 y precio medio
    # 120, imposible en la misma moneda).
    distinct_currencies = {
        r["currency"].upper() for r in rows if r["currency"] and r["currency"].upper() != "USD"
    }
    quotes, fx_rates_list = await asyncio.gather(
        asyncio.gather(*[_get_quote(r["symbol"]) for r in rows], return_exceptions=True),
        asyncio.gather(*[_get_fx_rate("USD", c) for c in distinct_currencies], return_exceptions=True),
    )
    fx_rates = {
        c: rate for c, rate in zip(distinct_currencies, fx_rates_list)
        if not isinstance(rate, Exception) and rate
    }

    assets = []
    for r, quote in zip(rows, quotes):
        current_price = None
        gain_pct = None
        tax_loss_flag = False

        if not isinstance(quote, Exception) and quote and quote.get("c"):
            current_price = quote["c"]
            if r["avg_buy_price"] and r["avg_buy_price"] > 0:
                asset_currency = (r["currency"] or "EUR").upper()
                fx = 1.0 if asset_currency == "USD" else fx_rates.get(asset_currency)
                if fx:
                    price_in_asset_currency = current_price * fx
                    gain_pct = (price_in_asset_currency - float(r["avg_buy_price"])) / float(r["avg_buy_price"])
                    tax_loss_flag = gain_pct < -0.15

        assets.append(AssetOut(
            id=str(r["id"]), symbol=r["symbol"], asset_type=r["asset_type"],
            name=r["name"], quantity=float(r["quantity"]),
            avg_buy_price=float(r["avg_buy_price"]) if r["avg_buy_price"] else None,
            currency=r["currency"], notes=r["notes"],
            current_price=current_price, gain_pct=gain_pct,
            tax_loss_flag=tax_loss_flag,
            added_at=r["added_at"], updated_at=r["updated_at"],
        ))
    return assets


async def add_asset(user_id: str, portfolio_id: str, data: AssetCreate, db: AsyncSession) -> AssetOut:
    owner = await db.execute(
        text("SELECT id FROM portfolios WHERE id = :pid AND user_id = :uid"),
        {"pid": portfolio_id, "uid": user_id},
    )
    if not owner.first():
        raise ValueError("Portfolio not found")

    count = await db.execute(
        text("SELECT COUNT(*) FROM portfolio_assets WHERE portfolio_id = :pid"),
        {"pid": portfolio_id},
    )
    if count.scalar_one() >= MAX_ASSETS_PER_PORTFOLIO:
        raise ValueError("ASSET_LIMIT_REACHED")

    try:
        result = await db.execute(text("""
            INSERT INTO portfolio_assets (portfolio_id, symbol, asset_type, name, quantity, avg_buy_price, currency, notes)
            VALUES (:pid, :sym, :atype, :name, :qty, :price, :cur, :notes)
            RETURNING id, symbol, asset_type, name, quantity, avg_buy_price, currency, notes, added_at, updated_at
        """), {
            "pid": portfolio_id, "sym": data.symbol, "atype": data.asset_type,
            "name": data.name, "qty": data.quantity, "price": data.avg_buy_price,
            "cur": data.currency, "notes": data.notes,
        })
    except IntegrityError:
        # UNIQUE (portfolio_id, symbol): el activo ya existe en esta cartera
        await db.rollback()
        raise ValueError("ASSET_ALREADY_EXISTS")
    await db.commit()
    r = result.mappings().one()
    return AssetOut(
        id=str(r["id"]), symbol=r["symbol"], asset_type=r["asset_type"],
        name=r["name"], quantity=float(r["quantity"]),
        avg_buy_price=float(r["avg_buy_price"]) if r["avg_buy_price"] else None,
        currency=r["currency"], notes=r["notes"],
        current_price=None, gain_pct=None, tax_loss_flag=False,
        added_at=r["added_at"], updated_at=r["updated_at"],
    )


async def update_asset(user_id: str, portfolio_id: str, asset_id: str, data: AssetUpdate, db: AsyncSession) -> AssetOut | None:
    owner = await db.execute(
        text("SELECT id FROM portfolios WHERE id = :pid AND user_id = :uid"),
        {"pid": portfolio_id, "uid": user_id},
    )
    if not owner.first():
        return None

    fields = {k: v for k, v in data.model_dump(exclude_unset=True).items() if v is not None}
    fields = {k: v for k, v in fields.items() if k in ASSET_UPDATE_FIELDS}
    if not fields:
        return None

    sets = ", ".join(f"{k} = :{k}" for k in fields)
    fields["aid"] = asset_id
    fields["pid"] = portfolio_id
    fields["now"] = datetime.now(tz=timezone.utc)
    result = await db.execute(text(f"""
        UPDATE portfolio_assets SET {sets}, updated_at = :now
        WHERE id = :aid AND portfolio_id = :pid
        RETURNING id, symbol, asset_type, name, quantity, avg_buy_price, currency, notes, added_at, updated_at
    """), fields)
    await db.commit()
    r = result.mappings().first()
    if not r:
        return None
    return AssetOut(
        id=str(r["id"]), symbol=r["symbol"], asset_type=r["asset_type"],
        name=r["name"], quantity=float(r["quantity"]),
        avg_buy_price=float(r["avg_buy_price"]) if r["avg_buy_price"] else None,
        currency=r["currency"], notes=r["notes"],
        current_price=None, gain_pct=None, tax_loss_flag=False,
        added_at=r["added_at"], updated_at=r["updated_at"],
    )


async def delete_asset(user_id: str, portfolio_id: str, asset_id: str, db: AsyncSession) -> bool:
    owner = await db.execute(
        text("SELECT id FROM portfolios WHERE id = :pid AND user_id = :uid"),
        {"pid": portfolio_id, "uid": user_id},
    )
    if not owner.first():
        return False

    result = await db.execute(
        text("DELETE FROM portfolio_assets WHERE id = :aid AND portfolio_id = :pid RETURNING id"),
        {"aid": asset_id, "pid": portfolio_id},
    )
    await db.commit()
    return result.rowcount > 0
