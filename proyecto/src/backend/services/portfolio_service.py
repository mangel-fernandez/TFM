import yfinance as yf
import requests
import numpy as np
import pandas as pd
from schemas.portfolio import PortfolioResponse, HoldingResult

_session = requests.Session()
_session.headers["User-Agent"] = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
yf.set_session(_session)


async def analyze_portfolio(holdings: list[dict]) -> PortfolioResponse:
    tickers = [h["ticker"] for h in holdings]
    weights = np.array([h["weight"] for h in holdings])
    weights = weights / weights.sum()

    price_data = {}
    names = {}
    for t in tickers:
        ticker = yf.Ticker(t)
        info = ticker.info
        if not info or not info.get("symbol"):
            raise ValueError(f"Ticker inválido: {t}")
        names[t] = info.get("longName") or info.get("shortName") or t
        df = ticker.history(period="1y")
        if df.empty:
            raise ValueError(f"Sin datos históricos para: {t}")
        price_data[t] = df["Close"]

    prices = pd.DataFrame(price_data)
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

    weight_sum = weights.sum()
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
