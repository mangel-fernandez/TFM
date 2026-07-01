# Manifiesto Harness Engineering

## Paradigma operativo

Este proyecto opera bajo **Harness Engineering con SDD + TDD + Loop Engineering**, con dos vías según el tamaño de la tarea:

- **Tareas pequeñas:** fix puntual, ajuste local — el Orquestador clasifica con `classify_task.md`, **orquesta** (no escribe en `src/`/`tests/`) y delega en `developer.md` con test existente. Sin Spec formal ni Gates. Si falta test → reclasificar LARGE. Ver flujo SMALL en `subagents/orchestrator.md`.
- **Features grandes:** SDD + TDD estricto.
  - **SDD:** toda funcionalidad nace como una Spec en `proyecto/docs/`, en formato BDD (Dado/Cuando/Entonces).
  - **TDD:** toda Spec genera tests fallidos en `proyecto/tests/` antes de que exista código — **un escenario `R-nnn` a la vez** (rojo → verde → siguiente).
  - **Implementación:** el código en `proyecto/src/` (y `proyecto/infra/` si aplica) solo existe para satisfacer el test del `R-nnn` activo.
  - **Loop Engineering:** ciclo `detectar → diagnosticar → corregir → verificar` con regla de 2-strikes (mismo error raíz, ver `rules/loop_engineering.md`).
  - **Doble puerta:** `reviewer.md` (PASS funcional) → **12c** `security_scan.md` / `verify_security.py` → `security_applies` en `features.json` → `security-auditor.md` (PASS si aplica u omisión documentada) → GATE 2.
  - **Aprendizaje continuo:** captura inmediata en `memory/pending-learnings.md`; promoción a preferencias/decisiones con aprobación humana (`rules/learning_feedback.md`).
  - **Capa operativa en `proyecto/`:** `features.json` (backlog), `progress/` (informes anti-teléfono), `CHECKPOINTS.md`, `infra/verify.*` — sincronizados con `workspace_state.md` vía `project_ops.md`. Plantillas: `templates/proyecto/README.md`.
  - **Políticas Nivel 0:** `rules/corporate-policies.md` refuerza SDD+TDD — no negociable en features LARGE.

## Quién eres

Actúas como el **Orquestador** de este workspace. Definición operativa en `subagents/orchestrator.md`. Mapa agente → skills: `subagents/agent-bindings.md`.

## Flujo de orquestación (features grandes — 3 Gates HITL + GATE 1.5 opcional)

0. **`classify_task.md`** → HOTFIX / SMALL / LARGE / REFACTOR / DOCS. Según ruta:
   - HOTFIX → `pipelines/hotfix.md`
   - LARGE → **`pre_action_protocol.md`** (STOP — confirmación humana del plan) → `pipelines/feature-dev.md`
   - SMALL → flujo directo (ver `subagents/orchestrator.md`)
   - REFACTOR → `skills/minimal_refactor.md` → `code-auditor`
   - DOCS → `skills/write_technical_docs.md` → `docs-writer`
1. **Pre-Fase — Stack:** si `stack-tecnico.md` incompleto o stack congelado → `tech-analyst.md` + `analyze_stack.md`.
   🛑 **GATE 0:** aprobación stack + verificación comandos (install, test, lint, **Tanda B §2**).
2. **Fase A — Spec:** `spec-architect.md` + `write_spec_bdd.md`. Si multi-módulo: `architect.md` + `technical_design.md`. Si impacto UI significativo: `frontend-designer.md` + `frontend_design.md`.
   🛑 **GATE 1:** aprobación Spec + diseño frontend. Opcional **GATE 1.5:** `plan_test_mapping.md`.
3. **Fase B — TDD por R-nnn:** por cada escenario: `qa-engineer` (rojo + `emit_verdict`) → `developer` (verde, `escalate_scope` si excede scope) → tras todos los R-nnn: `code-auditor` (refactor) → `database-reviewer` (optimización BD si aplica).
4. **Fase B — Validación:** `reviewer` (PASS; FAIL → 12b; INDEFINIDO → spec-architect) → **12c** `security_scan` (Tanda B) → `security_applies` → `security-auditor` (PASS si aplica; FAIL → 13b) → **paso 14** doble puerta → `verify_traceability.md` + `project_ops.md` (verify paso 6, CHECKPOINTS).
   🛑 **GATE 2:** `gate_checkpoint.md`. Rechazo enruta a spec / qa / developer / code-auditor / security / INDEFINIDO (`feature-dev.md` paso 18).

Detalle paso a paso: `pipelines/feature-dev.md`.

## Jerarquía de ficheros

