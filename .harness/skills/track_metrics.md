# SKILL: track_metrics — observabilidad del pipeline

## Cuándo usar esta skill

El **Orquestador** la ejecuta:
- Al cerrar cada sesión (resumen de métricas).
- Al finalizar un pipeline (feature-dev, hotfix).
- Cuando el humano pregunta por rendimiento o eficiencia del pipeline.

**No usar cuando:**
- La sesión es exploratoria sin cambios en código/tests/docs.
- El pipeline está en mitad de ejecución (solo al cierre de fase o sesión).

## Prerequisitos

- `workspace_state.md` con información de fase, `strikes_count`, `rnn_active`.
- `features.json` con historial de estados.
- `progress/` con informes de subagentes (qa, impl, review, etc.).

## Relación con el pipeline SDD+TDD

Esta skill es **transversal** — no modifica el pipeline, solo observa y registra. Los datos recogidos ayudan a identificar cuellos de botella: loops excesivos, strikes frecuentes por agente/regla, fases lentas.

## Pasos de ejecución

### Paso 1: Recopilar métricas de la sesión

1. Lee `workspace_state.md` — extrae:
   - Fases recorridas y duración estimada (por hora de inicio/fin si está registrada).
   - `strikes_count` por fase.
   - `loop_mode` activos y resueltos.
   - Número de `R-nnn` completados.
2. Lee `features.json` — extrae:
   - Features activas y su estado actual.
   - Número de Gates aprobados/rechazados.
3. Lee `progress/` informes — extrae:
   - Número de iteraciones (loops) por subagente.
   - Causas de strike (si documentadas en informes).

### Paso 2: Calcular indicadores

| Indicador | Fórmula | Umbral saludable |
|---|---|---|
| Loops totales | Suma de iteraciones `fix-code` + `fix-test` + `verify` | < 5 por feature |
| Tasa de strikes | `strikes_count` / total `R-nnn` | < 20% |
| Gates rechazados | Rechazos / total Gates | < 30% |
| Duración por fase | Tiempo entre inicio y fin de fase | — (referencia) |
| Loops por subagente | Iteraciones por subagente | developer < 3, qa < 2 |
| Causas de strike | Agrupar por regla/skill violada | — (detectar patrones) |

### Paso 3: Registrar en fichero de métricas

Persiste en `.harness/metrics/session_{YYYY-MM-DD}.md`:

```markdown
# Métricas — {YYYY-MM-DD}

## Resumen
- Sesión: {duración}
- Pipeline: {feature-dev | hotfix | small}
- Feature: {nombre o ID}
- R-nnn completados: {N} / {total}

## Indicadores
- Loops totales: {N}
- Tasa de strikes: {N}%
- Gates rechazados: {N} / {total}
- Duración por fase: {fase → tiempo}

## Loops por subagente
| Subagente | Loops | Strikes | Causa principal |
|---|---|---|---|

## Observaciones
{patrones detectados, cuellos de botella, recomendaciones}
```

### Paso 4: Reportar al Orquestador

1. Si hay patrones anómalos (tasa de strikes > 30%, loops > 10 por feature) → proponer acción: ajustar skill, añadir regla, revisar Spec.
2. Si el humano pregunta → presentar resumen con tabla y recomendación.

## Salida esperada

Fichero en `.harness/metrics/session_{YYYY-MM-DD}.md` con indicadores calculados.

## Manejo de errores

| Situación | Acción |
|---|---|
| No existe `workspace_state.md` | No registrar métricas — informar al Orquestador. |
| Datos insuficientes en informes | Registrar solo lo disponible, marcar campos como `N/D`. |
| Directorio `metrics/` no existe | Crearlo automáticamente antes de persistir. |
