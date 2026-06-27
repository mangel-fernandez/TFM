# SKILL: refactor mínimo manteniendo verde

## Cuándo usar esta skill

La aplica exclusivamente `code-auditor.md` tras todos los `R-nnn` en verde, en Fase B del pipeline.

No agrega funcionalidad ni modifica tests ni Specs.

## Prerequisitos

- Suite completa en verde.
- Informe de `developer.md` y `proyecto/stack-tecnico.md` sección 3.

## Pasos de ejecución

1. Revisar código nuevo en `src/` e `infra/` buscando: magic numbers, nombres pobres, duplicación, funciones largas.
2. **Limitar el alcance (Karpathy §3):** solo refactoriza código que la feature actual tocó. No "mejores" código adyacente, no refactorices cosas que no están rotas. Si detectas dead code no relacionado, menciónalo en el informe — no lo borres.
3. Priorizar cambios de **mayor legibilidad / menor riesgo**.
4. Aplicar **un cambio por iteración**.
5. Tras cada cambio, ejecutar `loop_cycle.md` modo `verify` (o `run-tests.md`).
6. Si un test falla → revertir ese cambio inmediatamente.
7. Registrar mejoras fuera de alcance para futuras Specs.
8. Opcional: aplicar `lint-format.md` al final si está en `stack-tecnico.md`.

## Salida esperada

Código refactorizado, suite en verde, informe de cambios y reversiones.

## Manejo de errores

- **Refactor requiere cambio de comportamiento:** detener y reportar al Orquestador como nueva Spec.
- **Lint rompe tests:** revertir y reportar.
