# Spec: Corrección estadística del modelo cuantitativo y métricas avanzadas

> Feature: `quant-metrics-upgrade` · `features.json` id F-043
> Plantilla: `.harness/templates/proyecto/spec-bdd.md.template`
> Estado: borrador → GATE 1

## Contexto

El cono de dispersión del Lab (`GET /quant/dispersion/{symbol}`) compone percentiles diarios de forma exponencial (`(1+p10)^d`), lo que equivale a asumir que el peor/mejor día se repite d veces seguidas: las bandas explotan de forma no realista con el horizonte. Además, el modelo XGBoost se entrena y valida (MAPE CV) pero **su predicción nunca alimenta la salida** — es decorativo. Por otro lado, el Sharpe usa una risk-free rate fija del 5% pese a existir `FRED_API_KEY` en configuración sin ningún consumidor, y las métricas de concentración (HHI, top-1, top-3) están duplicadas en dos servicios. Esta feature corrige la estadística, integra de verdad el ML, usa datos macro reales y consolida el código — sin cambiar ningún contrato de API existente (solo se añaden campos).

## Requerimientos

- **R-001:** El cono de dispersión escala con la raíz del tiempo (modelo browniano geométrico sobre log-retornos), no con composición de percentiles diarios.
- **R-002:** La predicción del XGBoost (retorno del día siguiente) se integra como deriva del centro del cono, acotada y con degradación a deriva histórica.
- **R-003:** El Sharpe del análisis de cartera usa la T-bill 3M real de FRED (con caché 24h y fallback al 5% actual).
- **R-004:** El análisis de cartera expone Sortino y VaR 95% histórico (solo contrato backend).
- **R-005:** Las métricas de concentración se calculan en un único módulo compartido, sin cambio de valores.

## Escenario: R-001 — Cono con escalado √t (GBM)

**Dado** una serie histórica válida (≥60 días) de un activo
**Cuando** se calcula la dispersión para un horizonte h
**Entonces**:
  - Cada banda se calcula como `p_q(d) = S0 · exp((μ − σ²/2)·d + z_q·σ·√d)` con μ, σ = media y desviación de los **log-retornos** diarios, y z = −1.2816 / 0 / +1.2816 para p10/p50/p90
  - La anchura relativa del cono `(p90−p10)/p50` crece proporcional a √d: en el día 4·k es ≈ 2× la del día k (tolerancia numérica)
  - Para todo día d: `p10(d) ≤ p50(d) ≤ p90(d)`
  - El contrato `cone {days, p10, p50, p90}` no cambia (solo cambian los valores)

**Dado** una serie con volatilidad ≈ 0 (precios constantes)
**Cuando** se calcula la dispersión
**Entonces** las tres bandas colapsan sobre el centro (sin NaN ni infinitos)

## Escenario: R-002 — Predicción XGBoost como deriva del centro

**Dado** el modelo XGBoost entrenado sobre las features de retornos (lags, volatilidad y medias móviles)
**Cuando** se construye el cono
**Entonces**:
  - El modelo predice el log-retorno del día siguiente `r̂` sobre la fila de features más reciente
  - La deriva μ usada por el cono es `r̂` **acotada al rango [μ_hist − 2σ, μ_hist + 2σ]** (un modelo desbocado no puede inclinar el cono fuera de lo estadísticamente plausible)
  - `model_stats` expone dos campos nuevos: `predicted_next_day_return_pct` (float | null) y `drift_source` ("model" | "historical")

**Dado** una predicción no finita (NaN/inf) o un fallo del modelo en inferencia
**Cuando** se construye el cono
**Entonces** la deriva degrada a la media histórica de log-retornos y `drift_source` = "historical" (la petición no falla)

## Escenario: R-003 — Risk-free rate real desde FRED

**Dado** `FRED_API_KEY` configurada y la serie DGS3MO (T-bill 3M) disponible
**Cuando** se ejecuta `POST /portfolio/analyze`
**Entonces**:
  - El Sharpe usa la última observación numérica de DGS3MO convertida a decimal (5.25 → 0.0525)
  - El valor se cachea 24h en memoria (una llamada a FRED al día como máximo)
  - La respuesta expone el campo nuevo `risk_free_rate` (decimal usado)

