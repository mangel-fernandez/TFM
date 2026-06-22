# SKILL: refactor mínimo manteniendo verde

## Cuándo usar esta skill

La aplica exclusivamente `code-auditor.md` tras todos los `R-nnn` en verde, en Fase B del pipeline.

No agrega funcionalidad ni modifica tests ni Specs.

## Prerequisitos

- Suite completa en verde.
- Informe de `developer.md` y `proyecto/stack-tecnico.md` sección 3.

## Pasos de ejecución

1. Revisar código nuevo en `src/` e `infra/` buscando: magic numbers, nombres pobres, duplicación, funciones largas.
2. Priorizar cambios de **mayor legibilidad / menor riesgo**.
3. Aplicar **un cambio por iteración**.
4. Tras cada cambio, ejecutar `loop_cycle.md` modo `verify` (o `run-tests.md`).
5. Si un test falla → revertir ese cambio inmediatamente.
6. Registrar mejoras fuera de alcance para futuras Specs.
7. Opcional: aplicar `lint-format.md` al final si está en `stack-tecnico.md`.

## Salida esperada

Código refactorizado, suite en verde, informe de cambios y reversiones.

## Manejo de errores

- **Refactor requiere cambio de comportamiento:** detener y reportar al Orquestador como nueva Spec.
- **Lint rompe tests:** revertir y reportar.
