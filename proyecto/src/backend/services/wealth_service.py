import asyncio
import json
import logging

import numpy as np
import pandas as pd
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from schemas.portfolio import (
    StressTestRequest, StressResult,
    RebalanceRequest, RebalanceResult,
)
from services.asset_service import get_price_series, _get_quote

logger = logging.getLogger(__name__)


async def stress_test(
    user_id: str, portfolio_id: str, req: StressTestRequest, db: AsyncSession,
) -> list[StressResult]:
    rows = await _load_portfolio_assets(user_id, portfolio_id, db)
    if not rows:
        raise ValueError("Portfolio not found or empty")

    # Cotizaciones y series de todos los activos en paralelo — antes 2
    # llamadas HTTP en serie por activo. La serie es de 365d, la misma
    # ventana que el benchmark: una beta calculada sobre ~40 observaciones
    # era demasiado ruidosa, y además la entrada de caché (365d) se comparte
    # con analyze_portfolio/analyze_risk — el mismo dato, una sola petición.
    symbols = [r["symbol"] for r in rows]
    quotes, series_list = await asyncio.gather(
        asyncio.gather(*(_get_quote(s) for s in symbols)),
        asyncio.gather(*(get_price_series(s, days=365) for s in symbols)),
    )

    total_value = 0.0
    assets_info = []
    for r, quote, series in zip(rows, quotes, series_list):
        price = quote["c"] if quote and quote.get("c") else 0
        value = float(r["quantity"]) * price
        total_value += value
        assets_info.append({
            "symbol": r["symbol"],
            "quantity": float(r["quantity"]),
            "value": value,
            "series": series,
        })

    if total_value == 0:
        raise ValueError("Portfolio has no market value")

    # Build 30-day historical time-series for the portfolio
    all_dates = set()
    for a in assets_info:
        all_dates.update(a["series"].keys())
    sorted_dates = sorted(list(all_dates))[-30:]

    historical_series = []
    for d in sorted_dates:
        daily_val = 0.0
        for a in assets_info:
            price = a["series"].get(d)
            if price is None:
                prev_dates = [xd for xd in a["series"].keys() if xd < d]
                price = a["series"][max(prev_dates)] if prev_dates else 0.0
            daily_val += a["quantity"] * price
        historical_series.append({"date": d, "value": round(daily_val, 2)})

    bench_series = await get_price_series("SPY", days=365)

    results = []
    for scenario in req.scenarios:
        per_asset = []
        portfolio_impact = 0.0

        for a in assets_info:
            weight = a["value"] / total_value
            beta = _calc_beta(a["series"], bench_series)
            impact = weight * beta * (scenario.shock_pct / 100)
            portfolio_impact += impact
            per_asset.append({
                "symbol": a["symbol"],
                "weight_pct": round(weight * 100, 2),
                "beta": round(beta, 3),
                "impact_pct": round(impact * 100, 2),
            })

        results.append(StressResult(
            scenario=scenario.name,
            shock_pct=scenario.shock_pct,
            portfolio_impact_pct=round(portfolio_impact * 100, 2),
            current_value=round(total_value, 2),
            stressed_value=round(total_value * (1 + portfolio_impact), 2),
            impact_value=round(total_value * portfolio_impact, 2),
            historical_series=historical_series,
            per_asset=per_asset,
        ))

    try:
        await db.execute(text("""
            INSERT INTO portfolio_stress_tests (user_id, portfolio_id, scenarios, results)
            VALUES (:uid, :pid, :scenarios, :results)
        """), {
            "uid": user_id,
            "pid": portfolio_id,
            "scenarios": json.dumps([s.model_dump() for s in req.scenarios]),
            "results": json.dumps([r.model_dump() for r in results]),
        })
        await db.commit()
    except Exception as e:
        logger.error("Failed to save stress test history: %s", str(e))

    return results

async def list_stress_tests(user_id: str, portfolio_id: str, db: AsyncSession) -> list[dict]:
    result = await db.execute(text("""
        SELECT id, portfolio_id, name, scenarios, results, created_at
        FROM portfolio_stress_tests
        WHERE user_id = :uid AND portfolio_id = :pid
        ORDER BY created_at DESC
        LIMIT 50
    """), {"uid": user_id, "pid": portfolio_id})
    return [dict(r) for r in result.mappings().all()]

async def delete_stress_test(user_id: str, portfolio_id: str, test_id: str, db: AsyncSession) -> None:
    result = await db.execute(text("""
        DELETE FROM portfolio_stress_tests
        WHERE id = :id AND user_id = :uid AND portfolio_id = :pid
    """), {"id": test_id, "uid": user_id, "pid": portfolio_id})
    
    if result.rowcount == 0:
        raise ValueError("Stress test history not found or unauthorized")
    await db.commit()


def _calc_beta(asset_series: dict | None, bench_series: dict | None) -> float:
    if not asset_series or not bench_series:
        return 1.0

    common = sorted(set(asset_series.keys()) & set(bench_series.keys()))
    if len(common) < 30:
        return 1.0

    a = pd.Series([asset_series[d] for d in common], dtype=float).pct_change().dropna()
    b = pd.Series([bench_series[d] for d in common], dtype=float).pct_change().dropna()

    cov = np.cov(a, b)
    if cov[1, 1] == 0:
        return 1.0
    return float(cov[0, 1] / cov[1, 1])


async def rebalance(
    user_id: str, portfolio_id: str, req: RebalanceRequest, db: AsyncSession,
) -> list[RebalanceResult]:
    rows = await _load_portfolio_assets(user_id, portfolio_id, db)
    if not rows:
        raise ValueError("Portfolio not found or empty")

    quotes = await asyncio.gather(*(_get_quote(r["symbol"]) for r in rows))

    total_value = 0.0
    positions = {}
    for r, quote in zip(rows, quotes):
        price = quote["c"] if quote and quote.get("c") else 0
        value = float(r["quantity"]) * price
        total_value += value
        positions[r["symbol"]] = {
            "quantity": float(r["quantity"]),
            "price": price,
            "value": value,
        }

    if total_value == 0:
        raise ValueError("Portfolio has no market value")

    results = []
    for t in req.targets:
        pos = positions.get(t.symbol, {"quantity": 0, "price": 0, "value": 0})
        current_weight = pos["value"] / total_value if total_value else 0
        target_value = total_value * t.target_weight
        delta_value = target_value - pos["value"]
        delta_units = delta_value / pos["price"] if pos["price"] > 0 else 0

        results.append(RebalanceResult(
            symbol=t.symbol,
            current_weight=round(current_weight, 4),
            target_weight=t.target_weight,
            current_value=round(pos["value"], 2),
            target_value=round(target_value, 2),
            delta_units=round(delta_units, 4),
            delta_value=round(delta_value, 2),
        ))
    return results


async def _load_portfolio_assets(user_id: str, portfolio_id: str, db: AsyncSession) -> list:
    result = await db.execute(text("""
        SELECT pa.symbol, pa.quantity, pa.avg_buy_price
        FROM portfolio_assets pa
        JOIN portfolios p ON p.id = pa.portfolio_id
        WHERE pa.portfolio_id = :pid AND p.user_id = :uid
    """), {"pid": portfolio_id, "uid": user_id})
    return [dict(r) for r in result.mappings().all()]
