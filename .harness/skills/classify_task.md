# SKILL: clasificar tarea (pequeña vs feature grande)

## Cuándo usar esta skill

El Orquestador la ejecuta **siempre** al recibir una petición, antes de enrutar a subagentes o al pipeline.

## Prerequisitos

- Petición del humano (explícita o implícita en el mensaje).
- `proyecto/context.md` si existe (contexto del proyecto).

## Pasos de ejecución

1. Lee la petición y, si existe, `proyecto/context.md`.
2. Evalúa cada señal de la tabla:

| Señal | Tarea pequeña (SMALL) | Feature grande (LARGE) |
|---|---|---|
| Módulos/ficheros afectados | 1 fichero o 1 función | 2+ módulos o ficheros |
| Comportamiento nuevo para el usuario | No | Sí |
| Cambio de contrato/API pública | No | Sí |
| Requiere Spec nueva en `proyecto/docs/` | No | Sí |
| Trade-offs de diseño relevantes | No | Sí |
| Auth, pagos o datos sensibles | — | Siempre LARGE |

3. Si **cualquier** señal apunta a LARGE → clasifica como **LARGE**.
4. Si hay duda → **LARGE** (conservador).
5. Registra en `workspace_state.md`: `task_classification` y `classification_reason` (una línea).

## Salida esperada

```
## Clasificación
- Tipo: SMALL | LARGE
- Justificación: [una línea]
- Pipeline: directo | feature-dev.md (3 Gates HITL + GATE 1.5 opcional)
```

## Manejo de errores

- **Petición ambigua:** pregunta al humano antes de clasificar como SMALL.
- **Scope creep detectado mid-task:** reclasifica a LARGE y abre pipeline formal.
