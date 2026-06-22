# SKILL: diseño técnico multi-módulo

## Cuándo usar esta skill

La aplica `architect.md` en Fase A, **después** de Spec preliminar de `spec-architect.md` y **antes** de GATE 1, cuando la feature afecta 2+ módulos.

No sustituye escenarios BDD ni escribe código de producción.

## Prerequisitos

- Spec preliminar en `proyecto/docs/`.
- `proyecto/stack-tecnico.md` y `memory/decisions-log.md`.

## Pasos de ejecución

1. Reformular el problema en una frase.
2. Identificar módulos, interfaces y dependencias afectadas.
3. Proponer 1–3 enfoques con trade-offs (resuelve / compromete / esfuerzo).
4. Recomendar uno alineado con decisiones previas.
5. Desglosar plan de implementación en pasos ordenados.
6. Señalar riesgos técnicos y mitigaciones.
7. Entregar el diseño al Orquestador siguiendo `templates/proyecto/technical-design.md.template`. **`spec-architect.md` integra** la sección **"Notas de diseño"** en el doc de Spec en `proyecto/docs/` (el architect no escribe ficheros).

## Salida esperada

Sección "Notas de diseño" en la Spec, lista para revisión humana en GATE 1.

## Manejo de errores

- **Conflicto con stack-tecnico:** escalar a `tech-analyst.md` (mini-GATE 0).
- **Decisión de alto impacto sin consenso:** presentar opciones al humano, no decidir solo.
