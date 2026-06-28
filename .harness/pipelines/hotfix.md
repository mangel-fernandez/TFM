# Pipeline: hotfix — parche urgente en producción

Flujo acelerado para bugs confirmados en producción que requieren resolución en < 30 minutos. Sin Spec formal, sin architect, sin GATE 1 ni 1.5.

**NO usar para:** features nuevas, refactors, cambios de API pública, bugs no confirmados en producción. En esos casos → `classify_task.md` reclasifica.

## Paradigma

- **Test de regresión primero:** escribir test que reproduzca el bug antes de tocar código.
- **Cirugía mínima:** parche limitado al mínimo necesario para restaurar comportamiento correcto.
- **Deploy inmediato:** tras verificación, deploy sin esperar ciclo SDD completo.
- **Docs post-hoc:** documentar la causa raíz y el fix después del deploy.

## Subagentes y dominio exclusivo

| Subagente | Escribe en | No puede tocar |
|---|---|---|
| `developer.md` | `proyecto/src/` (fix), `proyecto/tests/` (test de regresión) | `proyecto/docs/` |
| `qa-engineer.md` (opcional) | `proyecto/tests/` (si el bug requiere test complejo) | `proyecto/src/`, `docs/` |
| `docs-writer.md` | `proyecto/docs/` (post-hoc) | `proyecto/src/`, `tests/` |

## Fases

### Fase 0 — Diagnóstico y test de regresión

1. Orquestador invoca `developer.md` con: descripción del bug + stack-tecnico.md + contexto de producción.
2. Developer escribe test que reproduce el bug (unittest o integración, el mínimo necesario). El test debe fallar (rojo) antes del fix.
3. Developer registra en `workspace_state.md`: `hotfix_active = true`, `hotfix_bug` = descripción una línea.
4. **Si el test requiere lógica de test compleja** (mocks, fixtures, integración con servicios externos) → Orquestador puede invocar `qa-engineer.md` para el test.
5. **Si el bug no se reproduce en test** → STOP. No hay hotfix. Reclasificar como SMALL (investigación) o devolver al humano con diagnóstico.

### Fase 1 — Fix y verificación

6. Developer aplica el fix mínimo en `proyecto/src/`. Solo toca los ficheros necesarios para resolver el bug.
7. Verifica:
   - Test de regresión en verde.
   - Suite completa en verde (`run-tests.md`).
   - Lint sin errores nuevos (`lint-format.md`).
8. **Si el fix requiere cambios en 2+ módulos o modifica API pública** → STOP. Reclasificar a SMALL o LARGE (el hotfix no escala). Devolver al humano.

### Fase 2 — Deploy

9. Orquestador aplica `deploy-check.md` con confirmación humana explícita.
10. Tras deploy exitoso:

### Fase 3 — Documentación post-hoc

11. Orquestador invoca `docs-writer.md` para documentar:
    - Causa raíz del bug.
    - Descripción del fix.
    - Test de regresión añadido.
    - (Opcional) entrada en `CHANGELOG.md` o similar.
12. Orquestador registra en `workspace_state.md`: `hotfix_active = false`.
13. Si aplica, propone entrada en `memory/decisions-log.md` con la lección aprendida.
14. Propone promoción de aprendizaje a `human-preferences.md` si la causa raíz es recurrente.

## GATES

- **No hay GATE 0, 1, 1.5** — el humano ya confirmó el bug en producción al solicitar el hotfix.
- **GATE 2 simplificado:** Orquestador pregunta *"¿Verificas el fix en producción?"* — opcional, solo si el humano quiere confirmar antes del deploy.

## Manejo de errores

| Situación | Acción |
|---|---|
| Bug no reproducible en test | STOP hotfix. Reclasificar SMALL. Devolver diagnóstico al humano. |
| Fix requiere 2+ módulos o cambio de API | STOP hotfix. Reclasificar LARGE o SMALL. |
| Test de regresión rompe otro test | Developer corrige o reclasificar LARGE si el alcance crece. |
| Deploy falla | Devolver error al humano con diagnóstico. No reintentar automáticamente. |
