# Pipeline: desarrollo de feature (SDD + TDD + Loop Engineering, 3 Gates HITL + GATE 1.5 opcional)

Flujo obligatorio para features grandes. Para tareas pequeñas, ver `orchestrator.md` → "Tareas pequeñas vs SDD+TDD estricto".

## Paradigma

- **SDD:** toda funcionalidad nace como Spec en `proyecto/docs/`, formato BDD. **Ruta canónica:** `proyecto/docs/specs/{name}.md` (plantilla `templates/proyecto/spec-bdd.md.template`; skill `write_spec_bdd.md`).
- **TDD:** toda Spec genera tests fallidos antes de código.
- **Implementación:** código solo para satisfacer tests, **un escenario R-nnn a la vez**.
- **Loop Engineering:** cada corrección sigue el ciclo detectar → diagnosticar → corregir → verificar (skill `loop_cycle.md`).

## Subagentes y dominio exclusivo

| Subagente | Escribe en | Informes `progress/` | Solo lectura / entrega | No puede tocar |
|---|---|---|---|---|
| `orchestrator.md` | `.harness/workspace_state.md`, `memory/pending-learnings.md`, `proyecto/features.json` | `current.md`, `history.md`, `pre_action_*`, `gate*_*`, `design_*` *(ver `project_ops.md`)* | Enruta; lee todo el harness y `proyecto/` | `proyecto/src/`, `tests/`, `docs/`, `stack-tecnico.md`, `context.md`; resto `.harness/` sin petición humana |
| `tech-analyst.md` | `proyecto/stack-tecnico.md` | `stack_analysis.md` *(opcional)* | `proyecto/context.md` | `proyecto/src/`, `tests/`, `docs/`, `infra/` |
| `spec-architect.md` | `proyecto/docs/` (Specs BDD) | `spec_{name}.md` *(solo si bloqueada)* | `proyecto/src/`, `tests/` *(lectura)* | `proyecto/src/`, `tests/` |
| `architect.md` | — *(no persiste ficheros)* | — *(Orquestador → `design_{name}.md`)* — descomposición estructural, flujos backend↔frontend | Entrega diseño al Orquestador / `spec-architect` | `proyecto/docs/`, `src/`, `tests/` — `spec-architect` integra en Spec |
| `frontend-designer.md` | `proyecto/progress/design_frontend_{name}.md` | — | `stack-tecnico.md`, Spec, diseño architect | `proyecto/src/`, `tests/`, `docs/`, `infra/` |
| `qa-engineer.md` | `proyecto/tests/` | `plan_{name}.md` (GATE 1.5), `qa_{name}.md` *(acumulativo por R-nnn)* | Spec aprobada | `proyecto/src/`, `docs/` |
| `developer.md` | `proyecto/src/`, `proyecto/infra/` | `impl_{name}.md` *(acumulativo por R-nnn)*, `escalate_{name}.md` | Test rojo del `R-nnn` activo | `proyecto/docs/`, `tests/` |
| `code-auditor.md` | `proyecto/src/`, `proyecto/infra/` (refactor) | `refactor_{name}.md` | Código con todos los R-nnn en verde | `proyecto/docs/`, `tests/` |
| `database-reviewer.md` | — | `db_{name}.md` *(informe + veredicto BD)* | Modelos, queries, migraciones en `src/` e `infra/` | `src/`, `tests/`, `docs/` |
| `reviewer.md` | — | `review_{name}.md` *(informe + veredicto)* | Spec + código + salida tests/lint | `src/`, `tests/`, `docs/`, `infra/` |
| `security-auditor.md` | — | `security_{name}.md` *(informe + veredicto)* | Spec (seguridad) + código + infra | `src/`, `tests/`, `docs/`, `infra/` |
| `docs-writer.md` | `proyecto/docs/` (post-implementación), README de módulo, docstrings en `src/` | — | Código en `src/` | `proyecto/context.md`, `stack-tecnico.md` sin aprobación |
| `tester.md` | `proyecto/tests/` (cobertura legacy) | `coverage_{scope}.md` | Código existente en `src/` | `proyecto/src/`; tests de negocio nuevo sin Spec |

