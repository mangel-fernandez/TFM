# proyecto/ — Código y operativa del producto

Capa de aplicación separada del harness (`.harness/`). Los agentes SDD+TDD escriben aquí según su dominio exclusivo.

## Mapa de lectura (divulgación progresiva)

| Fichero / carpeta | Qué contiene | Cuándo leerlo |
|---|---|---|
| `context.md` | Visión, problema, usuarios | Siempre al iniciar (humano escribe) |
| `stack-tecnico.md` | Stack, comandos, convenciones | Antes de cualquier subagente (GATE 0) |
| `features.json` | Backlog y estado por feature | Al empezar sesión; Orquestador sincroniza con `workspace_state` |
| `docs/` | Specs BDD con IDs `R-nnn` | Fase A; GATE 1 |
| `tests/` | Tests (qa-engineer, tester) | Fase B |
| `src/` | Código (developer, code-auditor) | Fase B |
| `infra/` | `verify.ps1` / `verify.sh` | GATE 0, GATE 2, cierre sesión |
| `progress/` | Bitácora e informes por agente | Durante toda la sesión |
| `CHECKPOINTS.md` | Criterios objetivos de cierre | Antes de GATE 2 |

**Plantillas canónicas** (mismo formato siempre): `.harness/templates/proyecto/README.md`

| Bootstrap | Plantilla |
|---|---|
| `context.md` | `context.md.template` |
| `stack-tecnico.md` | `stack-tecnico.md.template` |
| `.env.example` | `env.example.template` |
| `features.json` | `features.json.template` |
| `CHECKPOINTS.md` | `CHECKPOINTS.md.template` |

## Estados de feature (`features.json`)

| Status | Significado | Harness (`workspace_state`) |
|---|---|---|
| `pending` | En backlog, sin Spec | Sin feature activa |
| `awaiting_gate_1` | Spec redactada, espera humano | `Esperando GATE 1`, `gate_pending=1` |
| `awaiting_gate_1_5` | Plan test ↔ R-nnn, espera humano | `Esperando GATE 1.5`, `gate_pending=1.5` |
| `in_progress` | Spec aprobada, Fase B TDD | `Fase B — *`, `feature_id` activo |
| `awaiting_gate_2` | Implementación lista, espera humano | `Esperando GATE 2`, `gate_pending=2` |
| `done` | Cerrada con tests verdes | `Cerrada` |
| `blocked` | Atascada; razón en `progress/current.md` | Bloqueo en §4 workspace_state |

**Desbloqueo (`blocked`):** intervención humana → Orquestador pone `in_progress` (o `awaiting_gate_*`), `strikes_count=0`, limpia §4 y reinvoca el paso acordado (`.harness/skills/project_ops.md`, `.harness/subagents/orchestrator.md`).

**GATE 2 rechazado:** Orquestador resetea a `in_progress` y enruta retrabajo (paso 18, `feature-dev.md`).

**Regla:** el Orquestador mantiene `features.json` y `workspace_state.md` **alineados** en cada transición (skill `project_ops.md`).

### Campos de seguridad (Tanda B) por feature

| Campo | Valores | Cuándo |
|---|---|---|
| `security_applies` | `null` → `true` \| `false` | Orquestador fija en paso 13 (`feature-dev.md`) |
| `security_omission_reason` | Texto ≥10 chars si `false` | Obligatorio antes de `awaiting_gate_2` |

## Flujo por feature (resumen)

```
features.json: pending
  → spec-architect → docs/specs/<name>.md
  → awaiting_gate_1 → 🛑 GATE 1
  → [awaiting_gate_1_5] → 🛑 GATE 1.5
  → in_progress → TDD por R-nnn (informes en progress/)
  → awaiting_gate_2 → 🛑 GATE 2
  → done

  (2-strikes → blocked → humano desbloquea → retoma paso acordado)
  (GATE 2 rechazado → in_progress + retrabajo paso 18)
```

Detalle completo: `.harness/pipelines/feature-dev.md`

## Anti-teléfono

Cada subagente escribe informes en `progress/` (ver `progress/README.md`). El chat solo lleva referencias del tipo `PASS -> progress/review_<name>.md`.

## Verificación

```powershell
cd proyecto
.\infra\verify.ps1
```

```bash
cd proyecto && ./infra/verify.sh
```

Registrar el comando en `stack-tecnico.md` §2 tras GATE 0.

---

*Complemento operativo inspirado en Harness-sdd; integrado con harness SDD+TDD de 3 Gates HITL (+ GATE 1.5 opcional).*
