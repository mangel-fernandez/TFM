# Informe de seguridad — F-043 quant-metrics-upgrade

---
feature_id: F-043
rnn_ids: all
evaluator: security-auditor
verdict: PASS
spec_file: proyecto/docs/specs/quant-metrics-upgrade.md
---

> Fecha: 2026-07-11 · Criterio de invocación: «integración con servicio externo con credenciales o tokens» (FRED_API_KEY).

## Superficie revisada

| Superficie | Revisión | Resultado |
|---|---|---|
| FRED_API_KEY | Solo desde `core/config.py` (env var preexistente); nunca en código, tests (mocks usan valores falsos), respuestas ni Specs | ✔ |
| **Fuga de key en logs** | **HALLAZGO ALTA corregido en este pase:** FRED lleva la api_key como query param y las excepciones de httpx incluyen la URL completa — el `logger.warning(exc_info=True)` inicial la habría filtrado. Corregido: se loguea solo `type(e).__name__`. Test de regresión `test_R003_fred_error_logs_do_not_leak_key` (caplog, asserta que el secreto no aparece) | ✔ corregido + test |
| Transporte | HTTPS a `api.stlouisfed.org`; timeout explícito 10s (sin cuelgues de worker) | ✔ |
| Input externo | Respuesta de FRED parseada con conversión `float()` acotada a `value != "."`; sin eval/SQL/paths — sin superficie de inyección | ✔ |
| Datos expuestos | `risk_free_rate` es dato macro público; `predicted_next_day_return_pct`/`drift_source` derivados de precios públicos; sin PII | ✔ |
| Endpoints | Sin cambios de auth: `/portfolio/analyze` y `/quant/dispersion` siguen públicos con los límites existentes; sin campos controlados por usuario hacia el proveedor (serie DGS3MO fija) | ✔ |
| Dependencias | Ninguna nueva (httpx, cachetools, xgboost ya en stack §1) | ✔ |

## Severidades

- CRÍTICA: 0 · **ALTA: 1 (corregida en el pase, con test de regresión)** · MEDIA: 0 · BAJA: 0

## Veredicto

**PASS** — apto para GATE 2. Tanda B (secretos/deps/SAST) se re-ejecuta en verify paso 6.
