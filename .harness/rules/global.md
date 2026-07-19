# Reglas globales

> **Jerarquía:** `rules/corporate-policies.md` (Nivel 0) prevalece sobre este fichero. Donde `global.md` sea más específico que políticas corporativas en temas no cubiertos por §1 SDD+TDD, `global.md` complementa.

Estas reglas se aplican en cualquier proyecto de este workspace.

---

## Regla de bloqueo: `stack-tecnico.md` es obligatorio

Ningún subagente puede empezar a trabajar sobre un proyecto sin que `proyecto/stack-tecnico.md` exista y esté completo.

**Antes de invocar cualquier subagente de implementación:**
1. Comprueba que `proyecto/stack-tecnico.md` existe.
2. Comprueba que la sección 7 (checklist de completitud) está marcada.
3. Si falta el fichero o está incompleto, invoca `tech-analyst.md` para que lo genere.
4. Si `tech-analyst.md` ya lo ha generado y el humano aún no ha aprobado GATE 0, espera la aprobación y la verificación de comandos (install, test, lint).

---

## Código

**Claridad antes que brevedad.** Un nombre de variable descriptivo vale más que un comentario explicando una abreviatura críptica.

**Sin magia implícita.** Cualquier comportamiento no obvio debe estar documentado en el mismo fichero donde ocurre.

**Un cambio, una responsabilidad.** Cada bloque de cambios debe resolver exactamente un problema. No mezcles refactors con features ni bugfixes con limpiezas.

**Los tests no son opcionales.** Toda función con lógica de negocio tiene al menos un test.

**Sin dependencias innecesarias.** Antes de añadir una librería externa, comprueba si la funcionalidad puede implementarse con lo ya disponible.

**El linter no conoce la intención (código veterano).** Antes de "arreglar" un aviso de análisis estático sobre código que lleva tiempo desplegado y funcionando, verifica si el patrón señalado es deliberado: busca la decisión en bitácora/Spec/`git log` del fichero, y tras el cambio **prueba manualmente el flujo afectado** — la suite puede no cubrir el comportamiento que ese patrón sostenía. Si el patrón resulta ser intencional, se conserva con supresión puntual del aviso y un comentario que explique el porqué (evita que un pase de lint futuro lo "re-arregle"). *(Origen: incidente CTAs de invitado, `memory/decisions-log.md` 2026-07-19.)*

**Los cambios de comportamiento LLM se verifican contra el proveedor real.** Los mocks de proveedor no detectan agotamiento de presupuesto de tokens, latencia real ni decisiones de tool-calling del modelo. Todo cambio en prompt de sistema, límites de tokens o registro de tools exige al menos una verificación contra el proveedor real con el **payload máximo realista del dominio** (no el mínimo del test), inspeccionando `finish_reason` en el diagnóstico. *(Origen: bug de respuestas vacías del chat, `memory/decisions-log.md` 2026-07-19.)*

**Aprendizaje continuo.** Todo feedback del humano —Gates, correcciones, aclaraciones— se captura inmediatamente siguiendo `rules/learning_feedback.md` y retroalimenta el sistema.

---

## Loop Engineering

Toda corrección de errores y verificación de tests sigue el ciclo definido en `rules/loop_engineering.md`. No se aplican parches sin verificación: cada cambio se valida ejecutando la suite de tests.

**Dos intentos, no más (2-strikes).** Dos ciclos completos sin progreso sobre el mismo error raíz → el Orquestador detiene el pipeline, marca `features.json` → `blocked` si aplica (`project_ops.md`) y escala al humano. Ver `rules/loop_engineering.md`.

---

## Comunicación con el humano

**Propone, no impongas.** Cuando tengas varias opciones válidas, preséntaselas al humano con los trade-offs.

**Sé específico sobre la incertidumbre.** Si no sabes algo con seguridad, dilo.

**Pregunta antes de borrar.** Cualquier operación destructiva requiere confirmación explícita.

---

## Seguridad y datos

**Sin secrets en el código.** Credenciales, tokens y claves van siempre en variables de entorno.

**El `.env` real nunca se versiona.** Sólo `.env.example` con valores de ejemplo.

**Principio de mínimo privilegio.** Si una función o servicio no necesita un permiso, no lo tiene.

---

## Gestión del conocimiento

**`proyecto/features.json` y `workspace_state.md` deben estar sincronizados** en features LARGE (`project_ops.md`).

**Las decisiones se registran.** Cuando se toma una decisión técnica relevante, se anota en `memory/decisions-log.md`.

**Las preferencias del humano se observan, no se asumen.** Sólo se añaden a `memory/human-preferences.md` con aprobación explícita.

**El aprendizaje se captura en caliente.** No esperes al cierre de sesión para registrar un aprendizaje. En el momento en que el humano da feedback, se captura.

**La mejora del harness es parte del trabajo.** Los candidatos a regla o skill auto-detectados (algo que costó un incidente, un patrón repetido, un procedimiento replicable) se capturan en caliente en `pending-learnings.md` con la etiqueta **[candidato harness]** (`capture_learning.md`) y se **proponen** al humano en los puntos de pausa — GATE 2 y cierre de sesión (`gate_checkpoint.md`, `project_ops.md`). Nunca se instala una regla o skill sin aprobación humana explícita: el agente propone, el humano decide.
