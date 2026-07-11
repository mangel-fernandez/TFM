# Informe de revisión — F-043 quant-metrics-upgrade

---
feature_id: F-043
rnn_ids: all (R-001 … R-005)
evaluator: reviewer
verdict: PASS
spec_file: proyecto/docs/specs/quant-metrics-upgrade.md
---

> Plantilla: `templates/proyecto/report-review.md.template` · Fecha: 2026-07-11

## Evidencia

- run-tests.md: **PASS** — backend 162 passed + 1 xfailed (11 tests F-043 nuevos); frontend 195 passed + 2 skipped (tipos api.ts sin UI).
- lint-format.md: **PASS** — ruff limpio; tsc limpio.
- Trazabilidad R-nnn: **OK** — los 5 R-nnn tienen tests con su ID en el nombre; cada «Entonces» de la Spec tiene assert (√t por ratio de anchuras, monotonía p10≤p50≤p90, contrato intacto, clamp, degradación, fallback FRED, caché, null-cases, valores exactos de concentración).

## Contraste Spec ↔ implementación

| R-nnn | Cumplimiento |
|---|---|
| R-001 | ✔ Fórmula GBM exacta de la Spec; contrato `cone` intacto; σ=0 sin NaN |
| R-002 | ✔ `r̂` del modelo como deriva, clamp ±2σ, degradación a histórica, campos en `model_stats` con defaults retrocompatibles |
| R-003 | ✔ DGS3MO decimal, caché 24h (1 llamada verificada por contador), fallback 0.05 ante key ausente/fallo/valores "." — sin 5xx |
| R-004 | ✔ Sortino con downside deviation anualizada (null sin días negativos), VaR 95 = percentil 5; campos opcionales |
| R-005 | ✔ Módulo único; redondeos preservados en call sites; valores idénticos (regresión verde) |

Hallazgos **Importante**: ninguno. **Sugerencia** (backlog, no bloquea): el leakage leve en `_build_features` (documentado por developer como fuera de scope por Spec) infla el MAPE informativo — candidato a mejora futura del modelo.

## Checkpoints (CHECKPOINTS.md)

- C1 estructura operativa: [x] (verify secciones 1–3 OK)
- C2 backlog coherente: [x] (F-043 única activa, spec_path válido)
- C3 sincronización harness↔proyecto: [x] (feature_id/gate alineados en verify §4)
- C4 SDD+TDD R-nnn: [x] (mapa completo en `impl_quant-metrics-upgrade.md`; sin huérfanos)
- C5 verificación ejecutable: [x] (suites verdes; Tanda B en verify paso 6; security según criterio abajo)
- C6 cierre de sesión: [ ] (pendiente de GATE 2)

## Acción recomendada en pipeline

PASS → paso 12c (Tanda B) → paso 13: `security_applies` = **true** por criterio «integración con servicio externo con credenciales» (FRED_API_KEY) → security-auditor → GATE 2.
