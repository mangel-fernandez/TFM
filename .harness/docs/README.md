# docs/ — Documentación del harness

Artefactos visuales y de referencia sobre **cómo opera el harness** (no del producto en `proyecto/`).

| Recurso | Descripción |
|---|---|
| `architecture/harness-agentes-flujos.png` | Diagrama maestro: capas, 11 agentes, pipeline Gates 0/1/1.5/2, TDD por R-nnn, doble puerta, aprendizaje continuo |

### Contenido del diagrama (referencia rápida)

| Elemento | Qué muestra |
|---|---|
| Capas | `.harness/` (orquestación) vs `proyecto/` (producto + operativa) |
| Clasificación | SMALL (Orquestador directo) vs LARGE (pipeline completo) |
| Gates | 0 Stack · 1 Spec · **1.5 Plan tests (opcional, 5+ R-nnn)** · 2 Implementación |
| Fase B | **qa-engineer ROJO → developer VERDE** (por R-nnn) → **code-auditor REFACTOR** → doble puerta |
| Informes | `progress/review_*`, `progress/security_*`, `progress/plan_*`, etc. |
| Verify | `infra/verify` incluye sync C3 (`features.json` ↔ `workspace_state`) |

Documentación detallada:

| Fichero | Rol |
|---|---|
| `../agents.md` | Manifiesto + diagrama ASCII |
| `../pipelines/feature-dev.md` | Pipeline paso a paso (fuente de verdad del flujo) |
| `../subagents/README.md` | Tabla de subagentes y Gates |
| `../subagents/agent-bindings.md` | Mapa agente → skills |

**Regla:** la documentación del **producto** (Specs BDD, APIs, guías de módulo) vive en `proyecto/docs/`. Esta carpeta es solo harness.

*Última revisión diagrama: 2026-06-22 (GATE 1.5, dominios progress/, verify C3)*
