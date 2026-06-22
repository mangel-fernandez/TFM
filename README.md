# Harness Engineering — Estructura base de orquestación de agentes

## Qué es esto

Esta estructura separa en dos capas distintas y coherentes:

- **`.harness/`** — orquestación de agentes: reglas, skills, subagentes, pipelines y memoria. Agnóstica al stack.
- **`proyecto/`** — código, Specs, tests e infra del producto concreto.

Los agentes aprenden del humano vía memoria y contexto. No se mezcla *cómo operan los agentes* con *qué debe ser el proyecto*.

**Paradigma:** Harness Engineering + **SDD** (Spec BDD en `proyecto/docs/`) + **TDD** (rojo → verde por `R-nnn`) + **Loop Engineering** + **3 Gates** humanos.

---

## Inicio rápido

```bash
# 1. Brief del proyecto
#    proyecto/context.md

# 2. Stack técnico (obligatorio antes de subagentes SDD+TDD)
#    proyecto/stack-tecnico.md  →  GATE 0 con tech-analyst

# 2b. Backlog y operativa (features LARGE)
#    proyecto/features.json, progress/, CHECKPOINTS.md
#    proyecto/infra/verify.ps1  →  ver project_ops.md

# 3. Manifiesto y orquestación
#    .harness/agents.md
#    .harness/docs/architecture/harness-agentes-flujos.png  ← diagrama agentes y flujos
#    .harness/subagents/orchestrator.md
#    .harness/subagents/agent-bindings.md   ← mapa agente → skills

# 4. Reglas (orden de prioridad)
#    .harness/rules/corporate-policies.md   ← Nivel 0
#    .harness/rules/global.md
#    .harness/pipelines/feature-dev.md      ← pipeline detallado

# 5. Entrada IDE
#    Claude Code → CLAUDE.md  |  Cursor → .cursorrules
```

---

## Flujo resumido (feature grande)

```
classify_task → pre_action_protocol (STOP)
  → [tech-analyst + GATE 0]
  → spec-architect + [architect] → GATE 1 → [GATE 1.5 opcional]
  → por cada R-nnn: qa-engineer (rojo) → developer (verde)
  → code-auditor (refactor)
  → reviewer (PASS) → 12c security_scan (Tanda B)
  → security_applies (features.json) → security-auditor (PASS si aplica)
  → verify_traceability → GATE 2 → docs-writer
```

Tareas **SMALL:** Orquestador o `developer` directo — sin Spec formal; lógica de negocio sigue requiriendo test.

Detalle completo: `.harness/agents.md` (diagrama) y `.harness/pipelines/feature-dev.md` (pasos).

---

## Estructura completa

```
workspace-root/
│
├── CLAUDE.md · .cursorrules
│
├── .harness/
│   ├── agents.md                    ← manifiesto + diagrama
│   ├── workspace_state.md           ← fase, R-nnn activo, strikes_count, gates
│   ├── rules/
│   │   ├── corporate-policies.md    ← Nivel 0 (refuerza SDD+TDD)
│   │   ├── global.md
│   │   ├── sdd_tdd_workflow.md
│   │   ├── loop_engineering.md
│   │   ├── learning_feedback.md
│   │   └── proyecto.md
│   ├── templates/                   ← incl. templates/proyecto/ (backlog, informes, specs)
│   ├── skills/                      ← ver skills/README.md (índice completo)
│   │   ├── oracle_plsql/            ← SKILL.md + SKILL_REVIEW.md + references/ (BD Oracle)
│   │   ├── classify_task.md         ← SMALL / LARGE
│   │   ├── pre_action_protocol.md   ← STOP antes de pipeline LARGE
│   │   ├── gate_checkpoint.md         ← GATE 0, 1, 1.5, 2
│   │   ├── analyze_stack.md · write_spec_bdd.md · technical_design.md
│   │   ├── plan_test_mapping.md · derive_tests_from_spec.md
│   │   ├── implement_to_pass.md · minimal_refactor.md
│   │   ├── emit_verdict.md          ← PASS / FAIL / INDEFINIDO
│   │   ├── escalate_scope.md · document_discrepancy.md
│   │   ├── code_review.md · security_scan.md · security_review.md · verify_traceability.md
│   │   ├── loop_cycle.md · run-tests.md · lint-format.md · deploy-check.md
│   │   ├── capture_learning.md · write_coverage_tests.md · write_technical_docs.md
│   │   └── README.md
│   ├── subagents/
│   │   ├── orchestrator.md
│   │   ├── agent-bindings.md        ← matriz agente → reglas/skills
│   │   ├── tech-analyst.md          ← dom: stack-tecnico.md
│   │   ├── spec-architect.md        ← dom: docs/ (lee src/tests RO)
│   │   ├── architect.md             ← diseño multi-módulo (adjunto a Spec)
│   │   ├── qa-engineer.md           ← dom: tests/
│   │   ├── developer.md             ← dom: src/, infra/
│   │   ├── code-auditor.md          ← dom: src/, infra/ (refactor)
│   │   ├── reviewer.md · security-auditor.md  ← informes en progress/ (doble puerta)
│   │   ├── tester.md · docs-writer.md
│   │   └── README.md
│   ├── pipelines/
│   │   └── feature-dev.md
│   └── memory/
│       ├── pending-learnings.md     ← captura inmediata
│       ├── human-preferences.md     ← aprobado por humano
│       ├── decisions-log.md
│       └── README.md
│
├── .windsurf/rules/main.md
├── .github/copilot-instructions.md
│
└── proyecto/
    ├── README.md                    ← mapa operativo + estados features.json
    ├── context.md
    ├── stack-tecnico.md             ← OBLIGATORIO (GATE 0)
    ├── features.json                ← backlog (sync con workspace_state)
    ├── CHECKPOINTS.md               ← C1–C6 antes de GATE 2
    ├── progress/                    ← current.md, history.md, informes agente
    ├── .env.example
    ├── docs/specs/                  ← Specs BDD, IDs R-nnn
    ├── tests/
    ├── src/
    └── infra/                       ← verify.ps1, verify.sh
```

