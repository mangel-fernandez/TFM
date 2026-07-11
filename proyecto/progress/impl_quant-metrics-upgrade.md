# Informe de implementación — F-043 quant-metrics-upgrade

> Agente: developer (modo `unified-tdd` — rojo y verde por R-nnn en la misma iteración, `rules/sdd_tdd_workflow.md` §4)
> Fecha: 2026-07-11 · Spec: `docs/specs/quant-metrics-upgrade.md`
> Acumulativo por R-nnn.

## R-001 — Cono con escalado √t (GBM)

- **Rojo:** `test_R001_cone_width_scales_with_sqrt_t` falló contra el código actual (ratio de anchuras ≫ 2 por composición exponencial de percentiles). `test_R001_zero_volatility_collapses_bands` pasaba ya (caso límite documentado como no-regresión en el plan GATE 1.5).
- **Verde:** `quant/dispersion_model.py` — cono `p_q(d) = S0·exp((μ−σ²/2)·d + z_q·σ·√d)` sobre log-retornos (Z90 = 1.28155…); eliminada la composición `(1+p10)^d`.
- Tests: `test_quant_metrics_upgrade.py::test_R001_*` (2).

## R-002 — Predicción XGBoost como deriva del centro

- **Rojo:** 3 tests fallaron por campos inexistentes (`predicted_next_day_return_pct`, `drift_source`).
- **Verde:** fila de features del día siguiente construida desde la cola de retornos (misma convención de ventanas que `_build_features`); `r̂` convertida a deriva log (`log1p`), **clamp a μ_hist ± 2σ**; degradación a deriva histórica si la predicción no es finita o `r̂ ≤ −1` (drift_source = "historical"), con try/except sobre la inferencia. `ModelStats` (schemas/quant.py) gana ambos campos con defaults retrocompatibles. Disclaimer de `/quant/dispersion` actualizado al método real.
- Tests: `test_R002_*` (3, incl. stub de XGBRegressor vía monkeypatch).
- **Limitación conocida (fuera de scope por Spec — "el entrenamiento se conserva"):** las features `vol_5d`/`ma_5d`… de `_build_features` incluyen el retorno del propio día objetivo (leakage leve que infla el MAPE CV del `model_stats`); documentado para posible feature futura.

## R-003 — Risk-free rate real desde FRED

- **Rojo:** 3 tests fallaron (módulo `services/macro_service.py` inexistente, campo `risk_free_rate` ausente).
- **Verde:** `services/macro_service.py` nuevo — serie DGS3MO, primera observación con `value != "."` de las 7 últimas, decimal (5.25→0.0525), `TTLCache(ttl=86400)`, timeout 10s; sin key / error / sin dato → fallback 0.05 sin cachear (reintento natural). `portfolio_service` usa `get_risk_free_rate()`; `PortfolioResponse.risk_free_rate` expone la rf usada. Limpieza de `_rf_cache` añadida al fixture de conftest.
- Tests: `test_R003_*` (3: rf real end-to-end por el endpoint, fallback ante fallo, caché con contador).

## R-004 — Sortino y VaR 95%

- **Rojo:** `test_R004_sortino_and_var_present` falló (campos a None); el caso null pasaba por defaults (esperado en plan).
- **Verde:** en `portfolio_service`: `sortino = (annualized_return − rf) / downside_dev` con downside deviation anualizada de retornos negativos (None si no hay días negativos o desviación 0); `var_95 = percentil 5` del retorno diario de cartera. Campos opcionales en `PortfolioResponse` y espejo en `lib/api.ts` (tipos, sin UI).
- Tests: `test_R004_*` (2).

## R-005 — Módulo compartido de concentración

- **Rojo:** `ModuleNotFoundError: quant.concentration`.
- **Verde:** `quant/concentration.py` — `concentration_metrics(weights)` función pura; `portfolio_service` y `risk_service` delegan (el redondeo se mantiene en cada call site para preservar salidas exactas). Red de regresión: tests existentes de concentración de ambos servicios en verde.
- Tests: `test_R005_concentration_module_values` (1) + suite existente.

## Mapa R-nnn → test

| R-nnn | Tests (todos en `tests/backend/test_quant_metrics_upgrade.py`) |
|---|---|
| R-001 | `test_R001_cone_width_scales_with_sqrt_t`, `test_R001_zero_volatility_collapses_bands` |
| R-002 | `test_R002_model_stats_expose_drift_fields`, `test_R002_degrades_to_historical_on_nan_prediction`, `test_R002_extreme_prediction_is_clamped` |
| R-003 | `test_R003_sharpe_uses_fred_rate`, `test_R003_fred_failure_falls_back_to_5pct`, `test_R003_fred_rate_cached_24h` |
| R-004 | `test_R004_sortino_and_var_present`, `test_R004_sortino_null_without_downside` |
| R-005 | `test_R005_concentration_module_values` |

## Estado de la suite

- Backend: **162 passed + 1 xfailed** (151 previos + 11 nuevos) · ruff limpio
- Frontend: **195 passed + 2 skipped** · tsc limpio (solo tipos en api.ts)
- 2-strikes activado: No (0 strikes en todos los ciclos)

## Ficheros tocados

`quant/dispersion_model.py`, `quant/concentration.py` (nuevo), `services/macro_service.py` (nuevo), `services/portfolio_service.py`, `services/risk_service.py`, `schemas/quant.py`, `schemas/portfolio.py`, `api/quant.py` (disclaimer), `lib/api.ts` (tipos), `tests/backend/test_quant_metrics_upgrade.py` (nuevo), `tests/backend/conftest.py`.
