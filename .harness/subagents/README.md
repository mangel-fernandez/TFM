# subagents/ — Agentes especializados

Cada subagente tiene un rol único y delimitado. No se solapan a propósito.

## Subagentes disponibles

| Subagente | Rol | Dominio exclusivo (escritura) | Cuándo se invoca |
|---|---|---|---|
| `orchestrator.md` | Enruta, vigila pipeline, gestiona Gates y loops | `workspace_state.md`, `pending-learnings.md`, `features.json`, `progress/` operativo | Siempre activo |
| `tech-analyst.md` | Análisis y propuesta del stack técnico | `stack-tecnico.md`, `progress/stack_analysis.md` | Pre-Fase 0, mini-GATE 0 |
| `spec-architect.md` | Especificación de comportamiento BDD | `docs/specs/` en `proyecto/docs/` | Fase A — solo Orquestador |
| `architect.md` | Diseño técnico multi-módulo (descomposición estructural, flujos backend↔frontend) | — *(entrega a spec-architect; no persiste ficheros)* | Fase A, antes de GATE 1 |
| `frontend-designer.md` | Diseño de frontend (componentes, props, estados, data flow) | `progress/design_frontend_{name}.md` | Fase A, tras Spec y architect si aplica, antes de GATE 1 |
| `qa-engineer.md` | Derivar tests desde Spec (rojo, por R-nnn) | `tests/`, `progress/plan_*`, `progress/qa_*` | Fase B, tras GATE 1 / 1.5 |
| `developer.md` | Implementación mínima (verde, por R-nnn) | `src/`, `infra/`, `progress/impl_*`, `progress/escalate_*` | Fase B, tras rojo |
| `code-auditor.md` | Refactor manteniendo verde | `src/`, `infra/`, `progress/refactor_*` | Fase B paso 10; opcional pre-GATE 2 (Importante) |
| `reviewer.md` | Revisión funcional independiente | `progress/review_{name}.md` | Fase B, tras code-auditor |
| `security-auditor.md` | Revisión de seguridad | `progress/security_{name}.md` | Fase B, antes de GATE 2 si aplica |
| `tester.md` | Cobertura de código existente | `proyecto/tests/` *(sin Spec nueva)* | Fuera del pipeline SDD: código legacy sin Spec, tests de regresión/infraestructura, o hallazgo de `reviewer` sobre código sin cobertura. **No** para features nuevas (→ `qa-engineer`). |
| `database-reviewer.md` | Diseño, revisión y optimización BD | `progress/db_{name}.md` | Fase A (si hay esquema nuevo), Fase B (optimización), ad-hoc |
| `docs-writer.md` | Documentación técnica post-implementación | `proyecto/docs/`, docstrings, README módulo | Fase C |

**`proyecto/context.md`:** solo el humano escribe; todos los agentes leen.

Tabla detallada con prohibiciones: `pipelines/feature-dev.md` → «Subagentes y dominio exclusivo».

## Tres familias

**Orquestador** (`orchestrator.md`): agente principal, siempre activo. Clasifica tareas con `skills/classify_task.md`.

**Familia técnica** (`tech-analyst`): análisis del stack antes del pipeline.

**Familia SDD+TDD** (`spec-architect`, `architect`, `qa-engineer`, `developer`, `code-auditor`): cadena obligatoria del pipeline, **un R-nnn a la vez**.

**Familia UI** (`frontend-designer`): diseño de componentes, props, estados y data flow desde la Spec. Se invoca en Fase A tras la Spec, antes de GATE 1. Solo si la feature tiene impacto UI significativo.

**Familia de soporte** (`tester`, `reviewer`, `security-auditor`, `docs-writer`): consulta/revisión. `tester` no crea tests de negocio nuevo sin Spec — su dominio es cobertura de código **legacy ya existente** y tests de infraestructura/regresión fuera del pipeline SDD. Para features nuevas, usa siempre `qa-engineer`.

**Familia BD** (`database-reviewer`): diseño, revisión y optimización de base de datos. Usa `supabase.md` (PostgreSQL) u `oracle_plsql/` (Oracle) según el stack.

