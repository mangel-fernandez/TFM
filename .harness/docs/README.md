# docs/ — Documentación del harness

Artefactos visuales y de referencia sobre **cómo opera el harness** (no del producto en `proyecto/`).

| Recurso | Descripción |
|---|---|
| `architecture/harness-agentes-flujos.png` | Diagrama maestro (fuente: `architecture/harness-agentes-flujos.mmd`): capas, 11 agentes, pipeline Gates 0/1/1.5/2, TDD por R-nnn, doble puerta con sub-ciclos 12b/13b, 2-strikes → blocked, invocación centralizada |

### Contenido del diagrama (referencia rápida)

| Elemento | Qué muestra |
|---|---|
| Capas | `.harness/` (orquestación) vs `proyecto/` (producto + operativa) |
| Clasificación | SMALL (Orquestador directo) vs LARGE (pipeline completo) |
| Gates | 0 Stack · 1 Spec · **1.5 Plan tests (opcional, 5+ R-nnn)** · 2 Implementación |
| Fase B | **qa-engineer ROJO → developer VERDE** (por R-nnn) → **code-auditor REFACTOR** → doble puerta (12b/13b) |
| Bloqueos | 2-strikes → `blocked` + STOP; reanudación vía `project_ops.md` / `orchestrator.md` |
| GATE 2 rechazo | Paso 18: `in_progress` + retrabajo según causa |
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

*Última revisión diagrama: 2026-06-22 (Tanda E: mini-GATE 0 transversal, C1-C6, FAIL anti-teléfono)*

**Regenerar PNG:** desde `.harness/docs/architecture/`:
- `npm install` (una vez) → `npm run diagram`
- o: `npx -p @mermaid-js/mermaid-cli mmdc -i harness-agentes-flujos.mmd -o harness-agentes-flujos.png -w 2800 -H 3600 -b white`