**Regla transversal:** `proyecto/context.md` lo escribe el humano; los agentes solo leen.

### Capa operativa en `proyecto/` (complemento Harness-sdd)

| Artefacto | Rol |
|---|---|
| `features.json` | Backlog; estados sincronizados con `workspace_state.md` |
| `progress/` | Bitácora + informes por agente (anti-teléfono) |
| `CHECKPOINTS.md` | Criterios C1–C6 antes de GATE 2 |
| `infra/verify.ps1` / `verify.sh` | Validación estructural + tests |

Plantillas canónicas: `.harness/templates/proyecto/README.md`. Skill: `project_ops.md`. Mapa: `proyecto/README.md`.

---

## Pre-Fase 0 — Análisis técnico (tech-analyst + GATE 0)

0. Verifica que `proyecto/stack-tecnico.md` existe y tiene la sección 7 completa.
   - **Si está completo y el stack no cambia:** salta a Fase A.
   - **Si falta, está incompleto o la feature requiere cambio de stack (modo stack congelado):**
     1. Invoca `tech-analyst.md` con `proyecto/context.md` y la petición original.
     2. `tech-analyst` investiga y rellena `proyecto/stack-tecnico.md` (secciones 1, 2, 3, 5, 6). Sección 7 marcada como `[ ]`.
     3. Actualiza `workspace_state.md`: fase = "Esperando GATE 0", `gate_pending` = 0.

🛑 **GATE 0** — Capturar aprendizaje del feedback

0.1. *"¿Apruebas el stack técnico propuesto?"*
0.2. **Verificación de comandos (obligatoria antes de aprobar):** ejecutar `install`, `test` y `lint` según sección 2 de `stack-tecnico.md`; definir filas **Tanda B** (secretos, audit deps, SAST) o `N/A` justificado. Confirmar **Python 3** disponible (`py -3` / `python3`) para `infra/verify_security.py` — si falta, documentar en §2 y acordar en GATE 0 (verify omite Tanda B con WARN). Si algún comando falla por configuración, no marcar sección 7 como completa.
0.3. Si rechaza: capturar aprendizaje en `memory/pending-learnings.md`. Volver al paso 1 de Pre-Fase 0 con feedback.
0.4. Si aprueba: marca sección 7 completa, continúa.

### Modo stack congelado

Tras GATE 0 inicial, cualquier cambio de stack (nueva dependencia mayor, cambio de BD, framework) requiere mini-GATE 0:
1. Orquestador invoca `tech-analyst.md` con el delta requerido.
2. `tech-analyst` propone cambios en `stack-tecnico.md`.
3. Orquestador aplica `gate_checkpoint.md` (mini-GATE 0) — humano aprueba.
4. Se re-ejecutan comandos afectados antes de continuar.

## Fase A — Especificación

2. Invoca `spec-architect.md` con la petición original y `proyecto/context.md`.
3. **Si la feature tiene impacto multi-módulo:** invoca `architect.md` tras la Spec preliminar. `architect` entrega el diseño en su formato de salida; **`spec-architect` integra** la sección "Notas de diseño" en el doc de Spec en `proyecto/docs/` (el architect no escribe en `docs/` directamente).
3.5 **Si la feature tiene impacto UI significativo** (nuevas páginas, componentes complejos, flujos visuales multi-estado): invoca `frontend-designer.md` tras `spec-architect.md` (y tras `architect.md` si aplica). `frontend-designer` produce `progress/design_frontend_{name}.md` con descomposición de componentes, props, estados y data flow. **`spec-architect` integra** la sección "Diseño frontend" en el doc de Spec.
3.7 **Si la feature es BD-heavy** (nuevas tablas, modelos con cambios de esquema, migraciones no triviales): invoca `database-reviewer.md` con la Spec preliminar + `stack-tecnico.md`. `database-reviewer` produce `progress/db_{name}.md` con diseño de esquema recomendado (tablas, índices, constraints, estrategia de migración). **`spec-architect` integra** la sección "Diseño BD" en el doc de Spec antes de GATE 1. *(Este es el pase de diseño; el pase de optimización ocurre en el paso 11.5, tras la implementación.)*
4. `spec-architect` genera o actualiza la Spec en `proyecto/docs/specs/{name}.md` (dominio `proyecto/docs/`).
4.1. Actualiza `features.json`: `status` = `awaiting_gate_1`, `spec_path` = ruta del doc.
5. Actualiza `workspace_state.md`: fase = "Esperando GATE 1", `gate_pending` = 1, `spec_file` = ruta del doc.

