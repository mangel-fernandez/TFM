# SKILL: capturar aprendizaje (feedback humano + auto-detección)

## Cuándo usar esta skill

La aplican **todos los subagentes** y el Orquestador, con **dos disparadores**:

1. **Feedback humano** — el humano da feedback en Gates, loops, aclaraciones o correcciones. Ver protocolo completo en `rules/learning_feedback.md`.
2. **Auto-detección de candidato harness** — el propio agente identifica, durante el trabajo, un comportamiento, decisión o proceso susceptible de convertirse en regla o skill del harness. Criterios para que califique (filtran ruido):
   - **Candidato a regla** (`rules/`): costó un incidente real, o el mismo patrón se repitió ≥2 veces, y es formulable como restricción de comportamiento.
   - **Candidato a skill** (`skills/`): procedimiento replicable con pasos concretos que otro proyecto reutilizaría tal cual.
   - Lo que no cumpla ninguno de los dos → destino `decisions-log.md` (decisión normal), no candidato harness.

**Capturar es barato; proponer, no**: la auto-detección solo escribe la entrada — no interrumpe la tarea en curso ni abre debate con el humano en ese momento. La propuesta se agrupa en los puntos de pausa (GATE 2 y cierre de sesión — ver `gate_checkpoint.md` y `project_ops.md`).

## Prerequisitos

- Disparador 1: feedback del humano identificado (texto, rechazo de Gate, corrección manual, pista en 2-strikes).
- Disparador 2: candidato que cumple los criterios de arriba, con su origen concreto (incidente, repetición) identificable.

## Pasos de ejecución

1. Identificar origen: GATE 0 / GATE 1 / GATE 2 / loop / aclaración / **auto-detección**.
2. Redactar entrada con `templates/memory/MEMORY_ENTRY.md.template`. Si es auto-detección, etiquetar el título con **[candidato harness]** e indicar en el cuerpo el criterio que cumple (incidente/repetición → regla; procedimiento replicable → skill).
3. Escribir **inmediatamente** en `memory/pending-learnings.md`.
4. Si la entrada afecta reglas o skills del harness → marcar destino propuesto (`rules/` o `skills/`) y **no editar el harness** sin aprobación humana explícita. El agente propone; nunca se auto-instala una regla que lo gobierna.
5. Notificar al Orquestador si el subagente no puede continuar sin aclaración.

## Salida esperada

Entrada nueva en `pending-learnings.md`. El Orquestador propone promoción a `human-preferences.md`, `decisions-log.md`, `rules/` o `skills/` — siempre tras aprobación humana; los candidatos harness se presentan agrupados en GATE 2 o cierre de sesión con su origen y coste/beneficio.

## Manejo de errores

- **Duda de clasificación:** usar `decisions-log.md` como destino propuesto.
- **Feedback contradictorio con decisión previa:** registrar ambos y escalar al humano.
- **Tentación de proponer en mitad de la tarea:** resistirla — capturar y seguir; el momento de proponer es el punto de pausa.
