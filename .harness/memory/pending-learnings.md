# Aprendizajes pendientes de aprobación

> Borrador de aprendizaje capturado **en caliente**. El Orquestador escribe aquí inmediatamente tras feedback del humano (Gates, loops, aclaraciones).
> Las entradas se **promueven** a `human-preferences.md` o `decisions-log.md` solo tras aprobación explícita del humano.

**Protocolo:**
- Una entrada por evento.
- Formato estándar (ver `rules/learning_feedback.md`).
- Al aprobar: mover a fichero destino y marcar aquí como `[PROMOVIDO]`.
- Al rechazar: marcar como `[DESCARTADO]` con motivo.

---

## Entradas pendientes

### 2026-06-25 Orquestador omitió el pipeline harness

**Estado:** [PROMOVIDO] → human-preferences.md
**Origen:** aclaración (humano señaló que no se siguió la estructura harness)
**Contexto:** Sesión completa de frontend redesign + deploy + fixes. El Orquestador actuó como implementador directo sin clasificar tareas, sin Gates, sin subagentes, sin actualizar workspace_state/memory.
**Feedback:** "Porque en estas modificaciones no se aplica la estructura y flujo de harness"
**Aprendizaje:** El Orquestador debe aplicar `classify_task.md` al inicio de cada sesión. Para LARGE tasks: `pre_action_protocol.md`, pipeline SDD+TDD, Gates, subagentes. Siempre actualizar `workspace_state.md` y capturar aprendizaje en `pending-learnings.md`. No saltarse la capa de orquestación.
**Destino propuesto:** human-preferences.md

### 2026-06-25 Preferencia: el humano quiere registro escrito de sesión

**Estado:** [PROMOVIDO] → human-preferences.md
**Origen:** aclaración
**Contexto:** El humano pidió guardar un resumen de todos los cambios, tests y despliegues en la carpeta del proyecto.
**Feedback:** "Estas guardando resumen en carpeta proyecto de todos los test y modificaciones" / "Guarda en carpeta de proyecto y con formato que pueda interpretar cualquier agente"
**Aprendizaje:** Al finalizar cada sesión o tras cambios significativos, generar `SESSION_LOG.md` en `proyecto/` con formato estructurado. Incluir: URLs, cambios, fixes, tests, estado, decisiones.
**Destino propuesto:** human-preferences.md

<!-- Plantilla de entrada:

### [FECHA] Título descriptivo
**Estado:** Pendiente | Promovido | Descartado
**Origen:** GATE 0 / GATE 1 / GATE 2 / loop / aclaración
**Contexto:** Qué se estaba haciendo.
**Feedback:** Qué dijo o hizo el humano.
**Aprendizaje:** Qué implica para futuras iteraciones.
**Destino propuesto:** human-preferences.md | decisions-log.md | rules/ | skills/

-->
