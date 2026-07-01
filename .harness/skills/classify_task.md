# SKILL: clasificar tarea — multi-ruta (HOTFIX, SMALL, LARGE, DB-HEAVY, REFACTOR, DOCS)

## Cuándo usar esta skill

El Orquestador la ejecuta **siempre** al recibir una petición, antes de enrutar a subagentes o al pipeline.

**No usar cuando:**
- El humano ya ha especificado explícitamente qué ruta seguir — respetar su decisión.
- Es un mensaje de seguimiento dentro de una tarea ya clasificada (continuar con el pipeline activo).

## Prerequisitos

- Petición del humano (explícita o implícita en el mensaje).
- `proyecto/context.md` si existe (contexto del proyecto).

## Tabla de clasificación multi-ruta

| Señal | HOTFIX | SMALL | LARGE | DB-HEAVY | REFACTOR | DOCS |
|---|---|---|---|---|---|---|
| Bug en producción | Sí (confirmado) | No | No | No | No | No |
| Alcance (ficheros/módulos) | 1 fichero, 1 función | 1 fichero o 1 función | 2+ módulos o ficheros | 1+ tablas/migraciones | 2+ ficheros (solo estructura) | Solo ficheros `.md` |
| Comportamiento nuevo para usuario | No | No | Sí | Sí (datos) | No | No |
| Cambio de contrato/API pública | No (parche interno) | No | Sí | — | No (refactor interno) | No |
| Auth, pagos, datos sensibles | — | — | Siempre LARGE | Siempre DB-HEAVY | — | — |
| Requiere Spec nueva en `proyecto/docs/` | No | No | Sí | Sí | No | No |
| Trade-offs de diseño relevantes | No | No | Sí | Sí (BD) | Sí (solo estructurales) | No |
| Nuevas tablas / migraciones / esquema BD | No | No | — | Sí | No | No |
| Modifica `src/` o `tests/` | Sí (mínimo) | Sí | Sí | Sí | Sí (solo reestructura) | No |
| Urgencia temporal | < 30 min resolución | — | — | — | — | — |
| Test de regresión necesario | Sí (antes del fix) | Depende | Sí | Sí | Sí (suite completa) | No |
| Deploy inmediato | Sí | Opcional | No (tras GATE 2) | No (tras GATE 2) | No | No |

## Lógica de clasificación

1. **HOTFIX** si: bug confirmado en producción + alcance ≤ 1 fichero/función + parche sin cambiar API pública + requiere test de regresión + deploy inmediato. Si hay duda → **SMALL** (no saltar a hotfix sin confirmación).
2. **REFACTOR** si: solo reestructura código existente + sin nuevo comportamiento + tests pasan tras cambios. Si hay duda → **SMALL**.
3. **DOCS** si: solo ficheros `.md` + sin cambios en `src/` o `tests/`. Si hay duda → **SMALL**.
4. **LARGE** si: cualquier señal apunta a LARGE (comportamiento nuevo, cambio de API, auth/pagos, Spec nueva).
5. **DB-HEAVY** si: la feature introduce nuevas tablas, migraciones Alembic, optimización de queries con impacto BD, o cambios en esquema que requieren database-reviewer en Fase A. Siempre es LARGE + database-reviewer. **No es un pipeline separado**: sigue `feature-dev.md` con `database-reviewer` obligatorio desde el paso 3.7 (Fase A diseño de esquema) y el paso 11.5 (Fase B optimización).
6. **SMALL** por defecto: no cumple criterios de las demás rutas.
7. Si hay duda → **LARGE** (conservador).

## Salida esperada

```
## Clasificación
- Tipo: HOTFIX | SMALL | LARGE | DB-HEAVY | REFACTOR | DOCS
- Justificación: [una línea]
- Pipeline/Skill: directo | feature-dev.md (3 Gates HITL) | pipelines/hotfix.md | database-reviewer + feature-dev.md | skills/minimal_refactor.md | skills/write_technical_docs.md
```

## Routing según clasificación

| Tipo | Pipeline / Skill | Subagentes involucrados |
|---|---|---|
| HOTFIX | `pipelines/hotfix.md` | developer, qa-engineer (opcional), docs-writer (post-hoc) |
| SMALL | Directo (ver `orchestrator.md`) | developer (o subagente según dominio) |
| LARGE | `pipelines/feature-dev.md` | Todos (SDD+TDD completo) |
| DB-HEAVY | `database-reviewer` + `pipelines/feature-dev.md` | database-reviewer, luego todos (SDD+TDD completo) |
| REFACTOR | `skills/minimal_refactor.md` | code-auditor |
| DOCS | `skills/write_technical_docs.md` | docs-writer |

## Manejo de errores

- **Petición ambigua:** pregunta al humano antes de clasificar.
- **Scope creep detectado mid-task:** reclasifica a LARGE y abre pipeline formal.
- **HOTFIX que escala:** si tras diagnosticar el hotfix requiere cambios en 2+ módulos o cambio de API → reclasificar a SMALL o LARGE.
