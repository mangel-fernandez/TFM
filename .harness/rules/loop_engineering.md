# Regla: Loop Engineering — ciclos de corrección iterativa

## Qué es Loop Engineering

Loop Engineering es el proceso iterativo de detectar errores, diagnosticar causas, corregir código y verificar resultados mediante la ejecución de tests. En lugar de aplicar un cambio y darlo por bueno, cada modificación sigue un **ciclo cerrado** que garantiza que solo se acepta cuando la suite de tests lo valida.

## Ciclo básico (obligatorio en toda corrección)

```
[1. DETECTAR] → [2. DIAGNOSTICAR] → [3. CORREGIR] → [4. VERIFICAR] → ¿Verde?
                                                                           │
                                                                        Sí → Fin del loop
                                                                           │
                                                                        No → Volver a 2
```

### 1. DETECTAR
Ejecutar la suite de tests o el test concreto. Capturar el mensaje de error exacto, el tipo de fallo y la traza. No se asume nada: se corre el test primero.

### 2. DIAGNOSTICAR
Analizar la causa raíz del fallo:
- ¿Es un error de sintaxis / importación / tipo? → Error de entorno o planteamiento.
- ¿Es una función no implementada? → Ausencia de lógica (rojo válido).
- ¿Es un resultado incorrecto? → Lógica existente pero incorrecta.
- ¿El test está mal planteado? → Posible falso positivo (requiere escalar al Orquestador).

### 3. CORREGIR
Aplicar la corrección mínima necesaria. Sin cambios especulativos, sin funcionalidad no solicitada. Una sola corrección por iteración.

### 4. VERIFICAR
Ejecutar la suite de tests nuevamente. Si la suite completa está en verde → **loop cerrado**. Si sigue en rojo → volver al paso 2 con el nuevo error.

## Reglas del loop

- **Un cambio por iteración.** No acumules múltiples correcciones sin verificar entre cada una.
- **Nunca modificar el test para que pase** (salvo modo `fix-test` en `qa-engineer.md`). El test es la fuente de verdad del comportamiento esperado.
- **Contador de iteraciones.** El Orquestador registra en `workspace_state.md` el campo `strikes_count` y `loop_mode` del loop activo.

### Definición precisa de 2-strikes

**2-strikes** = 2 ciclos completos (`detectar → diagnosticar → corregir → verificar`) sobre el **mismo error raíz** sin progreso.

| Situación | Acción del contador |
|---|---|
| El error cambia tras una corrección (progreso real) | Reiniciar `strikes_count` a 0 |
| El mismo error persiste tras un ciclo completo | Incrementar `strikes_count` |
| `strikes_count` >= 2 sin progreso | Escalar al humano. Orquestador: `features.json` → `blocked`, §4 `workspace_state`, STOP pipeline (`project_ops.md`). No hay tercera iteración automática |

**No confundir con:** número de invocaciones del subagente. Un subagente puede invocarse varias veces; lo que cuenta son los ciclos sin progreso sobre el mismo fallo.

- **Loop dentro del pipeline.** En el pipeline `feature-dev.md`, cada subagente aplica su propio loop interno antes de entregar el control al siguiente subagente.

## Aprendizaje en cada loop

Cada intervención del humano en un loop (2-strikes, pista para resolver un fallo, corrección manual) se captura como aprendizaje:

- **Si el humano interviene por 2-strikes:** registrar primero en `memory/pending-learnings.md` (`capture_learning.md`); proponer promoción a `decisions-log.md` si el patrón es recurrente.
- **Si el humano da una pista para resolver:** registrar la heurística de diagnóstico en la regla o skill correspondiente.
- **Si el humano dice "esto ya lo vimos antes":** registrar el patrón recurrente en `memory/decisions-log.md`.

Ver `rules/learning_feedback.md` para el protocolo completo.

## Integración con subagentes

| Subagente | Loop aplica en | Propósito del loop |
|---|---|---|
| `qa-engineer.md` | Escritura de tests | Cada test debe fallar por la razón correcta (ausencia de lógica). Si falla por error de sintaxis, se itera. |
| `developer.md` | Implementación | Cada test en rojo debe pasar a verde. Si no pasa, se diagnostica y corrige hasta verde o 2-strikes. |
| `code-auditor.md` | Refactor | Tras cada refactor, la suite debe seguir en verde. Si se rompe, se revierte el cambio inmediatamente. |

## Cuándo NO aplicar Loop Engineering

- En cambios puramente cosméticos o de documentación que no tocan lógica.
- En tareas de exploración o diseño donde no hay tests que ejecutar.
- Cuando el humano indica explícitamente que no se requiere verificación — **solo para tareas de análisis o diseño**, nunca para código de producción con lógica de negocio (los tests son obligatorios según `rules/global.md` y `rules/corporate-policies.md`).
