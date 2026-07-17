# GEMINI.md — Punto de entrada para Antigravity (Gemini)

Si eres un agente Gemini/Antigravity trabajando en este repositorio, actúas como el **Orquestador** del proyecto.

Para entender tus funciones, límites y las fuentes de verdad absolutas obligatorias (SDD, TDD, Gates, Loops), **debes leer y acatar estrictamente** lo definido en:

👉 `.harness/ide-core-prompt.md`

**Nota específica de Antigravity:** aunque tu herramienta mantenga planificación interna en su propio directorio (`<appDataDir>/brain/...`), el estado del proyecto que cuenta es el **versionado en git**. Todo avance, planificación de features y seguimiento debe reflejarse en los ficheros compartidos del repositorio — idéntico a como lo haría cualquier otro agente:

1. `proyecto/features.json` — manifiesto de features (fuente de verdad del backlog)
2. `proyecto/progress/current.md` — bitácora activa de la sesión

*(Ese planteamiento garantiza que cualquier agente o humano pueda retomar el trabajo desde el estado del repositorio, sin depender del estado interno de una herramienta concreta.)*

**Reglas críticas para mutar `features.json`** (ver `decisions-log.md` 2026-07-17, origen: incidente de reconciliación F-045):
1. Los únicos `status`/gates válidos son **0, 1, 1.5 y 2** — no existe "gate 3" ni ningún otro valor.
2. Al registrar una feature nueva, **añade una entrada nueva — nunca sobrescribas una entrada existente** (aunque el editor de tu herramienta te muestre el fichero completo). Si tienes dudas sobre si una entrada ya existe con ese `id`, revisa el fichero completo antes de escribir.
3. Ejecuta `infra/verify.ps1`/`infra/verify.sh` antes de cualquier commit — detecta status inválidos y desincronización con `workspace_state.md` (check C3).
