# SKILL: implementación mínima (TDD, fase verde)

## Cuándo usar esta skill

La aplica **`developer.md`**, invocado **solo por el Orquestador**, cuando existe al menos un test fallido identificado:

| Contexto | Cuándo |
|---|---|
| **LARGE — Fase B** | Tras `qa-engineer.md` confirmar rojo válido para el `R-nnn` activo |
| **SMALL** | Tras localizar test existente que cubre el cambio (`orchestrator.md` → flujo SMALL) — sin Spec formal |

No la ejecuta el Orquestador directamente; delega en `developer.md`.

## Prerequisitos

- Existe al menos un test en rojo, con su mensaje de fallo identificado.
- El framework de testing y el comando de ejecución están documentados en `proyecto/stack-tecnico.md`.

## Pasos de ejecución

1. Ejecutar los tests para capturar el error exacto del test en rojo (**`R-nnn` asignado** en LARGE, o test identificado en SMALL).
2. **Analizar antes de codificar (Karpathy §1):** interpreta el mensaje de fallo. Explicita qué suposición haces sobre la causa raíz. Si hay múltiples enfoques para resolverlo, preséntalos. Si el fallo no es claro, detente y pregunta.
3. Escribir el **código mínimo** en `proyecto/src/` (o `proyecto/infra/` si aplica) necesario para que **ese test** pase, **respetando el estilo existente** del fichero (Karpathy §3).
4. Volver a ejecutar. Si el test asignado sigue en rojo, ajustar el código — nunca el test (loop engineering).
5. Repetir (detectar → diagnosticar → corregir → verificar) hasta verde del test asignado.
6. **No es necesario** que toda la suite esté en verde en este paso — otros `R-nnn` pueden seguir pendientes.
7. **Prohibido implementar features adicionales no solicitadas por el test asignado.**

## Salida esperada

Confirmación de verde, resumen del código añadido, y cualquier ambigüedad que haya requerido asumir algo no especificado.

## Manejo de errores

- **Test sigue en rojo tras intento razonable:** revisa si el problema es tuyo o si el test está mal planteado. Si sospechas del test, repórtalo al Orquestador — no modifiques el test.
- **Dos intentos fallidos sobre el mismo test:** detente. Aplica regla de 2-strikes.
- **Test pasa con trampa (hardcodeo):** no es válido. Repórtalo.

## Ejemplo de uso

> Test en rojo: `AttributeError: Carrito has no attribute 'añadir_producto'`.
> `developer.md` implementa el método `añadir_producto` con la lógica mínima para que el assert del total pase. No añade descuentos ni validación de stock.
