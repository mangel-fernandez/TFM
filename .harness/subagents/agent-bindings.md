# Mapa agente → reglas y skills

Referencia rápida. El detalle operativo vive en cada `subagents/*.md` y la tabla de dominios en `pipelines/feature-dev.md`.

**Nivel 0:** `rules/corporate-policies.md` — aplica a todos; refuerza SDD+TDD.

---

## Matriz resumen

| Subagente | Reglas y pipelines | Skills obligatorias | Skills condicionales |
|---|---|---|---|---|---|
| `orchestrator.md` | corporate, global, sdd_tdd, loop, learning, feature-dev, hotfix | `classify_task`, `pre_action_protocol`, `gate_checkpoint`, `verify_traceability`, `security_scan`, `project_ops`, `capture_learning` | `document_discrepancy`, `deploy-check`, `run-tests`, `dependency_audit`, `track_metrics`, `ci_cd_setup` |
| `tech-analyst.md` | corporate, global, learning, feature-dev | `analyze_stack`, `capture_learning` | `dependency_audit` (deps nuevas), `ci_cd_setup` (si humano pide CI/CD) |
| `database-reviewer.md` | global, proyecto, sdd_tdd, corporate, memory/decisions-log | — | `supabase` (PostgreSQL/Supabase), `database-migrations` (Alembic), `oracle_plsql/SKILL_REVIEW.md` (Oracle), `oracle_plsql/references/security.md` (seguridad Oracle), `capture_learning` |
| `spec-architect.md` | corporate, sdd_tdd, global, learning, proyecto | `write_spec_bdd`, `capture_learning` | Integrar salida de `architect` en Spec, `schema_design` (contratos API), `supabase` (esquema BD), `database-migrations` (estrategia de migración), `llm_guardrails` (feature con LLM de cara al usuario) |
| `frontend-designer.md` | global, proyecto, sdd_tdd, memory/decisions-log | `frontend_design`, `capture_learning` | — |
| `architect.md` | corporate, global, proyecto, memory/decisions-log | `technical_design`, `capture_learning` | `schema_design` (diseño de contratos multi-módulo), `supabase` (esquema BD), `database-migrations` (estrategia de migración) |
| `qa-engineer.md` | corporate, sdd_tdd, loop, global | `derive_tests_from_spec`, `emit_verdict`, `loop_cycle`, `run-tests` | `plan_test_mapping` (G1.5), `escalate_scope` |
| `developer.md` | corporate, sdd_tdd, loop, global, proyecto | `escalate_scope`, `implement_to_pass`, `loop_cycle`, `run-tests` | `oracle_plsql/SKILL.md` (Oracle), `supabase` (PostgreSQL/Supabase), `database-migrations` (Alembic), `pre_action_protocol` (riesgo), `lint-format`, `llm_guardrails` (feature con LLM de cara al usuario), `capture_learning` (2-strikes) |
| `code-auditor.md` | loop, global, sdd_tdd | `minimal_refactor`, `loop_cycle`, `run-tests` | `oracle_plsql/SKILL_REVIEW.md` (Oracle), `supabase` (PostgreSQL/Supabase), `database-migrations` (Alembic), `lint-format`, `capture_learning` |
| `reviewer.md` | corporate, global, proyecto, feature-dev | `code_review`, `emit_verdict`, `run-tests` | `oracle_plsql/SKILL_REVIEW.md` (Oracle), `supabase` (PostgreSQL/Supabase), `database-migrations` (Alembic), `lint-format`, `capture_learning` |
| `security-auditor.md` | corporate, global, feature-dev | `security_review`, `run-tests` | `oracle_plsql/references/security.md` (Oracle), `supabase` (PostgreSQL/Supabase), `llm_guardrails` (checklist en features con LLM de cara al usuario), `capture_learning` |
| `tester.md` | corporate, global, sdd_tdd | `write_coverage_tests`, `run-tests` | `capture_learning` |
| `docs-writer.md` | corporate, global, proyecto | `write_technical_docs`, `capture_learning` | — |

---

## Skills transversales

| Skill / regla | Quién |
|---|---|---|
| `capture_learning.md` | Todos (tras feedback humano) |
| `ci_cd_setup.md` | Orquestador, tech-analyst |
| `corporate-policies.md` | Leída por todos; Nivel 0 |
| `run-tests.md` | Orquestador (Gates), qa-engineer, developer, code-auditor, reviewer, security-auditor, tester |
| `schema_design.md` | spec-architect, architect |
| `track_metrics.md` | Orquestador |

---

## Pipeline con doble puerta

```
... → minimal_refactor
  → reviewer (code_review + emit_verdict) → PASS funcional
      ⇄ sub-ciclo 12b si FAIL Bloqueante (Orquestador enruta)
      → INDEFINIDO → spec-architect (Re-GATE 1), no 12b
  → 12c security_scan (verify_security.py — Tanda B)
  → fijar security_applies en features.json
  → security-auditor (security_review) → PASS seguridad [si security_applies: true]
      ⇄ sub-ciclo 13b si FAIL CRÍTICA/ALTA (developer → re-audit)
      → Spec ambigua (security) → spec-architect, no 13b
  → verify_traceability + verify paso 6 (solo Orquestador)
  → gate_checkpoint (GATE 2)
      → rechazo paso 18: features.json in_progress + retrabajo
```

**INDEFINIDO** en cualquier veredicto → Spec (`spec-architect`), no código.

---

## Escritura en `.harness/` y capa operativa (resumen)

| Quién | Puede escribir |
|---|---|
| Orquestador | `workspace_state.md`, `pending-learnings.md`, `features.json`, `progress/` operativo *(current, history, pre_action_*, gate*_*, design_* — ver `project_ops.md`)* |
| Humano | Todo `.harness/` (rules, skills, subagentes, memory aprobada) |
| Subagentes revisores | `reviewer` → `progress/review_{name}.md`; `security-auditor` → `progress/security_{name}.md` |
| Resto subagentes SDD+TDD | Código/tests en su dominio + informes en `progress/` (ver tabla en `feature-dev.md`) |

---

*Última actualización: 2026-06-29 (+ frontend-designer)*
