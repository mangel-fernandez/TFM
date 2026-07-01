# SKILL: escaneo de seguridad automatizado (Tanda B)

## Cuándo usar esta skill

La aplica **exclusivamente el Orquestador** (paso 12c de `feature-dev.md`). El Orquestador ejecuta los escaneos y pasa los resultados a `security-auditor.md` como evidencia objetiva — el auditor nunca ejecuta herramientas de escaneo para preservar su independencia como segunda puerta.

1. **Antes de invocar `security-auditor.md`** (paso 13) — evidencia objetiva para la segunda puerta.
2. **En `verify_traceability.md` / pre-GATE 2** — junto con `infra/verify.*` (paso 6 Tanda B).
3. **Tras cambios en `src/`, `infra/` o dependencias** durante sub-ciclo 13b — re-ejecutar antes de re-audit.

No sustituye `security_review.md` (juicio CRIT/ALTA/MEDIA/BAJA). **Complementa** con salida de herramientas.

## Prerequisitos

- `proyecto/stack-tecnico.md` §2 con filas **Tanda B** (escaneo secretos, audit deps, SAST) — completadas en GATE 0 o `N/A` documentado.
- Sección 7 del stack marcada tras GATE 0.
- PASS funcional previo de `reviewer.md` antes de escaneo pre-GATE 2.

## Comandos (stack-tecnico.md §2)

| Fila §2 | Propósito | Si falla |
|---|---|---|
| Escaneo secretos (Tanda B) | Credenciales / claves en repo | **FAIL** — bloquear hasta corregir |
| Audit dependencias (Tanda B) | CVEs HIGH/CRITICAL | **FAIL** — `dependency_audit.md` o fix |
| Análisis estático SAST (Tanda B) | Patrones inseguros | Reportar; CRIT/ALTA → FAIL |

Valores `N/A` o vacíos: omitir ese escaneo; el Orquestador documenta en `progress/security_{name}.md` o en GATE 2.

## Pasos de ejecución

1. Confirmar **PASS** previo de `reviewer.md` (paso 12).
2. Ejecutar escaneos desde raíz de `proyecto/`:
   ```powershell
   python infra/verify_security.py
   ```
   o vía `.\infra\verify.ps1` / `./infra/verify.sh` (incluye paso 6 Tanda B).
   *(En paso 12c la feature suele estar `in_progress`: el script ejecuta escaneos; la validación de informe `security_*` y `security_omission_reason` ocurre al pasar a `awaiting_gate_2` — paso 16 + `gate_checkpoint` GATE 2.)*
3. Si `verify_security.py` falla en escaneos → enrutar a `developer.md` (secretos/deps) o `tech-analyst.md` (deps nuevas → mini-GATE 0).
4. **Paso 13 (Orquestador):** evaluar criterios de `feature-dev.md` y fijar `security_applies: true` | `false` + `security_omission_reason` en `features.json`.
5. Invocar `security-auditor.md` solo si `security_applies: true`; adjuntar resumen de escaneos en `progress/security_{name}.md`.

## Salida esperada

- Escaneos §2 ejecutados u omitidos con motivo.
- Sin hallazgos bloqueantes automatizados (secretos, audit HIGH+).
- Si `awaiting_gate_2`: `progress/security_{name}.md` con PASS o omisión coherente con `security_applies`.

## Manejo de errores

- **Comando Tanda B no definido en stack:** escalar a `tech-analyst.md` en mini-GATE 0 o marcar `N/A` con justificación en §2.
- **Herramienta no instalada:** documentar en informe; usar baseline de `verify_security.py` (grep secretos) como mínimo.
- **False positive en secretos:** humano confirma en GATE 2; registrar en `pending-learnings.md`.

## Cuándo NO usar

- Antes de GATE 0 (stack §7 incompleta) — verify omite Tanda B.
- Features SMALL sin pipeline LARGE — solo si el humano pide revisión puntual.