**Dado** FRED sin key, caído, o devolviendo solo valores faltantes (".")
**Cuando** se ejecuta el análisis
**Entonces** el Sharpe usa el fallback 0.05 (comportamiento actual) sin fallar ni bloquear la respuesta

## Escenario: R-004 — Sortino y VaR 95% histórico

**Dado** una cartera con datos históricos suficientes (mismas precondiciones que el Sharpe actual)
**Cuando** se ejecuta `POST /portfolio/analyze`
**Entonces**:
  - `sortino_ratio` = (retorno anualizado − rf) / downside deviation anualizada (desviación solo de retornos negativos, √252); null si no hay retornos negativos o downside = 0
  - `var_95` = percentil 5 de los retornos diarios de la cartera, expresado como decimal (p.ej. −0.021 = pérdida diaria del 2,1% no superada el 95% de los días); null si no computable
  - Ambos campos son **adiciones opcionales** a `PortfolioResponse` — ningún campo existente cambia

## Escenario: R-005 — Módulo compartido de concentración

**Dado** los servicios `portfolio_service.analyze_portfolio` y `risk_service.analyze_risk`
**Cuando** calculan HHI, top-holding % y top-3 %
**Entonces**:
  - Ambos delegan en una única función pura `quant/concentration.py::concentration_metrics(weights)`
  - Los valores devueltos son **idénticos** a los actuales para los mismos pesos (refactor sin cambio de comportamiento, verificado por los tests existentes de concentración)

## Notas de diseño

- `quant/dispersion_model.py`: sustituir el bucle de composición por la fórmula GBM; el entrenamiento, el CV (MAPE), `benchmark` y `moving_average` se conservan. `ModelStats` (schemas/quant.py) gana `predicted_next_day_return_pct: float | None` y `drift_source: str` — Pydantic los añade sin romper el frontend (el Lab consume `cone` y `model_stats.mape_cv`).
- Nuevo `services/macro_service.py`: `get_risk_free_rate()` con `TTLCache(ttl=86400)`; FRED `GET /fred/series/observations?series_id=DGS3MO&sort_order=desc&limit=7&file_type=json`, primera observación con `value != "."`. Reutiliza `httpx` y el patrón de fallo silencioso→fallback de los demás proveedores.
- `PortfolioResponse` (schemas/portfolio.py) gana `risk_free_rate`, `sortino_ratio`, `var_95` — todos `float | None = None`.
- `quant/concentration.py`: función pura sobre `np.ndarray` de pesos normalizados; los dos servicios la importan.
- El disclaimer de `/quant/dispersion` se actualiza para describir el método real (GBM + deriva del modelo), manteniendo el tono "no es predicción".

## Casos límite considerados

- Serie de precios constante (σ=0) → bandas colapsadas, sin NaN.
- Predicción del modelo NaN/inf o fuera de ±2σ → clamp o degradación a μ histórica.
- FRED devuelve "." (valor faltante) en las observaciones recientes → se busca la primera numérica; si ninguna, fallback.
- Cartera sin retornos negativos → `sortino_ratio` null, `var_95` puede ser ≥ 0.
- Pesos sin normalizar en la entrada → se normalizan antes de concentración (comportamiento actual).

## Fuera de alcance

- Cambios de UI: el Lab sigue consumiendo el mismo contrato del cono; mostrar `sortino_ratio`, `var_95` y `risk_free_rate` en el frontend será un SMALL posterior (requiere i18n por regla de dominio).
- Predicción multi-paso autoregresiva del XGBoost (iterar el modelo h días) — complejidad no justificada para el alcance académico.
- Persistencia/reentrenamiento programado de modelos.

## Implicaciones de seguridad (Tanda B — completar si auth, PII, pagos, infra o tokens)

| R-nnn | Superficie | Comportamiento / restricción esperada |
|---|---|---|
| R-003 | Token externo (FRED_API_KEY) | Solo vía variable de entorno ya existente en `core/config.py`; nunca en código, logs ni respuestas. El campo `risk_free_rate` expone el dato macro (público), jamás la key. |

*Resto: N/A — cálculo puro sobre datos de mercado públicos, sin auth ni PII.*