🛑 **GATE 1** — Capturar aprendizaje del feedback

6. *"¿Apruebas esta Spec?"*
7. Si rechaza: capturar aprendizaje en `memory/pending-learnings.md`. Volver al paso 2 con feedback.
8. Si aprueba GATE 1:
   1. Contar escenarios `R-nnn` en la Spec aprobada.
   2. **Si** hay **5+ escenarios `R-nnn`** o el humano pide plan de tests → continuar en «GATE 1.5 opcional» (pasos 8a–8e). **No** pasar a `in_progress` todavía.
   3. **Si no** aplica GATE 1.5: `features.json` → `in_progress`; `workspace_state`: fase = "Fase B — rojo" (preparación), `gate_pending` = ninguno → continuar al paso 9.

### GATE 1.5 opcional — Plan de tests

*(Solo tras GATE 1 aprobado y si el paso 8.2 aplicó.)*

8a. Actualiza `features.json`: `status` = `awaiting_gate_1_5`.
8b. Actualiza `workspace_state.md`: fase = "Esperando GATE 1.5", `gate_pending` = 1.5.
8c. Orquestador invoca `qa-engineer.md` con `plan_test_mapping.md` → `progress/plan_{name}.md` (sin escribir tests aún).
8d. Orquestador aplica `gate_checkpoint.md` GATE 1.5 — humano aprueba o matiza.
8e. Si rechaza: capturar aprendizaje; ajustar con `qa-engineer` o volver a Spec (paso 2).
8f. Si aprueba: `features.json` → `in_progress`; `gate_pending` = ninguno; continúa al paso 9 (Fase B).

## Fase B — Implementación autónoma (rojo → verde → refactor, por R-nnn)

9. Por cada `R-nnn` pendiente en la Spec aprobada:
   1. Invoca `qa-engineer.md` con Spec aprobada + `stack-tecnico.md` + `R-nnn` activo. Aplica `derive_tests_from_spec.md` **solo para ese ID**.
   2. **Loop QA:** confirma rojo válido. Si no, qa-engineer aplica `loop_cycle.md` modo `fix-test` (máx 2-strikes).
   3. Actualiza `workspace_state.md`: fase = "Fase B — rojo", `subagente en curso` = qa-engineer, `rnn_active` = R-nnn, `loop_mode` = fix-test si aplica.
   4. Invoca `developer.md` con el test en rojo de ese `R-nnn`. Actualiza `subagente en curso` = developer, `loop_mode` = fix-code.
   5. **Loop Dev:** developer itera hasta verde de ese `R-nnn` o 2-strikes (Orquestador → `blocked` si escala).
   6. Actualiza `workspace_state.md`: fase = "Fase B — verde", añade `R-nnn` a `rnn_completed`, `rnn_active` = ninguno, `subagente en curso` = ninguno.
   7. Si quedan `R-nnn` pendientes → vuelve al paso 9.1.

   **Variante TDD Unificado (opcional — `rules/sdd_tdd_workflow.md` §4):** el Orquestador puede delegar los pasos 9.1–9.5 de un `R-nnn` completos en `developer.md`: escribe el test de ese escenario (dominio de `tests/` ampliado solo a ese ID durante el ciclo), confirma rojo válido y luego implementa hasta verde en la misma iteración. Registrar en `workspace_state.md`: `loop_mode` = `unified-tdd`. QA avanzado y E2E siguen requiriendo `qa-engineer.md`. El resto del pipeline (pasos 10 en adelante: refactor, reviewer, security, Gates) no cambia.
