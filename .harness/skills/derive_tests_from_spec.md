# SKILL: derivar tests desde la Spec (SDD → TDD)

## Cuándo usar esta skill

La aplica exclusivamente `qa-engineer.md`, en la Fase B del pipeline `feature-dev.md`, cuando la feature está en `in_progress` (tras GATE 1 aprobado, o tras GATE 1.5 si aplicó). Traduce una Spec ya aprobada en tests fallidos.

No se usa fuera del pipeline SDD+TDD estricto.

## Prerequisitos

- Existe una Spec aprobada (GATE 1 superado; GATE 1.5 aprobado si aplicó) en `proyecto/docs/`, en formato Dado/Cuando/Entonces.
- El framework de testing está identificado en `proyecto/stack-tecnico.md`.

## Pasos de ejecución

1. Leer la Spec en `proyecto/docs/` y el **`R-nnn` activo** asignado por el Orquestador.
2. Leer la herramienta de testing en `stack-tecnico.md`.
3. **Explicitar suposiciones (Karpathy §1):** antes de escribir el test, identifica los bordes del escenario — qué datos de entrada cubre, qué no cubre, y qué supuestos estás haciendo sobre el comportamiento esperado. Si el escenario es ambiguo, preséntalo al Orquestador.
4. Crear un test aislado para ese escenario en `proyecto/tests/`, con el ID en el nombre.
5. Asegurar que los asserts mapean 1:1 con los "Entonces" de ese escenario.
6. Ejecutar la suite. **Objetivo:** confirmar rojo válido para ese test.
7. Si el test no falla por la razón correcta, aplicar loop modo `fix-test`.

## Salida esperada

Lista de tests creados con su ubicación, confirmación de rojo, y mensaje de fallo exacto de cada test.

## Manejo de errores

- **Test "falla" por error de sintaxis/import:** no es un rojo válido. Corrígelo (loop).
- **Escenario ambiguo:** repórtalo al Orquestador, no lo inventes.
- **Framework de testing ausente en stack-tecnico.md:** detente, no asumas uno por defecto.

## Ejemplo de uso

> Spec aprobada: "Dado un carrito vacío, cuando se añade un producto, entonces el total refleja su precio."
> `qa-engineer.md` crea `test_carrito_total_tras_anadir_producto`, que falla con `AttributeError: Carrito has no attribute 'añadir_producto'` — rojo válido.
