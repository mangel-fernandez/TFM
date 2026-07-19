# skills/ — Capacidades reutilizables

Procedimientos concretos y repetibles que los agentes ejecutan en condiciones definidas. **Complementan** el pipeline SDD+TDD — no lo sustituyen.

| Referencia | Contenido |
|---|---|
| `subagents/agent-bindings.md` | Matriz agente → skills obligatorias |
| `pipelines/feature-dev.md` | Orden de fases y Gates |
| `rules/corporate-policies.md` | Nivel 0 — skills no pueden violar §1 SDD+TDD |

---

## Índice alfabético (skills planas + carpetas)

### Skills en carpeta (formato v2)

| Carpeta | SKILL principal | SKILL revisión | Agente |
|---|---|---|---|
| `oracle_plsql/` | `SKILL.md` (implementar) | `SKILL_REVIEW.md` | developer, database-reviewer / reviewer, code-auditor, database-reviewer |
| | — | `references/security.md` (consulta) | database-reviewer, security-auditor |

### Skills planas (formato v1)

| Skill | Agente principal |
|---|---|
| `analyze_stack.md` | tech-analyst |
| `capture_learning.md` | Todos |
| `ci_cd_setup.md` | Orquestador, tech-analyst |
| `classify_task.md` | Orquestador |
| `code_review.md` | reviewer |
| `database-migrations.md` | database-reviewer, developer, code-auditor, reviewer, spec-architect, architect |
| `deploy-check.md` | Orquestador |
| `dependency_audit.md` | tech-analyst, Orquestador |
| `derive_tests_from_spec.md` | qa-engineer |
| `document_discrepancy.md` | Orquestador |
| `frontend_design.md` | frontend-designer |
| `emit_verdict.md` | qa-engineer, reviewer |
| `escalate_scope.md` | developer, qa-engineer |
| `gate_checkpoint.md` | Orquestador |
| `implement_to_pass.md` | developer |
| `lint-format.md` | developer, code-auditor, reviewer |
| `llm_guardrails.md` | spec-architect, developer, security-auditor |
| `loop_cycle.md` | qa-engineer, developer, code-auditor |
| `minimal_refactor.md` | code-auditor |
| `plan_test_mapping.md` | qa-engineer |
| `pre_action_protocol.md` | Orquestador (+ developer si riesgo) |
| `project_ops.md` | Orquestador |
| `run-tests.md` | Varios |
| `schema_design.md` | spec-architect, architect |
| `security_review.md` | security-auditor |
| `security_scan.md` | Orquestador |
| `supabase.md` | developer, code-auditor, reviewer, security-auditor, spec-architect, architect, database-reviewer |
| `technical_design.md` | architect |
| `track_metrics.md` | Orquestador |
| `verify_traceability.md` | Orquestador |
| `write_coverage_tests.md` | tester |
| `write_spec_bdd.md` | spec-architect |
| `write_technical_docs.md` | docs-writer |

*Plantillas: `templates/skill/` · Guía: `SKILL_TEMPLATE.md`*

---

## Por fase del pipeline SDD+TDD

### Entrada y clasificación

| Skill | Agente | Cuándo | No usar para |
|---|---|---|---|
| `classify_task.md` | Orquestador | Inicio de cada petición | Sustituir juicio humano si petición ambigua |
| `pre_action_protocol.md` | Orquestador | Antes de activar pipeline LARGE (STOP) | Micro-ajustes dentro de un `R-nnn` ya asignado |
| `capture_learning.md` | Todos | Tras feedback humano | Agrupar varios eventos en una entrada |

### Pre-Fase 0 — Stack (GATE 0)

| Skill | Agente | Cuándo | No usar para |
|---|---|---|---|
| `analyze_stack.md` | tech-analyst | Stack incompleto o modo stack congelado | Escribir código o Specs |
| `gate_checkpoint.md` | Orquestador | GATE 0 | Aprobar sin verificar comandos de `stack-tecnico.md` |

### Fase A — Especificación (GATE 1 / 1.5)

