# SKILL: capa operativa del proyecto (backlog, progreso, verify)

## Cuándo usar esta skill

La aplica el **Orquestador** al arrancar sesión, en cada transición de feature/Gate, antes de GATE 2 y al cierre. Los **subagentes** usan solo la parte de **informes en `progress/`** (anti-teléfono).

No sustituye `gate_checkpoint.md` ni `verify_traceability.md` — los complementa con estado en `proyecto/`.

## Prerequisitos

- `proyecto/features.json`, `proyecto/progress/current.md`, `proyecto/CHECKPOINTS.md`
- `proyecto/stack-tecnico.md` §2 con comando verify tras GATE 0

## Artefactos

| Ruta | Rol |
|---|---|
| `proyecto/features.json` | Backlog; `status` por feature |
| `proyecto/progress/current.md` | Bitácora viva de sesión |
| `proyecto/progress/history.md` | Historial al cerrar |
| `proyecto/progress/*_{name}.md` | Informes por agente (ver `progress/README.md`) |
| `proyecto/infra/verify.ps1` / `verify.sh` | Validación estructural + tests |
| `proyecto/CHECKPOINTS.md` | Checklist C1–C6 |

## Plantillas canónicas

**Antes de crear o regenerar** un artefacto operativo, copiar desde `.harness/templates/proyecto/`:

| Acción | Plantilla |
|---|---|
| Bootstrap proyecto | `context.md.template`, `stack-tecnico.md.template`, `env.example.template` |
| Nueva feature en backlog | `feature-entry.json.template` → añadir a `features.json` |
| Nueva Spec | `spec-bdd.md.template` → `docs/specs/{name}.md` |
| Diseño técnico (architect) | `technical-design.md.template` → `progress/design_{name}.md` |
| Plan tests GATE 1.5 | `plan-test-mapping.md.template` → `progress/plan_{name}.md` |
| STOP pre-acción LARGE | `pre-action-plan.md.template` → `progress/pre_action_{name}.md` |
| Decisión Gate humana | `gate-decision.md.template` → `progress/gate{N}_{name}.md` |
| Análisis stack GATE 0 | `stack-analysis.md.template` → `progress/stack_analysis.md` |
| Escalado de alcance | `escalate-scope.md.template` → `progress/escalate_{name}.md` |
| Informe qa / impl / review / … | `report-{tipo}.md.template` → `progress/{tipo}_{name}.md` |
| Reset sesión | `progress-current.md.template` → `progress/current.md` |
| Cierre sesión | `progress-history-entry.md.template` → append `history.md` |
| Reset workspace | `templates/harness/workspace-state.md.template` → `workspace_state.md` |

Índice completo: `templates/proyecto/README.md`

## Sincronización `features.json` ↔ `workspace_state.md`

En **cada transición**, actualizar ambos:

| Acción pipeline | `features.json` status | `workspace_state` |
|---|---|---|
| Stack propuesto, antes G0 | `pending` (o feature activa sin Spec) | fase=`Esperando GATE 0`, `gate_pending=0`, `feature_id` si aplica |
| G0 aprobado | `pending` / continúa según feature | fase según siguiente paso; `gate_pending=ninguno` |
| Mini-GATE 0 (stack congelado) | sin cambio de status lógico | fase=`Esperando GATE 0`, `gate_pending=0` (delta stack) |
| Spec redactada, antes G1 | `awaiting_gate_1` | fase=`Esperando GATE 1`, `gate_pending=1`, `feature_id`, `spec_file` |
| G1 aprobado, requiere plan tests | `awaiting_gate_1_5` | fase=`Esperando GATE 1.5`, `gate_pending=1.5` |
| Plan tests (G1.5) | `awaiting_gate_1_5` | fase=`Esperando GATE 1.5`, `gate_pending=1.5` |
| G1 aprobado sin G1.5, o G1.5 aprobado | `in_progress` | fase=`Fase B — rojo`, `gate_pending=ninguno` |
| Pre-GATE 2 | `awaiting_gate_2` | fase=`Esperando GATE 2`, `gate_pending=2`; **`security_applies` fijado** (true/false + reason) |
| G2 rechazado (paso 18) | `in_progress` | fase según retrabajo (Fase A/B); `gate_pending=ninguno`; limpiar §4 si aplica |
| G2 aprobado | `done` | fase=`Cerrada`, `gate_pending=ninguno` |
| Bloqueo humano / 2-strikes | `blocked` | §4 Bloqueos en workspace_state; Orquestador STOP pipeline |
| Humano desbloquea tras 2-strikes | `in_progress` | fase = punto de retoma acordado; `strikes_count=0`; §4 limpio; `subagente en curso` según paso |