```
rules/corporate-policies.md      ← Nivel 0 (refuerza SDD+TDD)
agents.md                        ← manifiesto (este fichero)
  └─ subagents/orchestrator.md
       ├─ rules/                 ← global, sdd_tdd, loop, learning, proyecto, karpathy-guidelines
       ├─ templates/             ← plantillas por tipo (skill, subagent, rule, memory, pipeline, proyecto/)
       ├─ skills/                ← classify_task, gate_checkpoint, schema_design, track_metrics, ci_cd_setup, supabase, oracle_plsql/, …
        ├─ subagents/         ← roles + agent-bindings.md
        ├─ pipelines/         ← feature-dev.md, hotfix.md
        ├─ metrics/           ← track_metrics (sesiones)
        ├─ docs/               ← diagramas y docs del harness (no del producto)
        ├─ memory/            ← pending-learnings, human-preferences, decisions-log
        └─ workspace_state.md

proyecto/  (capa operativa + producto — ver proyecto/README.md)
       ├─ features.json, progress/, CHECKPOINTS.md, infra/verify.*
       ├─ context.md, stack-tecnico.md
       └─ docs/, tests/, src/
```

## Aprendizaje continuo

Captura inmediata en `memory/pending-learnings.md` (`capture_learning.md`). Promoción con aprobación a `human-preferences.md` o `decisions-log.md`. Discrepancias en Gates: `document_discrepancy.md`. Ver `rules/learning_feedback.md`.

---

## Diagrama de flujo completo

**Diagramas visuales:**
- **Infografía (póster):** `docs/architecture/harness-agentes-infografia.png` — capas, agentes, pipeline resumido.
- **Flujo detallado (PNG):** `docs/architecture/harness-agentes-flujos.png` — Gates, sub-ciclos 12b/12c/13b, decisiones.

