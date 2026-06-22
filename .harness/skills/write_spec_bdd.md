# SKILL: escribir Spec BDD con IDs R-nnn

## Cuándo usar esta skill

La aplica exclusivamente `spec-architect.md` en Fase A del pipeline `feature-dev.md`.

No se usa para escribir tests, código ni diseño técnico detallado (eso es `architect.md`).

## Prerequisitos

- Petición del humano y `proyecto/context.md`.
- `proyecto/stack-tecnico.md` completo (solo para contexto de dominio, no para detalles de implementación).

## Pasos de ejecución

1. Reformular el problema en una frase en la sección Contexto.
2. Descomponer en requerimientos con IDs secuenciales `R-001`, `R-002`, …
3. Por cada requerimiento, escribir al menos un escenario **Dado / Cuando / Entonces** autocontenido.
4. Incluir casos límite relevantes (vacío, error, input inválido) como escenarios o sección dedicada.
5. Definir explícitamente **Fuera de alcance**.
6. Si extiende código existente, leer `src/` y `tests/` en solo lectura para no contradecir comportamiento actual.
7. Guardar copiando `templates/proyecto/spec-bdd.md.template` → `proyecto/docs/specs/{name}.md`. Completar sección **Implicaciones de seguridad** si aplica. Reportar ruta al Orquestador para `features.json` y GATE 1.

## Salida esperada

Spec en formato estándar (ver `spec-architect.md`) con trazabilidad `R-nnn` lista para traducir a tests.

## Manejo de errores

- **Requisito ambiguo:** no improvisar. Listar preguntas abiertas para el humano en GATE 1.
- **Mezcla comportamiento + implementación:** reescribir en términos observables.
- **Sin IDs R-nnn:** bloquear entrega — la trazabilidad es obligatoria.