`feature_id` en workspace = `name` (slug) de la feature activa en `features.json`.

### Reanudar feature `blocked`

Tras intervención humana en 2-strikes o Spec bloqueada:

1. Humano confirma cómo continuar (reintentar mismo paso, cambiar enfoque, abortar).
2. Orquestador: `features.json` → `in_progress` (o `awaiting_gate_*` si corresponde).
3. `workspace_state`: `strikes_count=0`, limpiar §4, actualizar fase y `subagente en curso`.
4. Documentar en `progress/current.md` y `capture_learning.md`.
5. Reinvocar subagente en el paso acordado — **sin** tercer ciclo automático previo a desbloqueo.

## Pasos — arranque de sesión

1. Leer `proyecto/features.json` y `proyecto/progress/current.md`.
2. Ejecutar verify si stack §7 completa: `.\infra\verify.ps1` o `./infra/verify.sh`. Tras cambios en infra o bootstrap: `.\infra\smoke_bootstrap.ps1` o `./infra/smoke_bootstrap.sh`.
3. Alinear `workspace_state` con la feature activa (`in_progress` o gate pendiente).
4. Si hay desincronización, corregir y documentar en `progress/current.md`.

## Pasos — antes de GATE 2

1. Ejecutar `verify_traceability.md` (R-nnn).
2. Confirmar `features.json`: `security_applies` (`true` | `false` + `security_omission_reason`).
3. Ejecutar `security_scan.md` / `infra/verify_security.py` (Tanda B).
4. Ejecutar verify completo (tests + paso 6 Tanda B).
5. Recorrer `CHECKPOINTS.md` C1–C6; registrar en mensaje de GATE 2.
6. Confirmar informes: `progress/review_<name>.md`, `progress/security_<name>.md` si `security_applies: true`.

## Pasos — cierre de sesión / feature `done`

1. Verify en verde.
2. `features.json` → `done` para la feature cerrada.
3. Añadir entrada en `progress/history.md` (plantilla en ese fichero).
4. Resetear `progress/current.md` desde `templates/proyecto/progress-current.md.template`.
5. `workspace_state`: fase=`Cerrada`, `strikes_count=0`.
6. **Candidatos harness**: revisar `memory/pending-learnings.md` — si hay entradas **[candidato harness]** sin presentar (ver `capture_learning.md`), presentárselas al humano agrupadas, cada una con su origen (incidente/repetición) y coste/beneficio de promoverla a `rules/` o `skills/`. Aunque no haya entradas capturadas, hacerse la pregunta retrospectiva: *¿algo de esta sesión costó un incidente o se repitió, y merece ser regla o skill?* Promover **solo** lo que el humano apruebe.

## Anti-teléfono (subagentes)

Instruir a subagentes: **copiar plantilla** de `templates/proyecto/`, persistir en `proyecto/progress/`, responder **una línea**. Ver `templates/proyecto/README.md` y `proyecto/progress/README.md`.

| Agente | Plantilla |
|---|---|
| tech-analyst | `stack-tecnico.md.template` + `stack-analysis.md.template` |
| architect | `technical-design.md.template` |
| spec-architect | `spec-bdd.md.template` / `report-spec-blocked.md.template` |
| qa-engineer | `plan-test-mapping.md.template` / `report-qa.md.template` |
| developer | `report-impl.md.template` / `escalate-scope.md.template` |
| code-auditor | `report-refactor.md.template` |
| reviewer | `report-review.md.template` |
| security-auditor | `report-security.md.template` |
| docs-writer | `docs-module-readme.md.template` / `docs-api-endpoint.md.template` |
| tester | `report-coverage.md.template` |
| Orquestador | `pre-action-plan.md.template` / `gate-decision.md.template` / `progress-current.md.template` / `report-small-task.md.template` |

## Salida esperada

Estado proyecto coherente con harness; verify OK; informes en disco referenciables en Gates.

## Manejo de errores

- **verify falla estructura:** no avanzar Gates; corregir `features.json` o ficheros faltantes.
- **verify falla tests:** enrutar según `feature-dev.md` (developer / qa-engineer).
- **Dos features `in_progress`:** bloquear; humano elige cuál continuar.

## Cuándo NO usar

- Tareas **SMALL** sin entrada en `features.json` — opcional registrar en `progress/current.md` solo.
- Modificar `features.json` sin actualizar `workspace_state` (prohibido).