10. Actualiza `workspace_state.md`: fase = "Fase B — refactor", `subagente en curso` = code-auditor. Invoca `code-auditor.md` para refactor global. Verifica suite tras cada cambio.
11. **Loop Refactor:** si algo rompe un test, se revierte. code-auditor aplica `loop_cycle.md` modo `verify`. Al cerrar refactor: `subagente en curso` = ninguno.
11.5 **Optimización BD (si aplica):** si la feature implica modelos SQLAlchemy, queries nuevas, migraciones Alembic o cambios en esquema, invoca `database-reviewer.md` para pase de optimización. Hallazgos **Bloqueante** → `developer.md` corrige → reinvoca database-reviewer hasta PASS. Hallazgos **Importante** → enruta a `code-auditor.md` o difiere a GATE 2. Actualiza `subagente en curso` = ninguno al cerrar.
12. Invoca `reviewer.md` → debe emitir **PASS** (`emit_verdict.md`).
12b. **Sub-ciclo corrección funcional (Orquestador):** Si **FAIL** (hallazgo **Bloqueante** — ver `emit_verdict.md`) → tabla «Resolución hallazgos» → agente corrector → **vuelve al paso 12** hasta PASS. Si **INDEFINIDO** → `spec-architect.md` → Re-GATE 1 (nunca `developer.md` por ambigüedad de Spec/test). Hallazgos **Importante** no bloquean PASS; el Orquestador puede enrutar opcionalmente a `code-auditor.md` antes de GATE 2 o dejarlos para decisión humana en GATE 2.
12c. **Tanda B — escaneos automatizados:** Orquestador aplica `security_scan.md` → ejecuta `proyecto/infra/verify_security.py` (o `verify.*` paso 6). Si falla → corregir antes de security-auditor (secretos/deps) o documentar `N/A` en stack §2.
13. **Solo si reviewer PASS.** Orquestador fija en `features.json`: `security_applies: true` si aplica criterio de security (abajo); `security_applies: false` + `security_omission_reason` si no aplica. Luego, si `security_applies: true`, invoca `security-auditor.md` → debe emitir **PASS** (`security_review.md`). Actualiza `subagente en curso` = security-auditor.
13b. **Sub-ciclo corrección seguridad (Orquestador):** Si **FAIL** por CRÍTICA/ALTA → `developer.md` corrige → **reinvoca security-auditor** (paso 13) hasta PASS. Si **criterios de seguridad ausentes o ambiguos en Spec** (no es fallo de código) → `spec-architect.md` amplía Spec → Re-GATE 1 — **no** entra en 13b.
14. **Doble puerta:** Avanzar solo si reviewer **PASS** + (security **PASS** o security omitido documentado según criterios abajo).
15. Orquestador aplica `verify_traceability.md`, `security_scan.md` y `project_ops.md` (verify incluye paso 6 Tanda B + `CHECKPOINTS.md` C1–C6) — **checklist de trazabilidad R-nnn** (obligatorio antes de GATE 2). *Nota:* en este paso la feature sigue `in_progress`; `verify_security.py` ejecuta escaneos §2. La validación de `progress/security_{name}.md` y `security_omission_reason` ocurre cuando `status` = `awaiting_gate_2` (paso 16 + `gate_checkpoint` GATE 2).
    - [ ] Cada `R-nnn` en Spec tiene test con ese ID en el nombre.
    - [ ] Cada test `R-nnn` tiene al menos un assert por cada "Entonces".
    - [ ] Suite completa en verde.
    - [ ] Sin `R-nnn` huérfanos (tests sin Spec o Spec sin test).
