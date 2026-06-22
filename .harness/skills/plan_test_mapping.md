# SKILL: planificar mapeo Spec → tests (GATE 1.5)

## Cuándo usar esta skill

La aplica `qa-engineer.md` cuando el Orquestador activa GATE 1.5 opcional (Spec con 5+ escenarios o a petición del humano).

**No escribe tests todavía** — solo propone el plan de traducción.

## Prerequisitos

- Spec aprobada en `proyecto/docs/` con IDs `R-nnn`.
- `proyecto/stack-tecnico.md` sección 3 (convenciones de tests).

## Pasos de ejecución

1. Listar todos los `R-nnn` de la Spec.
2. Por cada escenario, proponer:
   - Nombre del test (incluye `R-nnn`).
   - Archivo destino en `proyecto/tests/`.
   - Asserts previstos (uno por cada "Entonces").
   - Tipo de fallo esperado en fase rojo (ej. `AttributeError`, `AssertionError`).
3. Señalar escenarios ambiguos o que requieran fixtures/helpers.
4. Presentar tabla al humano. **Esperar aprobación** antes de escribir tests.
5. Tras GATE 1.5 aprobado, el **Orquestador** inicia `feature-dev.md` paso 9 — un `R-nnn` por invocación de `derive_tests_from_spec.md`.

## Salida esperada

Copiar `templates/proyecto/plan-test-mapping.md.template` → `proyecto/progress/plan_{name}.md`. Tabla test ↔ R-nnn aprobada por el humano, lista para `derive_tests_from_spec.md`. Chat: `plan_tests -> progress/plan_{name}.md`.

## Manejo de errores

- **Escenario no traducible a assert concreto:** escalar a `spec-architect.md` vía Orquestador.
- **Falta utilidad de test en stack-tecnico:** proponer entrada para sección 3 de `stack-tecnico.md`.
