# SKILL: tests de cobertura (sin Spec nueva)

## Cuándo usar esta skill

La aplica `tester.md` **fuera** del pipeline SDD+TDD estricto: cobertura de código existente, regresión, infraestructura.

**Prohibido** para lógica de negocio nueva sin Spec aprobada — usar `qa-engineer.md` + `derive_tests_from_spec.md`.

## Prerequisitos

- Código existente en `proyecto/src/`.
- `proyecto/stack-tecnico.md` sección 3 (framework y convenciones de tests).

## Pasos de ejecución

1. Identificar módulo o función objetivo.
2. Leer código y enumerar comportamientos observables **ya implementados**.
3. Escribir tests Arrange-Act-Assert con nombres descriptivos.
4. Ejecutar con `run-tests.md`. Objetivo: verde (no rojo — no es pipeline TDD).
5. Si se detecta bug: reportar, no corregir código de producción.

## Salida esperada

Tests nuevos en `proyecto/tests/`, suite en verde. Persistir informe con `templates/proyecto/report-coverage.md.template` → `proyecto/progress/coverage_{scope}.md`.

## Manejo de errores

- **Comportamiento nuevo solicitado:** escalar al Orquestador para abrir pipeline con Spec.
- **Test requiere cambiar producción para ser testeable:** proponer al humano antes de modificar `src/`.
