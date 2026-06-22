# SKILL: revisión de código estructurada

## Cuándo usar esta skill

La aplica `reviewer.md` tras **refactor global** de `code-auditor.md` — **primera puerta** antes de `security-auditor.md` (segunda puerta). Ambas deben PASS antes de GATE 2.

**Solo reporta** — no corrige. Contrasta implementación con **Spec aprobada** y tests, no con intenciones del developer.

## Prerequisitos

- Todos los `R-nnn` en verde y refactor de `code-auditor.md` cerrado
- Spec aprobada en `proyecto/docs/`
- `proyecto/stack-tecnico.md`, `rules/corporate-policies.md`
- Recomendado: `lint-format.md` ejecutado

## Aislamiento

No leer informes de implementación del developer. Evaluar: Spec + código + resultados de `run-tests.md` / lint.

## Pasos de ejecución

1. Por cada `R-nnn`, verificar que el código satisface el escenario BDD (vía tests y lectura de código).
2. Checklist de `reviewer.md`: corrección, claridad, mantenibilidad, coherencia con stack.
3. Seguridad básica: solo observaciones para `security-auditor.md` — no FAIL por seguridad aquí.
4. Clasificar hallazgos: Bloqueante | Importante | Sugerencia.
5. Ejecutar `run-tests.md`.
6. Emitir veredicto con `emit_verdict.md` (PASS / FAIL / INDEFINIDO).

## Salida esperada

Veredicto `emit_verdict.md`. PASS habilita `security_review.md`. INDEFINIDO → `spec-architect.md`, nunca developer.

## Manejo de errores

- **Spec ausente en LARGE:** bloquear — violación `corporate-policies.md` §1
- **Tests en rojo:** FAIL bloqueante → `developer.md`
- **Spec ambigua vs implementación:** INDEFINIDO → GATE 1
