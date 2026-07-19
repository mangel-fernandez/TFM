# SKILL: checkpoint de Gate humano

## Cuándo usar esta skill

La aplica exclusivamente el **Orquestador** al llegar a GATE 0, **mini-GATE 0** (stack congelado), GATE 1, GATE 1.5 (opcional) o GATE 2.

No avanza el pipeline sin aprobación explícita del humano.

## Prerequisitos

- Artefacto listo para revisión (stack, Spec, plan de tests, o implementación).
- `workspace_state.md` actualizado con `gate_pending` correcto.

## Pasos de ejecución

### GATE 0 — Stack
1. Presentar resumen de `stack-tecnico.md` y alternativas descartadas.
2. Ejecutar install + test + lint según sección 2; definir o marcar `N/A` filas **Tanda B** (secretos, audit deps, SAST); confirmar **Python 3** para `infra/verify_security.py` (si falta, documentar — verify omite Tanda B con WARN); ejecutar `infra/verify` si los scripts existen.
3. Preguntar literalmente: *"¿Apruebas el stack técnico propuesto?"*
4. Si rechaza → `capture_learning.md` y volver a `tech-analyst.md`.
5. Tras aprobación: marcar `stack-tecnico.md` §7 y registrar en `project_ops.md` si aplica.

### mini-GATE 0 — Stack congelado (delta)

Tras GATE 0 inicial, cuando la feature requiere cambio de stack (dependencia mayor, BD, framework) en **cualquier fase**:

1. Orquestador invoca `tech-analyst.md` con el delta requerido.
2. Presentar delta en `stack-tecnico.md` + alternativas descartadas.
3. Ejecutar solo los comandos afectados (install / test / lint según §2).
4. Preguntar literalmente: *"¿Apruebas este cambio de stack?"* (misma barra que GATE 0).
5. Si rechaza → `capture_learning.md` y volver a `tech-analyst.md` con feedback.
6. Si aprueba → marcar §7 si cambió checklist; retomar la fase activa (`feature-dev.md` → «Modo stack congelado» en Pre-Fase 0).

### GATE 1 — Spec
1. Presentar Spec con lista de `R-nnn` y fuera de alcance.
2. Confirmar `features.json`: `status` = `awaiting_gate_1`, `spec_path` correcto (Orquestador vía `project_ops.md`).
3. Preguntar literalmente: *"¿Apruebas esta Spec?"*
4. Si rechaza → `capture_learning.md` y volver a `spec-architect.md`.
5. Si aprueba → evaluar GATE 1.5 (`feature-dev.md` paso 8):
   - **5+ escenarios `R-nnn`** o humano pide plan → `features.json` = `awaiting_gate_1_5`, activar GATE 1.5.
   - **Si no** → `features.json` = `in_progress`, continuar Fase B.

### GATE 1.5 — Plan de tests (opcional)
1. Confirmar `workspace_state.md`: fase = "Esperando GATE 1.5", `gate_pending` = 1.5.
2. Presentar tabla de `plan_test_mapping.md` (artefacto: `progress/plan_{name}.md`).
3. Preguntar: *"¿Apruebas este plan de tests?"*
4. Si rechaza → `capture_learning.md`; ajustar con `qa-engineer.md` o volver a Spec.

### GATE 2 — Implementación
1. Ejecutar `verify_traceability.md`, `security_scan.md`, `project_ops.md` (verify + paso 6 Tanda B + `CHECKPOINTS.md` C1–C6) y `run-tests.md`.
2. Confirmar `features.json`: `security_applies` fijado; informes `review_<name>.md` y `security_<name>.md` si aplica.
3. Confirmar **PASS** de `reviewer.md` (`emit_verdict.md`) y `security-auditor.md` si `security_applies: true` (`security_review.md`).
4. Confirmar `features.json` → `awaiting_gate_2` alineado con `workspace_state`.
5. Resumir cambios, checklist R-nnn y hallazgos abiertos.
6. **Candidatos harness**: si `memory/pending-learnings.md` tiene entradas **[candidato harness]** capturadas durante la feature (ver `capture_learning.md`), presentarlas junto al resumen — origen y coste/beneficio de cada una — para que el humano decida si se promueven a `rules/`/`skills/`. No bloquea el Gate: la decisión puede diferirse al cierre de sesión.
7. Preguntar literalmente: *"¿Apruebas la implementación final?"*
8. Si rechaza → `capture_learning.md` y enrutar según `feature-dev.md` paso 18 (Spec / tests / código / estilo / seguridad / INDEFINIDO).

## Salida esperada

Gate aprobado (continuar pipeline) o rechazado (retrabajo con feedback registrado). Persistir decisión con `templates/proyecto/gate-decision.md.template` → `proyecto/progress/gate{N}_{name}.md`.

## Manejo de errores

- **Humano no responde:** no asumir aprobación. Mantener `gate_pending` y esperar.
- **Aprobación parcial:** tratar como rechazo con feedback específico.