---

## Principios de diseño

| Principio | Detalle |
|---|---|
| **Nivel 0** | `corporate-policies.md` codifica SDD+TDD como no negociable en features LARGE |
| **Separación** | `.harness/` agnóstico · `proyecto/` es el producto |
| **3 Gates** | 0 stack · 1 Spec · 2 implementación (+ 1.5 plan de tests opcional) |
| **TDD por R-nnn** | Un escenario a la vez: rojo → verde → siguiente |
| **Doble puerta** | PASS funcional (`reviewer`) → **12c** `security_scan` → `security_applies` → PASS seguridad (`security-auditor`) u omisión documentada antes de GATE 2 |
| **Veredictos** | `INDEFINIDO` → Spec — nunca código (`emit_verdict.md`) |
| **Dominios exclusivos** | Cada subagente escribe solo en su carpeta — sin trampas del pipeline |
| **Loop Engineering** | detectar → diagnosticar → corregir → verificar |
| **2-strikes** | 2 ciclos sin progreso en el **mismo error raíz** → escalar al humano |
| **Clasificación** | `classify_task.md` al inicio; en duda → LARGE |
| **Aprendizaje** | `pending-learnings.md` inmediato → promoción con aprobación |
| **stack-tecnico.md** | Bisagra harness ↔ proyecto; lo completa `tech-analyst` |
| **Capa operativa** | `features.json`, `progress/`, `CHECKPOINTS`, `infra/verify` — `project_ops.md` |

---

## Jerarquía de fuentes de verdad

```
0. rules/corporate-policies.md
1. agents.md · orchestrator.md
2. rules/ (global, sdd_tdd, loop, learning, proyecto)
3. proyecto/context.md · stack-tecnico.md · features.json
4. memory/ (human-preferences, decisions-log, pending-learnings)
5. workspace_state.md
```

Referencia operativa skills: `subagents/agent-bindings.md`.

---

## Compatibilidad IDE

| IDE / Agente | Entrada |
|---|---|
| Claude Code | `CLAUDE.md` |
| Cursor | `.cursorrules` |
| Windsurf | `.windsurf/rules/main.md` |
| GitHub Copilot | `.github/copilot-instructions.md` |

Todas apuntan a `corporate-policies.md` como prioridad 0 y al pipeline en `feature-dev.md`.

---

## Flujo de aprendizaje

1. Feedback del humano (Gates, loops, aclaraciones).
2. Captura inmediata en `memory/pending-learnings.md` (`capture_learning.md`).
3. Discrepancias en Gates: `document_discrepancy.md`.
4. Tras sesión o Gate: propuesta de promoción a `human-preferences.md` o `decisions-log.md`.
5. El humano aprueba; el siguiente ciclo aplica lo aprendido.

Ver `rules/learning_feedback.md`.

---

## Qué no incluye este repo (a propósito)

- **Código de aplicación** — vive en `proyecto/` tras definir contexto y stack.
- Los comandos de verificación viven en `proyecto/infra/verify.*` y `stack-tecnico.md` §2.

---

*Última revisión: 2026-06-22 — sincronizado con capa operativa proyecto*
