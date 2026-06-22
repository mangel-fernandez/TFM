# memory/ — Gestión del conocimiento acumulado

## Ficheros

| Fichero | Propósito | Quién lo actualiza |
|---|---|---|
| `pending-learnings.md` | Borradores de aprendizaje capturados en caliente | Orquestador (inmediato) |
| `human-preferences.md` | Preferencias **aprobadas** del humano | Humano (agente propone desde pending) |
| `decisions-log.md` | Decisiones técnicas **aprobadas** | Humano (agente propone desde pending) |

## Captura por Gate

| GATE | Momento | Destino si se promueve |
|---|---|---|
| GATE 0 | Rechazo/matización stack | `human-preferences` o `decisions-log` |
| GATE 1 | Rechazo/matización Spec | `human-preferences` |
| GATE 1.5 | Rechazo/matización plan tests | `human-preferences` |
| GATE 2 | Rechazo implementación | `human-preferences` o `decisions-log` |
| Loop 2-strikes | Intervención humana | `decisions-log` o mejora de skill |

## Flujo de aprendizaje

```
Feedback humano → pending-learnings.md (inmediato)
                        ↓ aprobación humana
              human-preferences.md | decisions-log.md
```

Regla completa: `rules/learning_feedback.md`.

## Principios

**Captura inmediata, promoción con aprobación.** `pending-learnings.md` es escribible al instante; los demás ficheros requieren confirmación.

**Las entradas tienen fecha.** Para evaluar vigencia.

**No se borra, se marca.** Entradas obsoletas: `[OBSOLETA]` o `[DESCARTADO]`.

**La memoria es del proyecto, no del agente.** Legible por cualquier agente o persona.
