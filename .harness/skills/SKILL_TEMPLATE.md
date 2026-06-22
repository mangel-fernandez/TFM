# SKILL_TEMPLATE — Plantilla para nuevas skills

> **Formato v2 (recomendado):** carpeta con frontmatter YAML + `references/`.
> Plantilla canónica: `templates/skill/SKILL.md.template`

## Formato v1 (skill simple)

Un único fichero `skills/{nombre}.md` con secciones:

- Cuándo usar / No usar
- Prerequisitos
- Pasos de ejecución
- Salida esperada
- Manejo de errores
- Ejemplo

Ver skills existentes: `classify_task.md`, `implement_to_pass.md`.

## Formato v2 (skill de dominio)

```
skills/{nombre}/
├── SKILL.md           ← implementación o uso principal
├── SKILL_REVIEW.md    ← opcional: revisión
└── references/        ← reglas detalladas
```

Ejemplo: `skills/oracle_plsql/`

## Checklist al crear

1. Elegir v1 o v2 según complejidad.
2. Copiar plantilla desde `templates/`.
3. Rellenar bloque `harness:` (agentes, fase, when/not_when).
4. Actualizar `subagents/agent-bindings.md` y `skills/README.md`.
5. Documentar en subagente(s) afectados.

Ver `templates/README.md`.
