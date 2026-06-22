# infra/ — Scripts de verificación del proyecto

Scripts ejecutables que validan **coherencia operativa** del proyecto (no del harness en `.harness/`).

## Scripts

| Script | Plataforma | Uso |
|---|---|---|
| `verify.ps1` | Windows PowerShell | `.\infra\verify.ps1` desde `proyecto/` |
| `verify.sh` | Linux / macOS / Git Bash | `./infra/verify.sh` desde `proyecto/` |
| `verify_security.py` | Cross-platform (Python 3) | Invocado por verify paso 6 o directamente |

## Qué validan

1. **Ficheros base:** `context.md`, `stack-tecnico.md`, `features.json`, `progress/current.md`, `CHECKPOINTS.md`
2. **`features.json`:** estados en `rules.valid_status`, máximo una feature `in_progress` si `one_feature_at_a_time`
3. **Spec en disco:** features activas con `sdd: true` deben tener `spec_path` existente
4. **C3 — Sync harness ↔ proyecto (warn):** `workspace_state` ↔ `features.json`
5. **Tests (opcional):** si `stack-tecnico.md` §7 completa, ejecuta tests §2
6. **Tanda B seguridad:** escaneos §2 (secretos, audit deps, SAST) o baseline; si `awaiting_gate_2`: exige `security_applies` + informe PASS u omisión documentada

La trazabilidad **C4 R-nnn** la consolida el Orquestador con `verify_traceability.md`. **C5** incluye Tanda B y informes reviewer/security.

## Registro en stack

`tech-analyst.md` documenta en `stack-tecnico.md` §2:

| Acción | Comando |
|---|---|
| Verificar proyecto | `.\infra\verify.ps1` o `./infra/verify.sh` |
| Escaneo secretos (Tanda B) | Herramienta del stack o `N/A` (baseline en verify) |
| Audit dependencias (Tanda B) | `npm audit`, `pip audit`, etc. o `N/A` |
| SAST (Tanda B) | Comando del stack o `N/A` |

Skill: `.harness/skills/security_scan.md`
