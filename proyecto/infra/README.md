# infra/ — Scripts de verificación del proyecto

Scripts ejecutables que validan **coherencia operativa** del proyecto (no del harness en `.harness/`).

## Scripts

| Script | Plataforma | Uso |
|---|---|---|
| `verify.ps1` | Windows PowerShell | `.\infra\verify.ps1` desde `proyecto/` |
| `verify.sh` | Linux / macOS / Git Bash | `./infra/verify.sh` desde `proyecto/` |

## Qué validan

1. **Ficheros base:** `context.md`, `stack-tecnico.md`, `features.json`, `progress/current.md`, `CHECKPOINTS.md`
2. **`features.json`:** estados en `rules.valid_status`, máximo una feature `in_progress` si `one_feature_at_a_time`
3. **Spec en disco:** features `in_progress` / `awaiting_gate_*` / `awaiting_gate_2` con `sdd: true` deben tener `spec_path` existente
4. **C3 — Sync harness ↔ proyecto (warn):** `workspace_state.feature_id` y `gate_pending` alineados con la feature activa en `features.json` (no bloquea; aviso en §4 de CHECKPOINTS)
5. **Tests (opcional):** si `stack-tecnico.md` §7 está completa, ejecuta el comando de tests de §2

La trazabilidad **C4 R-nnn** y la consolidación **C5** antes de GATE 2 las ejecuta el Orquestador con `verify_traceability.md`, no estos scripts.

## Registro en stack

`tech-analyst.md` debe documentar en `stack-tecnico.md` §2:

| Acción | Comando |
|---|---|
| Verificar proyecto | `.\infra\verify.ps1` (Windows) o `./infra/verify.sh` |

El Orquestador ejecuta verify tras completar stack (GATE 0 / mini-GATE 0), antes de GATE 2 y al cierre de sesión (`project_ops.md`).
