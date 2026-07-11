"""Tests F-043 — quant-metrics-upgrade.

Spec: proyecto/docs/specs/quant-metrics-upgrade.md
Plan: proyecto/progress/plan_quant-metrics-upgrade.md (GATE 1.5)

Convención: cada test lleva su ID R-nnn en el nombre (trazabilidad C4).
"""
import time
from unittest.mock import AsyncMock, MagicMock, patch

import numpy as np
import pytest

from quant.dispersion_model import compute_dispersion


def _make_candles(prices: list[float]) -> dict:
    now = int(time.time())
    n = len(prices)
    return {
        "s": "ok",
        "t": [now - 86400 * (n - i) for i in range(n)],
        "o": prices, "h": [p * 1.02 for p in prices],
        "l": [p * 0.98 for p in prices], "c": prices,
        "v": [1_000_000] * n,
    }


MOCK_PROFILE = {"ticker": "TEST", "name": "Test Corp", "finnhubIndustry": "Technology", "currency": "USD"}
HOLDINGS = [{"ticker": "AAPL", "weight": 0.6}, {"ticker": "MSFT", "weight": 0.4}]


def _make_price_series(mu: float, sigma: float, n: int = 250, seed: int = 42,
                       start: float = 100.0) -> dict[str, float]:
    """Serie sintética de precios con deriva/volatilidad diarias controladas
    (log-retornos gaussianos, semilla fija). Mismo formato {fecha: cierre}
    que devuelve get_price_series."""
    rng = np.random.default_rng(seed)
    log_rets = rng.normal(mu, sigma, n)
    prices = start * np.exp(np.cumsum(log_rets))
    dates = np.datetime64("2025-01-01") + np.arange(n).astype("timedelta64[D]")
    return {str(d): float(p) for d, p in zip(dates, prices)}


# ── R-001 — Cono con escalado √t (GBM) ──────────────────────────────────

def test_R001_cone_width_scales_with_sqrt_t():
    """La anchura relativa del cono (p90−p10)/p50 debe crecer con √d: en el
    día 4k es ≈ 2× la del día k. La composición de percentiles actual crece
    de forma exponencial y rompe esta propiedad."""
    prices = _make_price_series(mu=0.0004, sigma=0.02)
    result = compute_dispersion(prices, horizon=30)

    cone = result["cone"]
    days = cone["days"]
    widths = {
        d: (p90 - p10) / p50
        for d, p10, p50, p90 in zip(days, cone["p10"], cone["p50"], cone["p90"])
    }

    for k in (2, 5, 7):
        ratio = widths[4 * k] / widths[k]
        assert ratio == pytest.approx(2.0, rel=0.08), (
            f"anchura(4·{k})/anchura({k}) = {ratio:.3f}, esperado ≈ 2 (escalado √t)"
        )

    # p10 ≤ p50 ≤ p90 en todos los días del horizonte
    for p10, p50, p90 in zip(cone["p10"], cone["p50"], cone["p90"]):
        assert p10 <= p50 <= p90

    # El contrato del cono no cambia
    assert set(cone.keys()) == {"days", "p10", "p50", "p90"}
    assert len(cone["days"]) == 30


# ── R-002 — Predicción XGBoost como deriva del centro ───────────────────

class _StubModel:
    """Sustituto de XGBRegressor con predicción controlada por test."""

    prediction: float = 0.0

    def __init__(self, **kwargs):
        pass

    def fit(self, X, y):
        return self

    def predict(self, X):
        return np.full(len(X), self.prediction)


def test_R002_model_stats_expose_drift_fields():
    """model_stats expone la predicción del día siguiente y la fuente de la
    deriva usada por el cono."""
    prices = _make_price_series(mu=0.0004, sigma=0.02)
    result = compute_dispersion(prices, horizon=10)

    stats = result["model_stats"]
    assert "predicted_next_day_return_pct" in stats
    assert stats["drift_source"] in ("model", "historical")


