# templates/proyecto/ — Plantillas de artefactos operativos

Formato canónico para documentos en `proyecto/`. **Todo agente que cree o regenere estos ficheros debe copiar la plantilla correspondiente** y rellenar los marcadores `{...}`.

## Bootstrap del proyecto

| Plantilla | Destino en `proyecto/` | Agente principal |
|---|---|---|
| `context.md.template` | `context.md` | Humano (visión) |
| `stack-tecnico.md.template` | `stack-tecnico.md` | tech-analyst → GATE 0 |
| `env.example.template` | `.env.example` | Humano / developer |
| `features.json.template` | `features.json` | Orquestador / humano |
| `feature-entry.json.template` | Nueva entrada en `features[]` | Orquestador / humano |
| `CHECKPOINTS.md.template` | `CHECKPOINTS.md` | Humano (bootstrap) |

## Spec y diseño

| Plantilla | Destino | Agente principal |
|---|---|---|
| `spec-bdd.md.template` | `docs/specs/{name}.md` | spec-architect |
| `technical-design.md.template` | `progress/design_{name}.md` | architect (Orquestador → spec-architect integra) |
| `report-spec-blocked.md.template` | `progress/spec_{name}.md` | spec-architect (ambigüedad) |
| `plan-test-mapping.md.template` | `progress/plan_{name}.md` | qa-engineer (GATE 1.5) |

## Progreso y Gates

| Plantilla | Destino | Agente principal |
|---|---|---|
| `progress-current.md.template` | `progress/current.md` | Orquestador |
| `progress-history-entry.md.template` | Append `progress/history.md` | Orquestador (cierre) |
| `pre-action-plan.md.template` | `progress/pre_action_{name}.md` | Orquestador (STOP LARGE) |
| `gate-decision.md.template` | `progress/gate{N}_{name}.md` | Orquestador (tras decisión humana) |
| `stack-analysis.md.template` | `progress/stack_analysis.md` | tech-analyst (informe GATE 0) |
| `escalate-scope.md.template` | `progress/escalate_{name}.md` | developer / qa-engineer / Orquestador |

## Informes de fase TDD

| Plantilla | Destino | Agente principal |
|---|---|---|
| `report-qa.md.template` | `progress/qa_{name}.md` | qa-engineer |
| `report-impl.md.template` | `progress/impl_{name}.md` | developer |
| `report-refactor.md.template` | `progress/refactor_{name}.md` | code-auditor |
| `report-review.md.template` | `progress/review_{name}.md` | reviewer |
| `report-security.md.template` | `progress/security_{name}.md` | security-auditor |

## Cobertura legacy (fuera pipeline SDD)

| Plantilla | Destino | Agente principal |
|---|---|---|
| `report-coverage.md.template` | `progress/coverage_{name}.md` | tester |

## Tareas SMALL (fuera pipeline LARGE)

| Plantilla | Destino | Agente principal |
|---|---|---|
| `report-small-task.md.template` | `progress/small_{slug}.md` | Orquestador / developer |

## Documentación técnica

| Plantilla | Destino | Agente principal |
|---|---|---|
| `docs-module-readme.md.template` | `docs/{modulo}/README.md` o `src/{mod}/README.md` | docs-writer |
| `docs-api-endpoint.md.template` | `docs/api/{recurso}.md` | docs-writer |

## Reglas de dominio (harness)

| Plantilla | Destino | Agente principal |
|---|---|---|
| `project-rule-entry.md.template` | Fila en `.harness/rules/proyecto.md` § Reglas específicas | Humano (tras decisión) |

## Reglas de uso

1. **No improvisar estructura** — copiar plantilla, sustituir marcadores, no eliminar secciones obligatorias.
2. **`{name}`** = slug de la feature (`features.json` → `name`), ej. `cli-checkout`.
3. Tras crear Spec: actualizar `features.json` → `spec_path` y `status: awaiting_gate_1` (`project_ops.md`).
4. Informes: **una línea en chat** con la ruta; contenido completo solo en disco (`progress/README.md`).
5. Las instancias vivas en `proyecto/` pueden divergir del template solo por contenido, no por estructura de secciones.

## Relación con otras plantillas

- Harness (skills, subagentes, workspace): `templates/README.md`, `templates/harness/workspace-state.md.template`
- Memoria (aprendizajes): `templates/memory/MEMORY_ENTRY.md.template`
- Skill de sincronización: `skills/project_ops.md`

*Última revisión: 2026-06-22*
