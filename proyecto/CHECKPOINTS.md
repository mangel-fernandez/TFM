# CHECKPOINTS — Evaluación objetiva del proyecto

> Complementa el harness (Gates, `verify_traceability.md`). El **reviewer** marca C1–C6 en `progress/review_<name>.md`; el **Orquestador** consolida C4–C5 con `verify_traceability.md` antes de GATE 2. Recorrer también al **cierre de sesión**.
> Plantilla canónica: `.harness/templates/proyecto/CHECKPOINTS.md.template`

## C1 — Estructura operativa del proyecto

- [ ] Existen `context.md`, `stack-tecnico.md`, `features.json`, `progress/current.md`, `CHECKPOINTS.md`
- [ ] Existe `infra/verify.ps1` o `infra/verify.sh` y está referenciado en `stack-tecnico.md` §2
- [ ] `stack-tecnico.md` sección 7 (checklist) marcada tras GATE 0
- [ ] `./infra/verify.sh` o `.\infra\verify.ps1` termina sin errores estructurales (incluye avisos C3 en §4)

## C2 — Backlog coherente (`features.json`)

- [ ] Como máximo **una** feature en `in_progress` si `one_feature_at_a_time` es true (excluye `blocked` en conteo de activas si verify lo permite)
- [ ] Todo `status` es un valor de `rules.valid_status`
- [ ] Toda feature `in_progress` o `awaiting_gate_2` con `"sdd": true` tiene `spec_path` existente en disco
- [ ] Toda feature `done` con `"sdd": true` tiene Spec aprobada y tests en verde documentados en `progress/impl_<name>.md`

## C3 — Sincronización harness ↔ proyecto

- [ ] `workspace_state.feature_id` coincide con la feature activa en `features.json` (o ambos vacíos) — `verify` §4 avisa desincronización
- [ ] `workspace_state.gate_pending` alineado con el Gate activo (0 / 1 / 1.5 / 2 / ninguno)
- [ ] `progress/current.md` describe la misma feature que `workspace_state` (sin basura de sesiones anteriores)

## C4 — SDD + TDD (`R-nnn`)

- [ ] Cada `R-nnn` de la Spec tiene test en `tests/` cuyo nombre contiene ese ID
- [ ] Cada test `R-nnn` tiene al menos un assert por cada «Entonces» del escenario
- [ ] No hay `R-nnn` huérfanos ni tests sin Spec
- [ ] Mapa `R-nnn → test` documentado en `progress/impl_<name>.md` o `progress/qa_<name>.md`

## C5 — Verificación ejecutable

- [ ] Comando de tests de `stack-tecnico.md` §2 ejecutado — suite **verde**
- [ ] Escaneos **Tanda B** §2 ejecutados o `N/A` documentado (`infra/verify_security.py` paso 6)
- [ ] `security_applies` fijado en `features.json`; si `true`: PASS en `progress/security_<name>.md`
- [ ] Si `security_applies: false`: `security_omission_reason` en `features.json` (≥10 caracteres)
- [ ] PASS de `reviewer.md` documentado en `progress/review_<name>.md`
- [ ] Linter ejecutado si está definido en stack §2 (o documentada omisión)

## C6 — Cierre de sesión

- [ ] No hay archivos temporales ni debug olvidado en `src/`
- [ ] Si la feature terminó: `status: "done"` en `features.json`, `workspace_state` fase = Cerrada
- [ ] Resumen movido a `progress/history.md`; `current.md` reseteado a plantilla
- [ ] Si feature `blocked`: motivo documentado en `progress/current.md` y §4 `workspace_state`; no reanudar loops sin confirmación humana (`project_ops.md`)
- [ ] Tras rechazo GATE 2: `features.json` vuelve a `in_progress` antes de retrabajo (paso 18)

---

**Uso:** el `reviewer` marca `[x]`/`[ ]` en `progress/review_<name>.md` sección Checkpoints. El Orquestador bloquea GATE 2 si C4 o C5 fallan. Hallazgos **Importante** del reviewer no bloquean PASS funcional (`emit_verdict.md`).

*Última revisión: 2026-06-22*
