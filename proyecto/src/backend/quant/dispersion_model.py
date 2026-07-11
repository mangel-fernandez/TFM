import logging

import numpy as np
import pandas as pd
from xgboost import XGBRegressor
from sklearn.model_selection import TimeSeriesSplit

logger = logging.getLogger(__name__)

MIN_HISTORY_DAYS = 60
FORECAST_HORIZON = 30


def compute_dispersion(prices: dict[str, float], horizon: int = FORECAST_HORIZON) -> dict:
    dates = sorted(prices.keys())
    if len(dates) < MIN_HISTORY_DAYS:
        raise ValueError(f"Insufficient data: need {MIN_HISTORY_DAYS} days, got {len(dates)}")

    close = pd.Series([prices[d] for d in dates], index=pd.to_datetime(dates), dtype=float)
    returns = close.pct_change().dropna()

    X, y = _build_features(returns)
    if len(X) < 30:
        raise ValueError("Not enough data points after feature engineering")

    model = XGBRegressor(
        n_estimators=100,
        max_depth=3,
        learning_rate=0.1,
        objective="reg:squarederror",
        verbosity=0,
    )

    tscv = TimeSeriesSplit(n_splits=3)
    mape_scores = []
    for train_idx, val_idx in tscv.split(X):
        model.fit(X.iloc[train_idx], y.iloc[train_idx])
        preds = model.predict(X.iloc[val_idx])
        actual = y.iloc[val_idx].values
        mask = actual != 0
        if mask.any():
            mape = np.mean(np.abs((actual[mask] - preds[mask]) / actual[mask])) * 100
            mape_scores.append(mape)

    model.fit(X, y)

    last_price = close.iloc[-1]
    historical_vol = float(returns.std())

    # Cono browniano geométrico sobre log-retornos: p_q(d) = S0·exp((μ−σ²/2)·d
    # + z_q·σ·√d). Las bandas crecen con √t — la composición de percentiles
    # diarios anterior ((1+p10)^d) equivalía a asumir que el peor/mejor día
    # se repite d veces seguidas y explotaba con el horizonte.
    log_returns = np.log(close).diff().dropna()
    mu = float(log_returns.mean())
    sigma = float(log_returns.std())

    # La predicción del modelo (retorno simple del día siguiente) se integra
    # como deriva del centro del cono, acotada a μ_hist ± 2σ — un modelo
    # desbocado no puede inclinar el cono fuera de lo estadísticamente
    # plausible. Si la predicción no es finita (o log1p no es computable),
    # se degrada a la deriva histórica sin fallar.
    predicted_next_pct = None
    drift_source = "historical"
    mu_cone = mu
    try:
        next_features = pd.DataFrame([{
            "ret_lag1": returns.iloc[-1],
            "ret_lag2": returns.iloc[-2],
            "ret_lag3": returns.iloc[-3],
            "ret_lag5": returns.iloc[-5],
            "vol_5d": returns.iloc[-5:].std(),
            "vol_20d": returns.iloc[-20:].std(),
            "ma_5d": returns.iloc[-5:].mean(),
            "ma_20d": returns.iloc[-20:].mean(),
        }])[X.columns]
        r_hat = float(model.predict(next_features)[0])
        mu_model = float(np.log1p(r_hat)) if r_hat > -1 else float("nan")
        if np.isfinite(mu_model):
            predicted_next_pct = round(r_hat * 100, 4)
            mu_cone = float(np.clip(mu_model, mu - 2 * sigma, mu + 2 * sigma))
            drift_source = "model"
    except Exception:
        logger.warning("Predicción del modelo no disponible; deriva histórica", exc_info=True)

    Z90 = 1.2815515655446004  # percentil 90 de la normal estándar

    cone_days = list(range(1, horizon + 1))
    p10_prices = []
    p50_prices = []
    p90_prices = []

    for d in cone_days:
        center = (mu_cone - sigma ** 2 / 2) * d
        spread = Z90 * sigma * np.sqrt(d)
        p10_prices.append(round(float(last_price * np.exp(center - spread)), 4))
        p50_prices.append(round(float(last_price * np.exp(center)), 4))
        p90_prices.append(round(float(last_price * np.exp(center + spread)), 4))

    ma_window = _optimal_ma_window(close)

    daily_changes = returns.values * 100
    benchmark = {
        "mean_daily_change_pct": round(float(np.mean(daily_changes)), 4),
        "std_daily_change_pct": round(float(np.std(daily_changes)), 4),
        "p10_daily_change_pct": round(float(np.percentile(daily_changes, 10)), 4),
        "p90_daily_change_pct": round(float(np.percentile(daily_changes, 90)), 4),
        "max_daily_gain_pct": round(float(np.max(daily_changes)), 4),
        "max_daily_loss_pct": round(float(np.min(daily_changes)), 4),
    }

    return {
        "last_price": round(float(last_price), 4),
        "horizon_days": horizon,
        "cone": {
            "days": cone_days,
            "p10": p10_prices,
            "p50": p50_prices,
            "p90": p90_prices,
        },
        "moving_average": {
            "window": ma_window,
            "values": _compute_ma(close, ma_window),
        },
        "benchmark": benchmark,
        "model_stats": {
            "training_samples": len(X),
            "features": list(X.columns),
            "mape_cv": round(float(np.mean(mape_scores)), 2) if mape_scores else None,
            "annualized_volatility_pct": round(float(historical_vol * np.sqrt(252) * 100), 2),
            "predicted_next_day_return_pct": predicted_next_pct,
            "drift_source": drift_source,
        },
    }


def _build_features(returns: pd.Series) -> tuple[pd.DataFrame, pd.Series]:
    df = pd.DataFrame({"ret": returns})
    df["ret_lag1"] = df["ret"].shift(1)
    df["ret_lag2"] = df["ret"].shift(2)
    df["ret_lag3"] = df["ret"].shift(3)
    df["ret_lag5"] = df["ret"].shift(5)
    df["vol_5d"] = df["ret"].rolling(5).std()
    df["vol_20d"] = df["ret"].rolling(20).std()
    df["ma_5d"] = df["ret"].rolling(5).mean()
    df["ma_20d"] = df["ret"].rolling(20).mean()
    df = df.dropna()
    X = df.drop(columns=["ret"])
    y = df["ret"]
    return X, y


def _optimal_ma_window(close: pd.Series, candidates: list[int] | None = None) -> int:
    if candidates is None:
        candidates = [2, 5, 10, 20, 50]

    best_window = 5
    best_mape = float("inf")

    for w in candidates:
        if w >= len(close):
            continue
        ma = close.rolling(w).mean().dropna()
        actual = close.iloc[w - 1:]
        if len(actual) != len(ma):
            actual = actual.iloc[-len(ma):]
        mask = actual != 0
        if not mask.any():
            continue
        mape = float(np.mean(np.abs((actual[mask] - ma[mask]) / actual[mask])))
        if mape < best_mape:
            best_mape = mape
            best_window = w

    return best_window


def _compute_ma(close: pd.Series, window: int) -> list[dict]:
    ma = close.rolling(window).mean().dropna()
    last_30 = ma.tail(30)
    return [{"date": d.strftime("%Y-%m-%d"), "value": round(float(v), 4)} for d, v in last_30.items()]
