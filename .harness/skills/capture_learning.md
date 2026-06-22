# SKILL: capturar aprendizaje desde feedback humano

## Cuándo usar esta skill

La aplican **todos los subagentes** y el Orquestador cuando el humano da feedback en Gates, loops, aclaraciones o correcciones.

Ver protocolo completo en `rules/learning_feedback.md`.

## Prerequisitos

- Feedback del humano identificado (texto, rechazo de Gate, corrección manual, pista en 2-strikes).

## Pasos de ejecución

1. Identificar origen: GATE 0 / GATE 1 / GATE 2 / loop / aclaración.
2. Redactar entrada con `templates/memory/MEMORY_ENTRY.md.template`.
3. Escribir **inmediatamente** en `memory/pending-learnings.md`.
4. Si el feedback afecta reglas o skills del harness → marcar destino propuesto y **no editar** sin aprobación humana.
5. Notificar al Orquestador si el subagente no puede continuar sin aclaración.

## Salida esperada

Entrada nueva en `pending-learnings.md`. El Orquestador propone promoción a `human-preferences.md` o `decisions-log.md` tras aprobación.

## Manejo de errores

- **Duda de clasificación:** usar `decisions-log.md` como destino propuesto.
- **Feedback contradictorio con decisión previa:** registrar ambos y escalar al humano.