def test_R002_degrades_to_historical_on_nan_prediction(monkeypatch):
    """Predicción no finita → deriva histórica, sin fallo y cono finito."""
    _StubModel.prediction = float("nan")
    monkeypatch.setattr("quant.dispersion_model.XGBRegressor", _StubModel)

    prices = _make_price_series(mu=0.0004, sigma=0.02)
    result = compute_dispersion(prices, horizon=10)

    assert result["model_stats"]["drift_source"] == "historical"
    assert result["model_stats"]["predicted_next_day_return_pct"] is None
    for key in ("p10", "p50", "p90"):
        assert all(np.isfinite(v) for v in result["cone"][key])


def test_R002_extreme_prediction_is_clamped(monkeypatch):
    """Una predicción desbocada (+50% diario) no puede inclinar el centro
    del cono más allá de μ_hist + 2σ."""
    _StubModel.prediction = 0.5
    monkeypatch.setattr("quant.dispersion_model.XGBRegressor", _StubModel)

    prices = _make_price_series(mu=0.0004, sigma=0.02)
    closes = np.array(list(prices.values()))
    log_rets = np.diff(np.log(closes))
    mu_hist, sigma = float(log_rets.mean()), float(log_rets.std())

    result = compute_dispersion(prices, horizon=10)

    assert result["model_stats"]["drift_source"] == "model"
    last_price = result["last_price"]
    p50_day1 = result["cone"]["p50"][0]
    upper_bound = last_price * np.exp(mu_hist + 2 * sigma)
    assert p50_day1 <= upper_bound * (1 + 1e-6), (
        f"p50(1)={p50_day1} supera el tope de deriva {upper_bound}"
    )


def test_R001_zero_volatility_collapses_bands():
    """Precios constantes (σ=0): las tres bandas colapsan sobre el último
    precio, sin NaN ni infinitos."""
    prices = {
        str(np.datetime64("2025-01-01") + np.timedelta64(i, "D")): 50.0
        for i in range(250)
    }
    result = compute_dispersion(prices, horizon=30)

    cone = result["cone"]
    for key in ("p10", "p50", "p90"):
        values = cone[key]
        assert all(np.isfinite(v) for v in values)
        assert all(v == pytest.approx(50.0, rel=1e-6) for v in values)


# ── R-003 — Risk-free rate real desde FRED ───────────────────────────────

_MIXED_PRICES = [100 + i * 0.4 + (8 if i % 7 == 0 else -3) for i in range(252)]


@pytest.mark.asyncio
async def test_R003_sharpe_uses_fred_rate(async_client):
    """Con FRED devolviendo 4.0 (%), el análisis usa rf=0.04 y lo expone."""
    settings = MagicMock(fred_api_key="test-key")
    with patch("services.asset_service.fh.profile", new_callable=AsyncMock, return_value=MOCK_PROFILE), \
         patch("services.asset_service.fh.candles", new_callable=AsyncMock, return_value=_make_candles(_MIXED_PRICES)), \
         patch("services.macro_service.get_settings", return_value=settings), \
         patch("services.macro_service._fetch_dgs3mo", new_callable=AsyncMock, return_value=0.04):
        response = await async_client.post("/api/v1/portfolio/analyze", json={"holdings": HOLDINGS})

    assert response.status_code == 200
    data = response.json()
    assert data["risk_free_rate"] == pytest.approx(0.04)
    # Coherencia: sharpe recalculado con rf=0.04
    expected = (data["annualized_return"] - 0.04) / data["annualized_volatility"]
    assert data["sharpe_ratio"] == pytest.approx(expected, rel=1e-6)


@pytest.mark.asyncio
async def test_R003_fred_failure_falls_back_to_5pct(async_client):
    """FRED caído → rf=0.05 (comportamiento actual), sin 5xx."""
    settings = MagicMock(fred_api_key="test-key")
    with patch("services.asset_service.fh.profile", new_callable=AsyncMock, return_value=MOCK_PROFILE), \
         patch("services.asset_service.fh.candles", new_callable=AsyncMock, return_value=_make_candles(_MIXED_PRICES)), \
         patch("services.macro_service.get_settings", return_value=settings), \
         patch("services.macro_service._fetch_dgs3mo", new_callable=AsyncMock, side_effect=RuntimeError("FRED caído")):
        response = await async_client.post("/api/v1/portfolio/analyze", json={"holdings": HOLDINGS})

    assert response.status_code == 200
    assert response.json()["risk_free_rate"] == pytest.approx(0.05)


