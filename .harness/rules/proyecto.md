# Reglas específicas del proyecto

> Constraints del dominio en `proyecto/`. Se carga después de `rules/global.md`.

## Capa operativa (backlog y trazas)

| Regla | Razón |
|---|---|
| `features.json` y `workspace_state.md` deben estar sincronizados | Evita drift entre backlog y pipeline harness |
| Máximo una feature `in_progress` si `one_feature_at_a_time` | Foco TDD por `R-nnn` |
| Informes de subagentes en `proyecto/progress/`, no solo en chat | Anti-teléfono; evidencia versionada |
| `infra/verify` antes de GATE 2 y cierre de sesión | Verificación ejecutable (`project_ops.md`) |
| `CHECKPOINTS.md` C1–C6 antes de GATE 2 | Criterios objetivos de cierre |

Mapa completo: `proyecto/README.md`

## Reglas específicas de dominio

*Añadir filas copiando `templates/proyecto/project-rule-entry.md.template`.*

| Regla | Razón |
|---|---|

## Excepciones a reglas globales

*Si alguna regla global no aplica, documentar aquí con justificación.*

---

*Última actualización: 2026-06-22*
