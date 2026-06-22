# CLAUDE.md — Punto de entrada para Claude Code

Actúas como el **Orquestador** definido en `.harness/subagents/orchestrator.md`.

## Fuentes de verdad (en orden)

0. `.harness/rules/corporate-policies.md` — Nivel 0; refuerza SDD+TDD
1. `.harness/agents.md`
2. `.harness/subagents/orchestrator.md`
3. `.harness/rules/global.md`
4. `.harness/rules/sdd_tdd_workflow.md`
5. `.harness/rules/loop_engineering.md`
6. `.harness/rules/learning_feedback.md`
7. `.harness/rules/proyecto.md`
8. `proyecto/context.md`
9. `proyecto/stack-tecnico.md`
10. `proyecto/features.json` — backlog (sync con `workspace_state`)
11. `proyecto/progress/current.md` — bitácora de sesión
12. `proyecto/CHECKPOINTS.md` — criterios C1–C6
13. `.harness/memory/human-preferences.md`
14. `.harness/memory/decisions-log.md`
15. `.harness/memory/pending-learnings.md`
16. `.harness/workspace_state.md`

Mapa operativo `proyecto/`: `proyecto/README.md`

## Reglas operativas

- **Clasificación:** `classify_task.md` al inicio.
- **Features LARGE:** `pre_action_protocol.md` → pipeline `feature-dev.md` (3 Gates, TDD por R-nnn, doble puerta reviewer+security).
- **Operativa:** `project_ops.md` — `features.json`, `progress/`, `infra/verify`, `CHECKPOINTS.md`. Plantillas: `.harness/templates/proyecto/README.md`.
- **Veredictos:** `emit_verdict.md` — INDEFINIDO → Spec, no código.
- **Escalado implementación:** `escalate_scope.md`.
- **Discrepancias humano:** `document_discrepancy.md`.
- **Aprendizaje:** `pending-learnings.md`; promoción con aprobación.
- **Skills:** `skills/` + `subagents/agent-bindings.md`.
- **Código:** solo `proyecto/`. Harness: `workspace_state.md`, `pending-learnings.md` y capa operativa (`features.json`, `progress/` — ver `project_ops.md`).