@pytest.mark.asyncio
async def test_R003_fred_rate_cached_24h():
    """Dos consultas seguidas → una sola llamada a FRED (caché 24h)."""
    from services.macro_service import get_risk_free_rate

    settings = MagicMock(fred_api_key="test-key")
    fetch = AsyncMock(return_value=0.0425)
    with patch("services.macro_service.get_settings", return_value=settings), \
         patch("services.macro_service._fetch_dgs3mo", fetch):
        first = await get_risk_free_rate()
        second = await get_risk_free_rate()

    assert first == second == pytest.approx(0.0425)
    assert fetch.await_count == 1


# ── R-004 — Sortino y VaR 95% histórico ──────────────────────────────────

@pytest.mark.asyncio
async def test_R004_sortino_and_var_present(async_client):
    """Con retornos mixtos: sortino_ratio es float y var_95 < 0 (percentil 5
    de los retornos diarios de la cartera)."""
    with patch("services.asset_service.fh.profile", new_callable=AsyncMock, return_value=MOCK_PROFILE), \
         patch("services.asset_service.fh.candles", new_callable=AsyncMock, return_value=_make_candles(_MIXED_PRICES)):
        response = await async_client.post("/api/v1/portfolio/analyze", json={"holdings": HOLDINGS})

    assert response.status_code == 200
    data = response.json()
    assert isinstance(data["sortino_ratio"], float)
    assert data["var_95"] < 0


@pytest.mark.asyncio
async def test_R004_sortino_null_without_downside(async_client):
    """Serie estrictamente alcista (sin días negativos): sortino_ratio es
    null y la respuesta no falla."""
    rising = [100 * (1.001 ** i) for i in range(252)]
    with patch("services.asset_service.fh.profile", new_callable=AsyncMock, return_value=MOCK_PROFILE), \
         patch("services.asset_service.fh.candles", new_callable=AsyncMock, return_value=_make_candles(rising)):
        response = await async_client.post("/api/v1/portfolio/analyze", json={"holdings": HOLDINGS})

    assert response.status_code == 200
    data = response.json()
    assert data["sortino_ratio"] is None
    assert data["sharpe_ratio"] is not None


# ── R-005 — Módulo compartido de concentración ───────────────────────────

def test_R005_concentration_module_values():
    """concentration_metrics devuelve HHI y tops exactos para pesos 70/20/10;
    los dos servicios (portfolio y risk) delegan en esta única implementación
    (la red de regresión son sus tests existentes)."""
    from quant.concentration import concentration_metrics

    metrics = concentration_metrics(np.array([0.7, 0.2, 0.1]))

    assert metrics["hhi"] == pytest.approx(0.54)
    assert metrics["top_holding_pct"] == pytest.approx(70.0)
    assert metrics["top3_pct"] == pytest.approx(100.0)


@pytest.mark.asyncio
async def test_R003_fred_error_logs_do_not_leak_key(caplog):
    """Seguridad (Tanda A, política §2.1): FRED lleva la api_key en la URL y
    las excepciones de httpx incluyen la URL completa — un fallo de FRED no
    debe filtrar la key a los logs."""
    import httpx

    from services.macro_service import get_risk_free_rate

    secret = "sk-super-secreta-123"
    settings = MagicMock(fred_api_key=secret)
    url = f"https://api.stlouisfed.org/fred/series/observations?api_key={secret}"
    exc = httpx.HTTPStatusError(
        f"Server error '500' for url '{url}'",
        request=httpx.Request("GET", url),
        response=httpx.Response(500, request=httpx.Request("GET", url)),
    )
    with patch("services.macro_service.get_settings", return_value=settings), \
         patch("services.macro_service._fetch_dgs3mo", new_callable=AsyncMock, side_effect=exc):
        rate = await get_risk_free_rate()

    assert rate == pytest.approx(0.05)
    assert secret not in caplog.text
