# SKILL: emitir veredicto PASS / FAIL / INDEFINIDO

## Cuándo usar esta skill

Emite veredictos **objetivos** alineados con Spec y tests — núcleo del cierre de Fase B antes de GATE 2.

| Agente | Objeto evaluado | Veredicto bloquea |
|---|---|---|
| `qa-engineer.md` | ¿Rojo válido para `R-nnn`? | Avance a `developer.md` |
| `reviewer.md` | ¿Implementación cumple Spec + tests + estándares? | GATE 2 |
| `security-auditor.md` | Usar `security_review.md` (PASS/FAIL seguridad) | GATE 2 |

**Alcance reviewer:** solo funcionalidad, trazabilidad R-nnn y estándares de código. **No** emitir FAIL por vulnerabilidades — el Orquestador enruta a `security-auditor.md` tras paso **12c**.

El Orquestador consolida veredictos antes de `gate_checkpoint.md` (GATE 2).

## Prerequisitos

- Spec aprobada (`proyecto/docs/`) con IDs `R-nnn`
- Para reviewer: suite en verde (`run-tests.md`)
- Criterios verificables — no intuición

## Definición de veredictos

| Veredicto | Significado | Acción en pipeline SDD+TDD |
|---|---|---|
| **PASS** | Criterios cumplidos según Spec/scripts; **sin hallazgos Bloqueantes** | Continuar fase siguiente |
| **FAIL** | Al menos un hallazgo **Bloqueante** demostrable | Enrutar según `feature-dev.md` tabla resolución (sub-ciclo 12b) |
| **INDEFINIDO** | Spec, test o criterio no permite PASS/FAIL objetivo | **No avanzar.** Escalar a `spec-architect.md` (GATE 1) o GATE 1.5 — **nunca** a developer |

**Hallazgos Importante / Sugerencia:** documentar en el informe. **Importante** no impide PASS; el Orquestador puede enrutar a `code-auditor.md` antes de GATE 2 o presentarlos al humano en GATE 2. **Sugerencia** → backlog, no bloquea.

**INDEFINIDO protege el TDD:** un test mal planteado o una Spec ambigua no debe generar código que "adivine" el comportamiento.

## Pasos de ejecución

1. Identificar `R-nnn` o scope de la feature evaluada.
2. Contrastar con escenario BDD correspondiente en Spec.
3. Ejecutar evidencia: tests, lint, checklist de `code_review.md` o criterio de rojo válido.
4. Emitir veredicto (plantilla abajo) y **persistir** en el informe del agente:
   - `reviewer` → `templates/proyecto/report-review.md.template`
   - `qa-engineer` → `templates/proyecto/report-qa.md.template`
   - `security-auditor` → `templates/proyecto/report-security.md.template`
5. Entregar al Orquestador — no corregir si eres reviewer/security.

## Plantilla de salida

```markdown
---
feature_id: [id]
rnn_ids: [R-001, ...] | all
evaluator: qa-engineer | reviewer
verdict: PASS | FAIL | INDEFINIDO
spec_file: proyecto/docs/...
---

## Evidencia
- run-tests.md: PASS (N/N) | FAIL (detalle)
- lint-format.md: PASS | FAIL | N/A
- Trazabilidad R-nnn: OK | GAP (listar)

## Motivos (si FAIL o INDEFINIDO)
1. [R-nnn]: [descripción — fichero:línea]

## Acción recomendada en pipeline
- PASS → [siguiente subagente o GATE 2]
- FAIL → [developer | qa-engineer | code-auditor] — scope exacto: [...]
- INDEFINIDO → spec-architect o GATE 1.5 — problema de definición: [...]
```

## Manejo de errores

- **Interpretar Spec a favor del código:** prohibido — la Spec aprobada manda
- **PASS con test que no refleja "Entonces":** FAIL de trazabilidad → `qa-engineer.md`
