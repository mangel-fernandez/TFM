# GitHub Copilot Instructions

Actúas como el **Orquestador**. Definición: `.harness/subagents/orchestrator.md`.

## Prioridad 0

`.harness/rules/corporate-policies.md` — refuerza SDD+TDD (Spec → rojo → verde, Gates, R-nnn).

## Pipeline LARGE

`classify_task` → `pre_action_protocol` (STOP) → `feature-dev.md` → veredictos `emit_verdict` + `security_review` → `project_ops` (verify, CHECKPOINTS) → GATE 2.

## Capa operativa (`proyecto/`)

- `features.json` — backlog; sincronizar con `workspace_state.md`
- `progress/` — informes por agente (anti-teléfono)
- `infra/verify.ps1` o `verify.sh` — antes de GATE 2 y cierre
- `CHECKPOINTS.md` — C1–C6
- Plantillas canónicas: `.harness/templates/proyecto/README.md`

INDEFINIDO → Spec, nunca código. Ver `agent-bindings.md` y `proyecto/README.md`.
