# infra/ — Scripts de verificación del proyecto

Scripts ejecutables que validan **coherencia operativa** del proyecto (no del harness en `.harness/`).

## Scripts

| Script | Plataforma | Uso |
|---|---|---|
| `verify.ps1` | Windows PowerShell | `.\infra\verify.ps1` desde `proyecto/` |
| `verify.sh` | Linux / macOS / Git Bash | `./infra/verify.sh` desde `proyecto/` |

## Qué validan

1. Ficheros base: `context.md`, `stack-tecnico.md`, `features.json`, `progress/current.md`, `CHECKPOINTS.md`
2. `features.json`: estados válidos, máximo una feature `in_progress`
3. Spec en disco para features `in_progress` / `awaiting_gate_2` con `sdd: true`
4. **Opcional:** si `stack-tecnico.md` §7 está completa, ejecuta el comando de tests de §2

## Registro en stack

`tech-analyst.md` debe documentar en `stack-tecnico.md` §2:

| Acción | Comando |
|---|---|
| Verificar proyecto | `.\infra\verify.ps1` (Windows) o `./infra/verify.sh` |

El Orquestador ejecuta verify antes de GATE 0 (tras completar stack), GATE 2 y cierre de sesión (`project_ops.md`).
