import asyncio

import numpy as np
import pandas as pd
from quant.concentration import concentration_metrics
from schemas.risk import RiskResponse, SectorExposure, CorrelationPair
from services.asset_service import get_price_series, _get_profile


async def analyze_risk(holdings: list[dict]) -> RiskResponse:
    tickers = [h["ticker"] for h in holdings]
    weights = np.array([h["weight"] for h in holdings])
    weights = weights / weights.sum()

    # Perfiles y series de todos los tickers en paralelo (mismo patrón que
    # portfolio_service) — antes eran 2N llamadas HTTP encadenadas.
    profiles, series_list = await asyncio.gather(
        asyncio.gather(*(_get_profile(t) for t in tickers)),
        asyncio.gather(*(get_price_series(t, days=365) for t in tickers)),
    )

    info_list = [
        p if p else {"ticker": t, "finnhubIndustry": None}
        for t, p in zip(tickers, profiles)
    ]
    price_data = {
        t: pd.Series(s, dtype=float)
        for t, s in zip(tickers, series_list) if s
    }

    sector_map: dict[str, float] = {}
    for info, w in zip(info_list, weights):
        sector = info.get("finnhubIndustry") or "Otros"
        sector_map[sector] = sector_map.get(sector, 0) + w

    sector_exposure = [
        SectorExposure(sector=s, exposure_pct=round(w * 100, 1))
        for s, w in sorted(sector_map.items(), key=lambda x: -x[1])
    ]

    conc = concentration_metrics(weights)
    hhi = round(conc["hhi"], 4)
    top_holding_pct = round(conc["top_holding_pct"], 1)
    top3_pct = round(conc["top3_pct"], 1)

    corr_pairs: list[CorrelationPair] = []
    if len(price_data) >= 2:
        prices = pd.DataFrame(price_data)
        prices.index = pd.to_datetime(prices.index)
        prices = prices.sort_index().dropna()
        if prices.shape[0] > 5 and prices.shape[1] >= 2:
            returns = prices.pct_change().dropna()
            corr = returns.corr()
            for i, t1 in enumerate(tickers):
                for t2 in tickers:
                    if t1 < t2 and t1 in corr.index and t2 in corr.columns:
                        val = corr.loc[t1, t2]
                        if not pd.isna(val):
                            corr_pairs.append(CorrelationPair(
                                asset_1=t1, asset_2=t2,
                                correlation=round(float(val), 4),
                            ))

    num_sectors = len(sector_exposure)

    if num_sectors == 1:
        summary = f"Alta concentracion sectorial: 100% en {sector_exposure[0].sector}."
    elif top_holding_pct > 40:
        summary = f"Alta concentracion: el mayor activo representa {top_holding_pct}%."
    elif hhi > 0.3:
        summary = f"Concentracion moderada-alta (HHI={hhi})."
    elif hhi < 0.15:
        summary = f"Cartera diversificada (HHI={hhi})."
    else:
        summary = f"Concentracion moderada (HHI={hhi})."

    if corr_pairs:
        high_corr = [p for p in corr_pairs if p.correlation > 0.8]
        if high_corr:
            pairs_str = ", ".join(f"{p.asset_1}-{p.asset_2}" for p in high_corr[:3])
            summary += f" Correlacion alta detectada en: {pairs_str}."

    return RiskResponse(
        hhi=hhi,
        top_holding_pct=top_holding_pct,
        top3_pct=top3_pct,
        num_sectors=num_sectors,
        sector_exposure=sector_exposure,
        correlation_matrix=corr_pairs,
        summary=summary,
    )
