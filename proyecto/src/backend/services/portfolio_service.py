import asyncio

import numpy as np
import pandas as pd
from schemas.portfolio import PortfolioResponse, HoldingResult
from services.asset_service import get_price_series, _get_profile


async def analyze_portfolio(holdings: list[dict]) -> PortfolioResponse:
    tickers = [h["ticker"] for h in holdings]
    weights = np.array([h["weight"] for h in holdings])
    weights = weights / weights.sum()

    # Perfiles y series de todos los tickers en paralelo — en serie, una
    # cartera de N activos encadenaba 2N llamadas HTTP.
    profiles, series_list = await asyncio.gather(
        asyncio.gather(*(_get_profile(t) for t in tickers)),
        asyncio.gather(*(get_price_series(t, days=365) for t in tickers)),
    )

    price_data = {}
    names = {}
    for t, profile, series in zip(tickers, profiles, series_list):
        names[t] = profile.get("name", t) if profile else t
        if not series:
            raise ValueError(f"Sin datos históricos para: {t}")
        price_data[t] = pd.Series(series, dtype=float)

    prices = pd.DataFrame(price_data)
    prices.index = pd.to_datetime(prices.index)
    prices = prices.sort_index().dropna()
    returns = prices.pct_change().dropna()

    if returns.shape[0] < 5:
        raise ValueError("Período de datos insuficiente para calcular métricas")

    port_returns = returns @ weights
    annualized_return = float(port_returns.mean() * 252)
    annualized_vol = float(port_returns.std() * np.sqrt(252))

    rf = 0.05
    sharpe = (annualized_return - rf) / annualized_vol if annualized_vol > 0 else None

    cum = (1 + port_returns).cumprod()
    running_max = cum.cummax()
    drawdown = (cum / running_max) - 1
    max_dd = float(drawdown.min())

    total_ret = float(cum.iloc[-1] - 1)

    sorted_weights = np.sort(weights)[::-1]
    top1 = float(sorted_weights[0] * 100)
    top3 = float(sorted_weights[:3].sum() * 100)
    hhi_val = float((weights ** 2).sum())

    cov_matrix = returns.cov().values * 252
    port_var_val = weights @ cov_matrix @ weights
    marg_contrib = cov_matrix @ weights
    holding_results = []
    for i, t in enumerate(tickers):
        contrib_risk = None
        contrib_return = None
        if port_var_val > 0:
            contrib_risk = float(weights[i] * marg_contrib[i] / port_var_val)
            contrib_return = float(weights[i] * returns[t].mean() * 252 / port_returns.mean()) if port_returns.mean() != 0 else None

        holding_results.append(HoldingResult(
            ticker=t,
            name=names[t],
            weight=float(weights[i]),
            contribution_risk=contrib_risk,
            contribution_return=contrib_return,
        ))

    return PortfolioResponse(
        sharpe_ratio=sharpe,
        annualized_volatility=annualized_vol,
        max_drawdown=max_dd,
        total_return=total_ret,
        annualized_return=annualized_return,
        top_holding_pct=top1,
        top3_pct=top3,
        hhi=hhi_val,
        holdings=holding_results,
    )