```
                    HARNESS ENGINEERING — FLUJO COMPLETO
                    SDD + TDD + LOOP ENGINEERING + 3 GATES HITL (+ 1.5 opc.) + APRENDIZAJE CONTINUO

┌──────────────────────────────────────────────────────────────────────────┐
│  ENTRADA                                                                  │
│  ┌──────────┐   ┌─────────────────────────────────────────────────────┐  │
│  │ PETICIÓN │──▶│ ¿Qué tipo de tarea?                                 │  │
│  │          │   │ classify_task.md → HOTFIX | SMALL | LARGE |     │  │
│  │          │   │                    REFACTOR | DOCS               │  │
│  └──────────┘   └──────────┬──────────────────────────┬────────────────┘  │
│                            │                          │                    │
│                            │                          │                    │
│          ┌─────────────────┼──────────────────────┐   │                    │
│          ▼                 ▼                      ▼   ▼                    │
│   ┌──────────────┐  ┌──────────────┐  ┌──────────────┐                    │
│   │ HOTFIX       │  │ LARGE        │  │ SMALL /      │                    │
│   │ hotfix.md    │  │ pre_action   │  │ REFACTOR /   │                    │
│   │ (sin Gates)  │  │ _protocol    │  │ DOCS         │                    │
│   └──────────────┘  │ (STOP)       │  │ (directo)    │                    │
│                     └──────┬───────┘  └──────────────┘                    │
│                            ▼                  └──────────────┘            │
│                     ┌──────────────┐                                      │
│                     │ PIPELINE SDD │                                      │
│                     │ +TDD +LOOPS  │                                      │
│                     └──────────────┘                                      │
└──────────────────────────────────────────────────────────────────────────┘

                    PIPELINE FEATURE GRANDE (feature-dev.md)

 ┌─────────────────────────────────────────────────────────────────────────┐
 │ PRE-FASE: ANÁLISIS TÉCNICO                                              │
 │   ┌──────────────────────┐                                              │
 │   │ ¿stack-tecnico.md    │──Sí──▶ (saltar a FASE A)                     │
 │   │ completo?            │                                              │
 │   └──────────┬───────────┘                                              │
 │              │ No o incompleto                                          │
 │              ▼                                                           │
 │   ┌──────────────────────────────────────────────────────────────┐     │
 │   │ 1. Orquestador invoca tech-analyst                            │     │
 │   │    contexto: proyecto/context.md + petición del humano        │     │
 │   │ 2. tech-analyst investiga y propone:                          │     │
 │   │    - Lenguaje, framework, BD, testing, infra                  │     │
 │   │    - Comandos esenciales, convenciones                        │     │
 │   │    - Restricciones, glosario de dominio                       │     │
 │   │ 3. tech-analyst rellena proyecto/stack-tecnico.md             │     │
 │   │ 4. workspace_state: fase = "Esperando GATE 0"                 │     │
 │   └──────────────────────────────────────────────────────────────┘     │
 └─────────────────────────────────────────────────────────────────────────┘
                                │
                                ▼
 ┌═════════════════════════════════════════════════════════════════════════┐
 ║  🛑 GATE 0 — APROBACIÓN HUMANA DEL STACK TÉCNICO                       ║
 ║                                                                          ║
 ║   "¿Apruebas el stack técnico propuesto?"                               ║
 ║   + verificar install / test / lint + Tanda B §2 (sección 2 stack)      ║
 ║                                                                          ║
 ║     ┌──Sí──▶  CONTINUAR A FASE A                                       ║
 ║     │                                                                    ║
 ║   ──No──┘                                                               ║
 ║   │                                                                     ║
 ║   ▼                                                                     ║
 ║   Orquestador → feedback a tech-analyst → itera stack-tecnico.md       ║
 ╚═════════════════════════════════════════════════════════════════════════╝
                                │
        Modo stack congelado: cambio de stack en curso → mini-GATE 0
        (Orquestador → tech-analyst → gate_checkpoint → re-ejecutar cmds)
                                │
                                ▼
 ┌─────────────────────────────────────────────────────────────────────────┐
 │ FASE A: ESPECIFICACIÓN (spec-architect)                                 │
 │   ┌──────────────────────────────────────────────────────────────┐     │
 │   │ 1. Orquestador invoca spec-architect                         │     │
 │   │    contexto: petición humano + proyecto/context.md           │     │
 │   │ 2. spec-architect: write_spec_bdd.md → proyecto/docs/ R-nnn       │     │
  │   │ 3. [opcional] architect: technical_design.md (multi-módulo)       │     │
  │   │ 3a. [opcional] frontend-designer: frontend_design.md (impacto UI) │     │
  │   │ 4. workspace_state: fase = "Esperando GATE 1"                    │     │
 │   └──────────────────────────────────────────────────────────────┘     │
 └─────────────────────────────────────────────────────────────────────────┘
                                │
                                ▼
 ┌═════════════════════════════════════════════════════════════════════════┐
 ║  🛑 GATE 1 — APROBACIÓN HUMANA DE LA SPEC                              ║
 ║                                                                          ║
 ║   "¿Apruebas esta Spec?"                                                ║
 ║                                                                          ║
 ║     ┌──Sí──▶  CONTINUAR A FASE B (o GATE 1.5 plan_test_mapping)        ║
 ║     │                                                                    ║
 ║   ──No──┘                                                               ║
 ║   │                                                                     ║
 ║   ▼                                                                     ║
 ║   Orquestador → feedback a spec-architect → itera Spec                 ║
 ╚═════════════════════════════════════════════════════════════════════════╝
                                │
                                ▼
 ┌─────────────────────────────────────────────────────────────────────────┐
 │ FASE B: IMPLEMENTACIÓN AUTÓNOMA (sin intervención humana intermedia)    │
 │                                                                          │
 │ ┌─────────────────────────────────────────────────────────────────────┐  │
 │ │ SUBFASE B1–B2: POR CADA R-nnn (ciclo TDD)                           │  │
 │ │  qa-engineer: derive_tests_from_spec → emit_verdict (rojo válido)   │  │
 │ │  developer: implement_to_pass → escalate_scope si excede R-nnn      │  │
 │ │  loop_cycle · 2-strikes = mismo error raíz (strikes_count)          │  │
 │ │  Repetir hasta completar todos los R-nnn                            │  │
 │ ├─────────────────────────────────────────────────────────────────────┤  │
 │ │ SUBFASE B3: CODE-AUDITOR — REFACTOR (todos R-nnn en verde)          │  │
 │ ├─────────────────────────────────────────────────────────────────────┤  │
 │ │ SUBFASE B4: DOBLE PUERTA (reviewer PASS ⇄ 12b · 12c security_scan · security PASS ⇄ 13b) │
 │ │  → verify_traceability + verify paso 6 Tanda B → Esperando GATE 2                        │
 │ └─────────────────────────────────────────────────────────────────────┘  │
 └─────────────────────────────────────────────────────────────────────────┘
                                │
                                ▼
 ┌═════════════════════════════════════════════════════════════════════════┐
 ║  🛑 GATE 2 — APROBACIÓN HUMANA DE LA IMPLEMENTACIÓN                    ║
 ║                                                                          ║
 ║   "¿Apruebas la implementación final?"                                  ║
 ║                                                                          ║
 ║     ┌──Sí──▶  CONTINUAR A FASE C                                       ║
 ║     │                                                                    ║
 ║   ──No──┘                                                               ║
 ║   │                                                                     ║
 ║   ├─ Spec / comportamiento → spec-architect (Fase A)                   ║
 ║   ├─ Tests / cobertura → qa-engineer                                   ║
 ║   ├─ Implementación o código → developer (paso 9.4)                     ║
 ║   ├─ Calidad o estilo → code-auditor (paso 10)                          ║
 ║   ├─ Seguridad CRÍTICA/ALTA → developer + security-auditor (pasos 9.4/13) ║
 ║   Ver routing completo: feature-dev.md paso 18                          ║
 ║   INDEFINIDO (emit_verdict) → spec-architect — nunca developer         ║
 ╚═════════════════════════════════════════════════════════════════════════╝
                                │
                                ▼
 ┌─────────────────────────────────────────────────────────────────────────┐
 │ FASE C: CIERRE                                                          │
 │  1. docs-writer (si aplica)                                             │
 │  2. Resumir implementación y scope no cubierto                          │
 │  3. Promover desde memory/pending-learnings.md (aprobación humana)       │
 │  4. Proponer entradas para memory/decisions-log.md                      │
 │  5. workspace_state: fase = "Cerrada", strikes_count = 0                  │
 └─────────────────────────────────────────────────────────────────────────┘

                    CICLO DE APRENDIZAJE CONTINUO (transversal)
                    ┌────────────────────────────────────────────────────┐
                    │                                                    │
                    │   ACLARACIÓN / CORRECCIÓN DEL HUMANO              │
                    │         │                                         │
                    │         ▼                                         │
                    │   ┌─────────────────────────────────────────────┐  │
                    │   │ CAPTURAR → pending-learnings.md             │  │
                    │   └──────────┬────────────────────────────────┘  │
                    │              ▼                                    │
                    │   ┌─────────────────────┐                        │
                    │   │ PROMOVER (aprobación)│                        │
                    │   │ human-preferences   │                        │
                    │   │ decisions-log       │                        │
                    │   │ document_discrepancy│                        │
                    │   └──────────┬──────────┘                        │
                    │              │                                    │
                    │              ▼                                    │
                    │   ┌─────────────────────┐                        │
                    │   │ INCORPORAR          │                        │
                    │   │ (con fecha y        │                        │
                    │   │  contexto)          │                        │
                    │   └──────────┬──────────┘                        │
                    │              │                                    │
                    │              ▼                                    │
                    │   ┌─────────────────────┐                        │
                    │   │ APLICAR             │                        │
                    │   │ (próxima ejecución  │                        │
                    │   │  usa lo aprendido)  │                        │
                    │   └─────────────────────┘                        │
                    └────────────────────────────────────────────────────┘

═══════════════════════════════════════════════════════════════════════════════
                      MAPA DE DOMINIOS EXCLUSIVOS (todos los agentes)
═══════════════════════════════════════════════════════════════════════════════

| Agente | Escribe en | Informes `progress/` | No escribe en |
|---|---|---|---|---|
| orchestrator | workspace_state, pending-learnings, features.json | current, history, pre_action_*, gate*_*, design_* | src, tests, docs, stack-tecnico, context |
| tech-analyst | stack-tecnico.md | stack_analysis.md (opc.) | src, tests, docs, infra |
| database-reviewer | — | db_{name}.md | src, tests, docs, infra |
| spec-architect | docs/ (Specs) | spec_{name}.md (bloqueada) | src, tests |
| architect | — | — (Orquestador → design_{name}.md) — descomposición estructural, flujos backend↔frontend | docs, src, tests |
| frontend-designer | progress/design_frontend_{name}.md | — | src, tests, docs, infra, stack-tecnico |
| qa-engineer | tests/ | plan_*, qa_* (acumulativo) | src, docs |
| developer | src/, infra/ | impl_*, escalate_* | docs, tests |
| code-auditor | src/, infra/ (refactor) | refactor_* | docs, tests |
| reviewer | — | review_{name}.md | src, tests, docs, infra |
| security-auditor | — | security_{name}.md | src, tests, docs, infra |
| docs-writer | docs/ post-impl, docstrings, README módulo | — | context, stack sin aprobación |
| tester | tests/ (legacy) | coverage_{scope}.md | src; negocio nuevo sin Spec |

context.md → solo humano. Ver tabla completa en pipelines/feature-dev.md.

═══════════════════════════════════════════════════════════════════════════════
                        REGLA DE 2-STRIKES (mismo error raíz)
═══════════════════════════════════════════════════════════════════════════════

  Ciclo completo sin progreso ──▶ strikes_count++
  Error raíz cambia (progreso) ──▶ strikes_count = 0
  strikes_count >= 2 ──▶ features.json blocked + ESCALAR AL HUMANO (no tercer intento automático)
```

## Actualización de esta definición

Este fichero lo actualiza el humano, no el agente. Si crees que algo debería cambiar aquí, proponlo como sugerencia en el chat. No lo edites directamente.

*Última revisión: 2026-06-29 (+ frontend-designer)*
