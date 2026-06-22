# Estado actual del espacio de trabajo

> Plantilla canónica: `.harness/templates/harness/workspace-state.md.template`
> El Orquestador actualiza este fichero en cada transición de fase relevante del pipeline SDD+TDD.

---

## 1. Objetivo general activo

*[A definir al iniciar la primera tarea]*

## 2. Clasificación de la tarea actual

- **task_classification:** *[SMALL / LARGE / ninguna]*
- **classification_reason:** *[una línea de justificación]*

## 3. Estado de la tarea actual

Valores de `gate_pending`: `ninguno` | `0` | `1` | `1.5` | `2` — deben coincidir con la fase y el Gate activo.

- **Fase actual:** *[Ninguna / Esperando GATE 0 / Pre-Fase activa / Esperando GATE 1 / Esperando GATE 1.5 / Fase B — rojo / Fase B — verde / Fase B — refactor / Loop activo / Esperando GATE 2 / Cerrada]*
- **Subagente en curso:** *[tech-analyst / spec-architect / architect / qa-engineer / developer / code-auditor / reviewer / security-auditor / ninguno]*
- **feature_id:** *[identificador corto — slug en `features.json`, ej. cli-checkout]*
- **features_json_status:** *[pending / awaiting_gate_1 / … — debe coincidir con `features.json`]*
- **spec_file:** *[ruta a proyecto/docs/..., o ninguno]*
- **rnn_active:** *[R-nnn en curso, o ninguno]*
- **rnn_completed:** *[lista de R-nnn ya en verde, ej. R-001, R-002]*
- **gate_pending:** *[ninguno / 0 / 1 / 1.5 / 2]*
- **loop_mode:** *[ninguno / fix-code / fix-test / verify]*
- **strikes_count:** 0 *(ciclos sin progreso sobre el mismo error raíz; ver `rules/loop_engineering.md`)*
- **Últimos cambios:** Ninguno.
- **Aprendizajes pendientes de capturar:** Ninguno *(ver `memory/pending-learnings.md`)*

## 4. Bloqueos / dudas para el humano

- Ninguno.

---

*Este fichero se sobrescribe en cada actualización. El histórico de decisiones vive en `memory/decisions-log.md`. Borradores de aprendizaje en `memory/pending-learnings.md`.*
