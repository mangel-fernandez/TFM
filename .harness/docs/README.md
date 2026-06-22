# docs/ — Documentación del harness

Artefactos visuales y de referencia sobre **cómo opera el harness** (no del producto en `proyecto/`).

| Recurso | Descripción |
|---|---|
| `architecture/harness-agentes-infografia.png` | **Infografía póster** (fuente: `harness-agentes-infografia.html`): capas, 11 agentes, pipeline, aprendizaje |
| `architecture/harness-agentes-flujos.png` | **Diagrama de flujo** (fuente: `harness-agentes-flujos.mmd`): pipeline detallado con sub-ciclos, Gates y decisiones |
| `architecture/harness-agentes-plantilla.png` | **Ejemplo visual de referencia** (autor: humano) — plantilla estilo póster; no es fuente regenerable |

### Contenido del diagrama (referencia rápida)

| Elemento | Qué muestra |
|---|---|
| Capas | `.harness/` (orquestación) vs `proyecto/` (producto + operativa) |
| Spec BDD | Ruta canónica `proyecto/docs/specs/{name}.md` (dominio `spec-architect`) |
| Clasificación | SMALL (stack §7 · test existente · sin test → LARGE) vs LARGE (pipeline completo) |
| Gates | 0 Stack (+ Tanda B §2) · 1 Spec · **1.5 Plan tests (opcional, 5+ R-nnn)** · 2 Implementación |
| Fase B | **qa-engineer ROJO → developer VERDE** (por R-nnn) → **code-auditor REFACTOR** → reviewer → **12c security_scan** → doble puerta |
| Doble puerta | reviewer PASS → **12c** verify_security.py → `security_applies` → security-auditor PASS (o omisión en features.json) |
| Sub-ciclos | **12c** scan · 12b FAIL · 13b CRIT/ALTA · INDEFINIDO → Re-GATE 1 · Security Spec ambigua → spec-architect (≠ 13b) |
| Bloqueos | 2-strikes → `blocked` + STOP; reanudación vía `project_ops.md` / `orchestrator.md` |
| GATE 2 rechazo | Paso 18: `in_progress` + retrabajo según causa |
| Informes | `progress/review_*`, `progress/security_*`, `progress/plan_*`, etc. |
| Verify | `infra/verify` paso 6 Tanda B + sync C3 (`features.json` ↔ `workspace_state`) |
| Seguridad Tanda B | Escaneos §2 + `security_applies` + informe PASS u omisión documentada |

Documentación detallada:

| Fichero | Rol |
|---|---|
| `../agents.md` | Manifiesto + diagrama ASCII |
| `../pipelines/feature-dev.md` | Pipeline paso a paso (fuente de verdad del flujo) |
| `../subagents/README.md` | Tabla de subagentes y Gates |
| `../subagents/agent-bindings.md` | Mapa agente → skills |

**Regla:** la documentación del **producto** (Specs BDD, APIs, guías de módulo) vive en `proyecto/docs/`. Esta carpeta es solo harness.

*Última revisión diagrama: 2026-06-22 (12c security_scan · Tanda B en diagramas)*

**Regenerar assets:** desde `.harness/docs/architecture/`:
- Infografía póster: `npm run infografia` (fuente `harness-agentes-infografia.html`)
- Diagrama flujo PNG: `npm install` (una vez) → `npm run diagram` (fuente `harness-agentes-flujos.mmd`)
- Ambos: `npm run diagrams`
