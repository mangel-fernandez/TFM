# Regla: flujo SDD + TDD estricto (features grandes)

Esta regla se aplica únicamente dentro del pipeline `pipelines/feature-dev.md`, es decir, a features grandes. Para tareas pequeñas, ver `orchestrator.md` → "Tareas pequeñas vs SDD+TDD estricto".

---

## Límites absolutos

1. **Prohibido escribir código lógico en `proyecto/src/` sin que exista un test fallido previo en `proyecto/tests/`.** `developer.md` nunca implementa por adelantado, siempre reacciona a un rojo ya confirmado por `qa-engineer.md`.

2. **Prohibido escribir un test sin que exista una Spec aprobada en `proyecto/docs/`.** `qa-engineer.md` nunca inventa comportamiento, siempre traduce escenarios ya validados en GATE 1.

3. **Formato de Spec:** BDD estricto — Dado / Cuando / Entonces. Sin excepciones de formato dentro de este pipeline.

4. **TDD por escenario:** un `R-nnn` a la vez — qa-engineer crea rojo → developer hace verde → siguiente `R-nnn`.

5. **Loop obligatorio en cada fase:** tras cada intento de corrección, se ejecuta la suite de tests para verificar el resultado. Si falla, se itera (ver `rules/loop_engineering.md`).

## Por qué existe esta regla

Sin este orden, es fácil que el código y los tests se escriban a la vez y terminen reflejando la misma suposición incorrecta. Forzar Spec → rojo → verde garantiza que el test se diseñó pensando en el comportamiento esperado, no en lo que el código ya hace.

## Relación con `rules/global.md`

Esta regla es más estricta que la afirmación general "los tests no son opcionales" de `rules/global.md`. Donde haya conflicto dentro del pipeline de feature grande, esta regla prevalece por ser más específica.
