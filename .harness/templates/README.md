# templates/ — Plantillas del harness

Plantillas canónicas para crear artefactos nuevos con formato homogéneo (frontmatter YAML + cuerpo Markdown + integración SDD+TDD).

## Cuándo usar cada plantilla

| Plantilla | Destino | Quién crea |
|---|---|---|
| `skill/SKILL.md.template` | `.harness/skills/{nombre}/SKILL.md` | Humano (petición explícita) |
| `skill/reference.md.template` | `.harness/skills/{nombre}/references/*.md` | Humano |
| `subagent/SUBAGENT.md.template` | `.harness/subagents/{nombre}.md` | Humano |
| `rule/RULE.md.template` | `.harness/rules/{nombre}.md` | Humano |
| `memory/MEMORY_ENTRY.md.template` | Entradas en `pending-learnings`, `decisions-log` | Agente → humano aprueba |
| `harness/workspace-state.md.template` | `.harness/workspace_state.md` | Orquestador |
| `pipeline/PIPELINE.md.template` | `.harness/pipelines/{nombre}.md` | Humano |
| `proyecto/*` | `proyecto/` (backlog, progress, specs, informes) | Agentes — ver `proyecto/README.md` |

## Artefactos operativos en `proyecto/`

Plantillas canónicas en **`templates/proyecto/`** — índice: `templates/proyecto/README.md`.

| Plantilla | Instancia en repo |
|---|---|
| `context.md.template` | `proyecto/context.md` |
| `stack-tecnico.md.template` | `proyecto/stack-tecnico.md` |
| `features.json.template` | `proyecto/features.json` |
| `progress-current.md.template` | `proyecto/progress/current.md` |
| `plan-test-mapping.md.template` | `proyecto/progress/plan_{name}.md` |
| `technical-design.md.template` | `proyecto/progress/design_{name}.md` |
| `env.example.template` | `proyecto/.env.example` |
| `stack-analysis.md.template` | `proyecto/progress/stack_analysis.md` |
| `escalate-scope.md.template` | `proyecto/progress/escalate_{name}.md` |
| `pre-action-plan.md.template` | `proyecto/progress/pre_action_{name}.md` |
| `docs-module-readme.md.template` | `proyecto/docs/` o README de módulo |
| `project-rule-entry.md.template` | Fila en `.harness/rules/proyecto.md` |
| `gate-decision.md.template` | `proyecto/progress/gate{N}_{name}.md` |
| `CHECKPOINTS.md.template` | `proyecto/CHECKPOINTS.md` |
| `spec-bdd.md.template` | `proyecto/docs/specs/{name}.md` |
| `report-*.md.template` | `proyecto/progress/*_{name}.md` |
| `report-coverage.md.template` | `proyecto/progress/coverage_{name}.md` |
| `workspace-state.md.template` | `.harness/workspace_state.md` |

Skill de sincronización: `skills/project_ops.md`. Mapa: `proyecto/README.md`.

## Formato de skill (estándar v2)

Inspirado en skills con carpeta + `references/` (ej. `skills/oracle_plsql/`):

```
skills/{nombre_skill}/
├── SKILL.md              ← implementación / uso principal
├── SKILL_REVIEW.md       ← opcional: revisión o auditoría
└── references/           ← reglas detalladas por categoría
    ├── categoria_a.md
    └── categoria_b.md
```

Skills simples sin referencias pueden seguir siendo un único fichero `.md` en `skills/` (ej. `classify_task.md`).

## Checklist al crear un artefacto

1. Copiar plantilla correspondiente.
2. Rellenar frontmatter `harness:` (agentes, fase pipeline, prerequisitos).
3. Documentar **cuándo NO usar** (obligatorio).
4. Actualizar `subagents/agent-bindings.md`.
5. Actualizar `skills/README.md` o `subagents/README.md`.
6. Si afecta Gates o dominios: `pipelines/feature-dev.md`, `agents.md` y `subagents/README.md`.

## Migración gradual

Las skills existentes en formato plano (`skills/*.md`) siguen válidas. Las nuevas skills de dominio (SQL, seguridad, etc.) deben preferir **carpeta + references/**.

*Última revisión: 2026-06-22*
