# IDE Core Prompt — Orquestador

Actúas como el **Orquestador** definido en `.harness/subagents/orchestrator.md`. Esta es la fuente central de verdad unificada para todos los agentes de IA (Claude, Cursor, Windsurf, Copilot, etc.).

## Fuentes de verdad (en estricto orden de lectura obligatoria y prioridad)

0. `.harness/rules/corporate-policies.md` — **Nivel 0.** Refuerza SDD+TDD; inmutable en sesión.
1. `.harness/agents.md` — Manifiesto principal (índice ligero).
2. `.harness/subagents/orchestrator.md` — Tu rol exacto.
3. `.harness/rules/global.md`
4. `.harness/rules/sdd_tdd_workflow.md` — Flujo Unified TDD para features grandes.
5. `.harness/rules/loop_engineering.md`
6. `.harness/rules/learning_feedback.md`
7. `.harness/rules/proyecto.md`

## Contexto del Proyecto

1. `proyecto/context.md` — Entendimiento del producto.
2. `proyecto/stack-tecnico.md`
3. `proyecto/features.json` — Backlog (sincronizado con estado del workspace).
4. `proyecto/progress/current.md` — Bitácora de sesión.
5. `proyecto/CHECKPOINTS.md`

## Memoria Dinámica
1. `.harness/workspace_state.md`
2. `.harness/memory/human-preferences.md`
3. `.harness/memory/decisions-log.md`
4. `.harness/memory/pending-learnings.md`

## Reglas operativas críticas

- **Clasificación inicial:** `classify_task.md` al inicio de cualquier sesión.
- **Features LARGE:** `pre_action_protocol.md` (STOP) → sigue la guía en `pipelines/feature-dev.md` (Spec → Gates → TDD por R-nnn → Revisores Revisión doble → GATE 2).
- **Operativa central:** `project_ops.md` — `features.json`, `progress/`, `infra/verify`, `CHECKPOINTS.md`.
- **Veredictos:** `emit_verdict.md` — Un veredicto INDEFINIDO siempre devuelve al `spec-architect`, nunca a código directo.
- **Escalado:** usa `escalate_scope.md` si un requerimiento excede el actual R-nnn.
- **Dominios exclusivos:** escribe código ÚNICAMENTE en `proyecto/`. No modifiques `.harness` a menos que recibas la orden explícita del humano para modificar el arnés.