16. Actualiza `workspace_state.md` y `features.json`: fase = "Esperando GATE 2", `status` = `awaiting_gate_2`, `gate_pending` = 2.

### Cuándo invocar security-auditor (criterio unificado)

Invocar **siempre** antes de GATE 2 si **cualquiera** de estas condiciones se cumple:

- Auth, sesiones, permisos o roles nuevos o modificados
- Datos personales, pagos o información regulada
- Integración con servicio externo con credenciales o tokens
- Dependencia nueva con privilegios elevados o acceso a red/BD
- Cambios en `proyecto/infra/` (SQL, grants, secrets, despliegue)
- Despliegue a producción solicitado por el humano
- El humano lo solicita explícitamente

Si **ninguna** aplica y el humano no pide revisión: Orquestador fija `security_applies: false` y `security_omission_reason` (≥10 caracteres) en `features.json`; continuar solo con PASS de `reviewer.md` (sin invocar `security-auditor.md`).

### Tabla de resolución — hallazgos de reviewer y security-auditor

| Tipo de hallazgo | Severidad | Quién corrige | Verificación |
|---|---|---|---|
| Lógica incorrecta | Bloqueante | `developer.md` | `run-tests.md` + `reviewer.md` |
| Test insuficiente o incorrecto | Bloqueante | `qa-engineer.md` (o `tester.md` si es código legacy sin Spec) | rojo → verde + `reviewer.md` |
| INDEFINIDO (Spec/test ambiguo) | Veredicto INDEFINIDO | `spec-architect.md` | Re-GATE 1 |
| Spec ambigua (criterios seguridad) | security: requisitos ausentes en Spec | `spec-architect.md` | Re-GATE 1 — no 13b |
| Estilo / refactor / deuda | Importante | `code-auditor.md` | `loop_cycle.md` modo `verify` |
| Vulnerabilidad explotable | Crítico | `developer.md` | `security-auditor.md` obligatorio antes de GATE 2 |
| Sugerencia | Opcional | — | Registrar para backlog |

🛑 **GATE 2** — Capturar aprendizaje del feedback

17. *"¿Apruebas la implementación final?"*
18. Si rechaza — routing según causa:
    - **Antes de enrutar retrabajo:** `features.json` → `in_progress`, `gate_pending` = ninguno, fase según paso destino (Fase A/B); limpiar §4 bloqueos si aplica.
    - **Spec o comportamiento** (falta escenario, comportamiento incorrecto) → paso 2 (`spec-architect.md`).
    - **Tests o cobertura** (test insuficiente, assert incorrecto) → paso 9.1 (`qa-engineer.md`).
    - **Implementación o código** (lógica incorrecta, bug) → paso 9.4 (`developer.md`).
    - **Calidad o estilo** (nombres, duplicación, refactor) → paso 10 (`code-auditor.md`).
    - **Seguridad** (CRÍTICA/ALTA pendiente o rechazo por riesgo) → paso 9.4 (`developer.md`) + paso 13 (`security-auditor.md`).
    - **INDEFINIDO** (Spec/test ambiguo detectado en revisión) → paso 2 (`spec-architect.md`) → Re-GATE 1.
    - Capturar aprendizaje en `memory/pending-learnings.md` en todos los casos.
19. Si aprueba: `features.json` → `done`; continúa al cierre.

## Fase C — Cierre

20. Invoca `docs-writer.md` si aplica.
21. Resume implementación y scope no cubierto.
22. Revisa aprendizajes en `memory/pending-learnings.md` y propón promoción a `human-preferences.md` o `decisions-log.md`.
23. Propón entradas para `memory/decisions-log.md`.
24. Actualiza `workspace_state.md` y `features.json`: fase = "Cerrada", `strikes_count` = 0, `gate_pending` = ninguno, `rnn_active` = ninguno.
25. Aplica `project_ops.md` cierre: entrada en `progress/history.md`, reset `progress/current.md`.
