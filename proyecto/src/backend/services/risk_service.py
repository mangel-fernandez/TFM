import numpy as np
import yfinance as yf
import requests
import pandas as pd

_session = requests.Session()
_session.headers["User-Agent"] = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
yf.set_session(_session)

from schemas.risk import RiskResponse, SectorExposure, CorrelationPair


async def analyze_risk(holdings: list[dict]) -> RiskResponse:
    tickers = [h["ticker"] for h in holdings]
    weights = np.array([h["weight"] for h in holdings])
    weights = weights / weights.sum()

    info_list = []
    price_data = {}
    for t in tickers:
        ticker = yf.Ticker(t)
        info = ticker.info
        if info and info.get("symbol"):
            info_list.append(info)
            df = ticker.history(period="1y")
            if not df.empty:
                price_data[t] = df["Close"]
        else:
            info_list.append({"symbol": t, "sector": None})

    sector_map: dict[str, float] = {}
    for info, w in zip(info_list, weights):
        sector = info.get("sector") or "Otros"
        sector_map[sector] = sector_map.get(sector, 0) + w

    sector_exposure = [
        SectorExposure(sector=s, exposure_pct=round(w * 100, 1))
        for s, w in sorted(sector_map.items(), key=lambda x: -x[1])
    ]

    hhi = round(float((weights ** 2).sum()), 4)
    sorted_w = sorted(weights, reverse=True)
    top_holding_pct = round(float(sorted_w[0]) * 100, 1)
    top3_pct = round(float(sum(sorted_w[:3])) * 100, 1)

    corr_pairs: list[CorrelationPair] = []
    if len(price_data) >= 2:
        prices = pd.DataFrame(price_data).dropna()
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
