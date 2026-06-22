# SKILL: ejecutar y validar tests

## Cuándo usar esta skill

Se activa cuando:
- Se acaba de modificar código y hay que confirmar que no se ha roto nada.
- El humano pide "ejecuta los tests".
- Como último paso de cualquier pipeline antes de cerrar una tarea.

No se usa para *escribir* tests nuevos — eso es trabajo de `tester.md` o `qa-engineer.md`.

## Prerequisitos

- Framework de testing identificado en `proyecto/stack-tecnico.md`.
- Dependencias del proyecto instaladas.

## Pasos de ejecución

1. Lee `proyecto/stack-tecnico.md` para identificar el comando de test (sección 2).
2. Si no está documentado → **detente y escala al Orquestador**. No busques en `package.json` ni otros ficheros como fallback (ver `rules/global.md`).
3. Ejecuta los tests en modo no interactivo.
4. Si todos pasan: confirma al humano (cuántos tests, tiempo).
5. Si algún test falla:
   - No los marques como skip ni los borres.
   - Identifica si el fallo es por el cambio reciente o preexistente.
   - Reporta el error completo, no resumido.

**Orquestador antes de GATE 2:** además de esta skill, ejecutar `infra/verify` vía `project_ops.md` (estructura del proyecto + tests).

## Salida esperada

Resumen claro: tests ejecutados, pasados, fallados, y detalle de cada fallo.

## Manejo de errores

- **Comando no encontrado:** no asumas un comando genérico. Pregunta al humano.
- **Fallo de entorno:** repórtalo como bloqueante.
- **Tests que cuelgan:** repórtalo, no esperes sin informar.
