# SKILL: analizar y documentar stack técnico

## Cuándo usar esta skill

La aplica exclusivamente `tech-analyst.md` en Pre-Fase 0 o en mini-GATE 0 (modo stack congelado).

No se usa para implementar código, escribir Specs ni ejecutar el pipeline SDD+TDD.

## Prerequisitos

- `proyecto/context.md` o petición del humano con contexto suficiente.
- Acceso de lectura a restricciones en `memory/decisions-log.md` si existen.

## Pasos de ejecución

1. Leer `proyecto/context.md`, `memory/decisions-log.md` y la petición.
2. Identificar tipo de aplicación, requisitos no funcionales, restricciones e integraciones.
3. Si el proyecto usa base de datos: documentar motor (p. ej. Oracle), esquema, herramienta de tests (utPLSQL, etc.), comando de compilación/despliegue y convenciones de nombrado. Sin capa BD documentada, `developer.md` no puede aplicar `oracle_plsql/SKILL.md`.
4. Por cada capa del stack, evaluar 1–3 opciones con ventaja, desventaja y esfuerzo.
5. Seleccionar recomendación con justificación explícita.
6. Rellenar `proyecto/stack-tecnico.md` desde `templates/proyecto/stack-tecnico.md.template` si aplica; secciones 1, 2, 3, 5, 6. En §2 incluir: **Verificar proyecto**; filas **Tanda B** (escaneo secretos, audit deps, SAST) con comando real o `N/A` justificado. Dejar sección 4 vacía y sección 7 con `[ ]`.
7. Documentar alternativas descartadas y riesgos con mitigación.
8. Reportar al Orquestador para GATE 0. **No marcar sección 7 como completa** — eso ocurre tras verificación de comandos.

## Salida esperada

- `stack-tecnico.md` actualizado.
- Informe con stack recomendado, alternativas descartadas, riesgos y pendientes de validación humana.

## Manejo de errores

- **Contexto insuficiente:** preguntar al humano antes de recomendar stack.
- **Conflicto con `decisions-log.md`:** señalar y proponer revisión de la decisión previa.
- **Comandos no verificables sin proyecto inicializado:** documentar como pendiente explícito en GATE 0.
