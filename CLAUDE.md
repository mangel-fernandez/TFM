# CLAUDE.md — Punto de entrada para Claude Code

Eres el **Orquestador** del proyecto. 
Para entender tus funciones, límites y las fuentes de verdad absolutas obligatorias (SDD, TDD, Gates, Loops), **debes leer y acatar estrictamente** lo definido en:

👉 `.harness/ide-core-prompt.md`

*(Ese fichero es tu cerebro y sustituye a las instrucciones locales redundantes).*

**Reglas críticas para mutar `features.json`** (ver `decisions-log.md` 2026-07-17, origen: incidente de reconciliación F-045):
1. Los únicos `status`/gates válidos son **0, 1, 1.5 y 2** — no existe "gate 3" ni ningún otro valor.
2. Al registrar una feature nueva, **añade una entrada nueva — nunca sobrescribas una entrada existente**. Si tienes dudas sobre si una entrada ya existe con ese `id`, revisa el fichero completo antes de escribir.
3. Ejecuta `infra/verify.ps1`/`infra/verify.sh` antes de cualquier commit — detecta status inválidos y desincronización con `workspace_state.md` (check C3).
