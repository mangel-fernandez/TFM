# progress/ — Trazas operativas en disco (anti-teléfono)

Los subagentes **persisten informes aquí** y devuelven al Orquestador **una sola línea** con la ruta del fichero. El contenido no circula por chat.

**Plantillas canónicas:** `.harness/templates/proyecto/` — ver `templates/proyecto/README.md`.

## Convención de ficheros

| Fichero | Plantilla | Agente | Contenido |
|---|---|---|---|
| `current.md` | `progress-current.md.template` | Orquestador / todos | Plan vivo, bitácora, bloqueos |
| `history.md` | `progress-history-entry.md.template` (entradas) | Orquestador | Resumen append-only al cerrar |
| `pre_action_{name}.md` | `pre-action-plan.md.template` | Orquestador | STOP pre-acción LARGE |
| `gate{N}_{name}.md` | `gate-decision.md.template` | Orquestador | Decisión humana en Gate |
| `stack_analysis.md` | `stack-analysis.md.template` | tech-analyst | Informe GATE 0 |
| `design_{name}.md` | `technical-design.md.template` | architect (vía Orquestador) | Diseño pre-implementación |
| `plan_{name}.md` | `plan-test-mapping.md.template` | qa-engineer | Mapeo R-nnn ↔ test (GATE 1.5) |
| `escalate_{name}.md` | `escalate-scope.md.template` | developer / qa / Orquestador | Fuera de alcance |
| `spec_{name}.md` | `report-spec-blocked.md.template` | spec-architect | Ambigüedades, preguntas |
| `qa_{name}.md` | `report-qa.md.template` | qa-engineer | Tabla R-nnn ↔ test, rojo válido |
| `impl_{name}.md` | `report-impl.md.template` | developer | Mapa R-nnn → test, ficheros tocados |
| `review_{name}.md` | `report-review.md.template` | reviewer | Veredicto + CHECKPOINTS C1–C6 |
| `security_{name}.md` | `report-security.md.template` | security-auditor | Severidades + PASS/FAIL |
| `refactor_{name}.md` | `report-refactor.md.template` | code-auditor | Cambios de forma |
| `coverage_{name}.md` | `report-coverage.md.template` | tester | Cobertura legacy (sin Spec nueva) |
| `small_{slug}.md` | `report-small-task.md.template` | Orquestador / developer | Tarea SMALL sin features.json |

`{name}` = campo `name` de la feature en `features.json` (slug).

## Respuesta en chat (una línea)

```
spec_ready -> docs/specs/<name>.md
plan_tests -> progress/plan_<name>.md
design -> progress/design_<name>.md
stack_proposed -> stack-tecnico.md
rojo_valido -> progress/qa_<name>.md
verde -> progress/impl_<name>.md
PASS -> progress/review_<name>.md
FAIL -> progress/review_<name>.md
INDEFINIDO -> progress/spec_<name>.md
blocked -> progress/spec_<name>.md
```

## Sincronización con el harness

| Artefacto proyecto | Artefacto harness |
|---|---|
| `features.json` → `status` | `workspace_state.md` → fase, `gate_pending`, `feature_id` |
| `progress/current.md` | Narrativa de sesión (complementa workspace_state) |
| Informes `progress/*_{name}.md` | Evidencia para GATE 2 y `verify_traceability.md` |

Ver `CHECKPOINTS.md` y skill `project_ops.md`.