| Skill | Agente | Cuándo | No usar para |
|---|---|---|---|
| `write_spec_bdd.md` | spec-architect | Generar Spec con IDs `R-nnn` | Tests o implementación |
| `technical_design.md` | architect | Feature multi-módulo (adjunto a Spec) | Sustituir escenarios BDD |
| `frontend_design.md` | frontend-designer | Feature con impacto UI significativo (Fase A, antes de GATE 1) | Diseñar backend o BD |
| `plan_test_mapping.md` | qa-engineer | GATE 1.5 — plan test ↔ R-nnn | Escribir tests antes de aprobación |
| `gate_checkpoint.md` | Orquestador | GATE 1, 1.5 | — |
| `document_discrepancy.md` | Orquestador | Discrepancia con humano en Gate | Bloquear sin argumentar |

### Fase B — TDD por R-nnn

| Skill | Agente | Cuándo | No usar para |
|---|---|---|---|
| `derive_tests_from_spec.md` | qa-engineer | Crear test en rojo para un `R-nnn` | Tests sin Spec (→ `tester`) |
| `emit_verdict.md` | qa-engineer | Confirmar rojo válido | Dar PASS si fallo es sintaxis en test |
| `implement_to_pass.md` | developer | Verde del `R-nnn` activo | Toda la suite de una vez |
| `oracle_plsql/SKILL.md` | developer, database-reviewer | SQL/PL/SQL si stack indica Oracle/BD | App sin SQL embebido |
| `supabase.md` | developer, database-reviewer | Implementar / diseñar / revisar queries SQLAlchemy, modelos, migraciones | Stack sin PostgreSQL/Supabase |
| `database-migrations.md` | developer, database-reviewer | Implementar migraciones Alembic, expand-contract, backfills | Migración trivial sin datos reales |
| `escalate_scope.md` | developer, qa-engineer | Comportamiento fuera de `R-nnn` / Spec ambigua | Excusar saltarse Spec |
| `llm_guardrails.md` | spec-architect (Spec), developer (implementación), security-auditor (auditoría) | Feature con LLM expuesto a usuario final (chat/asistente) | Pipelines LLM internos sin input de usuario |
| `loop_cycle.md` | qa-engineer, developer | fix-test / fix-code | Documentación cosmética |
| `minimal_refactor.md` | code-auditor | Refactor tras todos los R-nnn verdes | Nueva funcionalidad |
| `loop_cycle.md` | code-auditor | modo `verify` tras refactor | — |

### Fase B — Doble puerta (antes de GATE 2)

| Skill | Agente | Cuándo | No usar para |
|---|---|---|---|
| `code_review.md` | reviewer | Primera puerta — PASS funcional | Corregir código |
| `oracle_plsql/SKILL_REVIEW.md` | reviewer, code-auditor, database-reviewer | Revisión SQL/PL/SQL Oracle | Sin cambios SQL en diff |
| `supabase.md` | reviewer, code-auditor, security-auditor, database-reviewer | Revisión de cambios BD (PostgreSQL/Supabase) | Stack sin PostgreSQL/Supabase |
| `database-migrations.md` | reviewer, code-auditor, database-reviewer | Revisión de migraciones Alembic (seguridad, lock, rollback) | Sin cambios de migración en diff |
| `emit_verdict.md` | reviewer | PASS / FAIL / **INDEFINIDO** (solo alcance funcional) | Seguridad — escalar vía Orquestador a `security-auditor` |
| `security_scan.md` | Orquestador | Paso **12c** — escaneos Tanda B (`verify_security.py`) | Sustituir `security_review.md` |
| `security_review.md` | security-auditor | Segunda puerta — PASS seguridad | Sin PASS funcional previo ni scan 12c |
| `verify_traceability.md` | Orquestador | Checklist R-nnn ↔ tests | GATE 2 si checklist falla |
| `gate_checkpoint.md` | Orquestador | GATE 2 | Sin doble puerta PASS |
| `project_ops.md` | Orquestador | Sync features.json ↔ workspace_state, verify, CHECKPOINTS, cierre | Sin sustituir `gate_checkpoint.md` |

### Fase C — Cierre y soporte

| Skill | Agente | Cuándo | No usar para |
|---|---|---|---|
| `write_technical_docs.md` | docs-writer | Documentar lo implementado | Inventar comportamiento no en Spec |
| `write_coverage_tests.md` | tester | Cobertura de código **existente** | Comportamiento nuevo sin Spec |
| `deploy-check.md` | Orquestador | Deploy con confirmación humana | Deploy silencioso a producción |

