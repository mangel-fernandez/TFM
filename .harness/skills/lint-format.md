# SKILL: linting y formateo de código

## Cuándo usar esta skill

Se activa cuando:
- Se acaba de modificar código y antes de darlo por terminado.
- El humano pide "formatea esto".
- Paso previo a pasar código al subagente `reviewer.md`.

No se usa para revisión de lógica o arquitectura.

## Prerequisitos

- Linter y formateador identificados en `proyecto/stack-tecnico.md`.
- Configuración del linter presente en el proyecto.

## Pasos de ejecución

1. Lee `proyecto/stack-tecnico.md` para identificar herramientas de lint/formato.
2. Ejecuta primero en modo *check* para ver el alcance de los problemas.
3. Si los cambios son automáticos y seguros, aplícalos directamente.
4. Si requieren juicio, repórtalos sin aplicar.

## Salida esperada

Problemas encontrados, cuántos corregidos automáticamente, cuántos pendientes de decisión humana.

## Manejo de errores

- **Herramienta no instalada:** repórtalo, no instales sin confirmar.
- **Configuración ausente:** no la inventes, pregunta.
- **Autofix que altera lógica:** no lo apliques, repórtalo.