## Routing según clasificación

```
classify_task (multi-ruta)
  ├── HOTFIX  → pipelines/hotfix.md  (test repro → fix → deploy → docs post-hoc)
  ├── LARGE   → pipelines/feature-dev.md  (SDD+TDD completo, 3 Gates HITL)
  ├── SMALL   → flujo directo (delegar a developer con test existente)
  ├── REFACTOR → skills/minimal_refactor.md → code-auditor
  └── DOCS    → skills/write_technical_docs.md → docs-writer
```

## Orden típico — feature grande (LARGE)

```
classify_task (LARGE) → pre_action_protocol (STOP)
  → tech-analyst* → 🛑 GATE 0 (+ verificar comandos)
  → spec-architect → architect* → frontend-designer* → 🛑 GATE 1 → [🛑 GATE 1.5*]
  → por cada R-nnn: qa-engineer (rojo) → developer (verde)
  → code-auditor → database-reviewer* (optimización BD) → reviewer (PASS; FAIL→12b; INDEFINIDO→spec-architect)
  → 12c security_scan (verify_security.py · Tanda B)
  → security_applies en features.json
  → security-auditor* (PASS; FAIL CRIT/ALTA→13b) ⇄ corrección
  → verify_traceability + security_scan + project_ops → 🛑 GATE 2 → docs-writer*

* opcional según contexto (ver feature-dev.md)
```

## Gates humanos (HITL)

| Gate | Pregunta | Artefacto | Si rechaza |
|---|---|---|---|
| Pre-LARGE | Confirmación plan (`pre_action_protocol`) | `progress/pre_action_{name}.md` | Ajustar alcance |
| 0 | *¿Apruebas el stack técnico propuesto?* | `stack-tecnico.md` + `progress/stack_analysis.md` | `tech-analyst` |
| 1 | *¿Apruebas esta Spec?* | Spec BDD `R-nnn` | `spec-architect` |
| 1.5 | *¿Apruebas este plan de tests?* | `progress/plan_{name}.md` | `qa-engineer` / Spec |
| 2 | *¿Apruebas la implementación final?* | Código + tests + informes `progress/*` | Reset `in_progress` + routing paso 18 (`feature-dev.md`) |

## Sub-ciclos pre-GATE 2 (automáticos, Orquestador)

| Sub-ciclo | Cuándo | Acción |
|---|---|---|
| **12c** | reviewer **PASS** (pre-security) | `security_scan.md` → `verify_security.py` (escaneos Tanda B) |
| **12b** | reviewer **FAIL** (Bloqueante) | Agente corrector → reinvocar reviewer |
| **13b** | security **FAIL** CRÍTICA/ALTA | developer → reinvocar security |
| **INDEFINIDO** | reviewer (**FAIL** → 12b es distinto) | `spec-architect` → Re-GATE 1 — **no** entra en 12b/13b |
| **Spec ambigua (security)** | security: criterios ausentes en Spec | Orquestador → `spec-architect` (ampliar Spec), no 13b |

## Resolución de hallazgos (reviewer / security)

Ver tabla en `pipelines/feature-dev.md`. El Orquestador enruta en **sub-ciclos** 12b y 13b hasta PASS; los revisores no corrigen.

## Invocación de subagentes

**Solo el Orquestador invoca subagentes.** Peticiones directas del humano → Orquestador aplica `classify_task.md` y enruta. Ver `subagents/orchestrator.md` → «Regla de invocación».

## Aprendizaje continuo

Captura inmediata en `memory/pending-learnings.md` con `skills/capture_learning.md`. Promoción a `human-preferences.md` o `decisions-log.md` **solo con aprobación humana**.

**Capa operativa:** `proyecto/features.json`, `progress/`, `CHECKPOINTS.md` — ver `project_ops.md`, `proyecto/README.md` y plantillas en `templates/proyecto/README.md`.

**Mapa agente → reglas/skills:** `agent-bindings.md`

*Última revisión: 2026-06-29 (+ frontend-designer)*
