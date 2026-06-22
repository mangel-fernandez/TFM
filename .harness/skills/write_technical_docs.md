# SKILL: documentación técnica alineada al código

## Cuándo usar esta skill

La aplica `docs-writer.md` en Fase C del pipeline o cuando el humano pide documentar módulos, APIs o flujos.

No actualiza `context.md` ni `stack-tecnico.md` sin aprobación.

## Prerequisitos

- Código implementado y en verde.
- Spec aprobada en `proyecto/docs/` si documenta una feature del pipeline.

## Pasos de ejecución

1. Definir audiencia y tipo de documento (docstring, README de módulo, guía, API).
2. Leer código real en `proyecto/src/` — no documentar suposiciones.
3. Comparar con documentación existente y señalar discrepancias.
4. Documentar el **por qué** y decisiones no obvias; el código cubre el **qué**.
5. Incluir al menos un ejemplo de uso ejecutable o copiable.
6. Verificar que no describe funcionalidad futura como existente.

## Salida esperada

Copiar plantilla según tipo:
- Módulo: `templates/proyecto/docs-module-readme.md.template`
- Endpoint API: `templates/proyecto/docs-api-endpoint.md.template`

Ubicación según `stack-tecnico.md` §3 (`proyecto/docs/`, README de módulo, o docstrings).

## Manejo de errores

- **Código y Spec divergen:** reportar al Orquestador antes de documentar.
- **Función trivial:** omitir documentación extensa.