### Utilidades transversales

| Skill | Agente | Cuándo | No usar para |
|---|---|---|---|
| `run-tests.md` | Varios | Tras cambios de lógica; antes de Gates | Inventar comando si falta en `stack-tecnico.md` |
| `lint-format.md` | developer, code-auditor, reviewer | Antes de cerrar fase / revisar | Revisión de lógica o arquitectura |
| `dependency_audit.md` | tech-analyst, Orquestador | Dependencia nueva no en stack | Deps ya aprobadas en stack-tecnico §1 |
| `track_metrics.md` | Orquestador | Cierre de sesión o pipeline | Sesiones exploratorias sin cambios |
| `ci_cd_setup.md` | Orquestador, tech-analyst | Setup inicial, nuevo servicio en stack | Proyecto con CI/CD funcional y stack estable |
| `schema_design.md` | spec-architect, architect | Fase A — tras escenarios BDD y antes de tests | Feature sin modelos nuevos |
| `supabase.md` | spec-architect, architect, database-reviewer | Fase A — diseño esquema BD, migraciones | Stack sin PostgreSQL/Supabase |
| `database-migrations.md` | database-reviewer, spec-architect, architect | Fase A — diseño de estrategia de migración | Feature sin cambios BD |

---

## Orden en feature grande (referencia rápida)

```
classify_task
  → pre_action_protocol (STOP)
  → analyze_stack → gate_checkpoint [G0]
  → write_spec_bdd → [technical_design] → [frontend_design] → gate_checkpoint [G1] → [plan_test_mapping → G1.5]
  → por R-nnn:
      derive_tests_from_spec → emit_verdict (rojo)
      → implement_to_pass + escalate_scope? + loop_cycle
  → minimal_refactor + loop_cycle (verify)
  → code_review + emit_verdict (PASS)
  → security_scan (12c · Tanda B)
  → security_review (PASS) [si security_applies]
  → verify_traceability + project_ops (verify paso 6, CHECKPOINTS C1–C6)
  → gate_checkpoint [G2]
  → write_technical_docs

Transversal: capture_learning · document_discrepancy (Gates)
```

**INDEFINIDO** (`emit_verdict.md`) → `spec-architect` / GATE 1 — nunca `developer`.

---

## Reglas de uso (SDD+TDD)

1. **Skills de implementación** (`implement_to_pass`, `derive_tests_from_spec`) solo dentro del pipeline o tareas SMALL con test.
2. **`tester` + `write_coverage_tests`** no crean comportamiento nuevo sin Spec (`corporate-policies.md` §1).
3. **`run-tests.md`** lee comando solo de `stack-tecnico.md` — sin fallback a `package.json`.
4. **Veredictos** objetivos: no interpretar Spec ambigua — emitir INDEFINIDO.
5. Toda skill nueva debe registrarse aquí y en `agent-bindings.md`.
6. Skills de dominio con referencias extensas → formato v2 en carpeta (`templates/skill/`).

---

## Skill vs subagente

| | Skill | Subagente |
|---|---|---|
| Naturaleza | Pasos deterministas | Principios + dominio de escritura |
| Ejemplo | `derive_tests_from_spec.md` | `qa-engineer.md` |
| Quién invoca | Subagente u Orquestador | **Solo Orquestador** (delegación; ver `orchestrator.md`) |

---

## Añadir una skill nueva

**Formato v1 (plano):**
1. Copiar `templates/skill/SKILL.md.template` o `SKILL_TEMPLATE.md` → `nombre-descriptivo.md`.
2. Indicar fase del pipeline SDD+TDD y agente(s).
3. Documentar **cuándo NO usar** (obligatorio en plantilla).
4. Actualizar `subagents/<agente>.md` → sección «Reglas y skills aplicables».
5. Actualizar `subagents/agent-bindings.md`.
6. Añadir fila en este README (índice + fase).
7. Si afecta Gates o flujo: actualizar `feature-dev.md` y `agents.md`.

**Formato v2 (carpeta + references):** ver `templates/README.md` y ejemplo `oracle_plsql/`.

---

*Última revisión: 2026-06-29 (+ frontend_design)*
