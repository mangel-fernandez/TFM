# Plan de tests — feature quant-metrics-upgrade (GATE 1.5)

> Agente: qa-engineer · Fecha: 2026-07-11
> Plantilla: `.harness/templates/proyecto/plan-test-mapping.md.template`
> Chat: `plan_tests -> progress/plan_quant-metrics-upgrade.md`
> **No escribe tests** — solo mapeo Spec ↔ tests. Espera aprobación humana.

## Spec de referencia

- Ruta: `docs/specs/quant-metrics-upgrade.md`
- Escenarios: 5 (R-001 … R-005)

## Mapeo R-nnn → test

Todos en un fichero nuevo `tests/backend/test_quant_metrics_upgrade.py` (el ID R-nnn va en el nombre de cada test — checklist de trazabilidad C4).

| R-nnn | Nombre test propuesto | Asserts (por «Entonces») | Fallo rojo esperado |
|---|---|---|---|
| R-001 | `test_R001_cone_width_scales_with_sqrt_t` | Con serie sintética de σ conocida: anchura relativa `(p90−p10)/p50` en día 4k ≈ 2× la del día k (rtol 8%); `p10≤p50≤p90` en todos los días; claves del contrato `cone` intactas | AssertionError: hoy la anchura crece exponencialmente (composición de percentiles), ratio ≫ 2 |
| R-001 | `test_R001_zero_volatility_collapses_bands` | Precios constantes → las 3 bandas ≈ last_price en todo el horizonte; sin NaN/inf en ninguna lista | Puede pasar en verde con el código actual — se documenta como test de no-regresión del caso límite (el rojo del R-001 lo da el test de √t) |
| R-002 | `test_R002_model_stats_expose_drift_fields` | `model_stats.predicted_next_day_return_pct` presente (float o null) y `drift_source` ∈ {"model", "historical"} | KeyError / ValidationError: los campos no existen en `ModelStats` |
| R-002 | `test_R002_degrades_to_historical_on_nan_prediction` | Con `XGBRegressor.predict` parcheado a NaN: la petición no falla, `drift_source == "historical"`, cono finito | AttributeError/KeyError: no hay lógica de degradación ni campo |
| R-002 | `test_R002_extreme_prediction_is_clamped` | Con predict parcheado a +10σ: `p50(1)/S0 ≤ exp(μ_hist + 2σ + ε)` — la deriva queda acotada | AssertionError: sin clamp, el centro se dispara |
| R-003 | `test_R003_sharpe_uses_fred_rate` | Con FRED mockeado devolviendo 4.0: `risk_free_rate == 0.04` en la respuesta de `/portfolio/analyze` y Sharpe recalculado coherente con rf=0.04 | KeyError: `risk_free_rate` no existe en `PortfolioResponse` |
| R-003 | `test_R003_fred_failure_falls_back_to_5pct` | Con el fetch de FRED lanzando excepción: la respuesta llega con `risk_free_rate == 0.05` (sin 5xx) | KeyError: campo inexistente |
| R-003 | `test_R003_fred_rate_cached_24h` | Dos análisis seguidos → una sola llamada HTTP a FRED (mock con contador) | AssertionError: sin caché, 2 llamadas (o KeyError previo) |
| R-004 | `test_R004_sortino_and_var_present` | Con serie sintética con retornos mixtos: `sortino_ratio` float y `var_95 < 0` (percentil 5 de retornos diarios) | KeyError: campos inexistentes |
| R-004 | `test_R004_sortino_null_without_downside` | Con serie estrictamente alcista: `sortino_ratio is None`, la respuesta no falla | KeyError: campo inexistente |
| R-005 | `test_R005_concentration_module_values` | `concentration_metrics(np.array([0.7,0.2,0.1]))` → `hhi == 0.54`, `top_holding_pct == 70.0`, `top3_pct == 100.0` | ModuleNotFoundError: `quant/concentration.py` no existe |
| R-005 | *(red de regresión)* tests existentes `test_portfolio_concentration_metrics` y suite de risk | Mismos valores tras el refactor — ya existen, no se escriben nuevos | — (deben seguir verdes) |

## Fixtures / helpers necesarios

- `_make_trending_candles(mu, sigma, n)`: generador de velas sintéticas con deriva/volatilidad controladas (semilla fija) — reutiliza el patrón `_make_candles` de `test_portfolio.py`.
- Mock de FRED: `patch("services.macro_service._fetch_dgs3mo")` o del cliente httpx del servicio nuevo, con contador de llamadas.
- Los tests de dispersión llaman a `compute_dispersion` directamente (unidad, sin HTTP) salvo los de contrato de respuesta, que usan `async_client` + `patch("api.quant.get_price_series")` (patrón ya existente en `test_quant.py`).
- Fixture de limpieza de la caché de FRED en `conftest.py` (mismo patrón que `_clear_market_caches`).

## Escenarios ambiguos

- Ninguno. Única decisión numérica delegada al test: tolerancia rtol 8% en el ratio √t (ruido de μ≠0 en series sintéticas cortas).

## Veredicto qa-engineer

**LISTO_PARA_GATE_1_5** — pendiente aprobación humana.
