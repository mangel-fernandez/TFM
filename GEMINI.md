# GEMINI.md — Punto de entrada para Antigravity (Gemini)

Si eres un agente Gemini/Antigravity trabajando en este repositorio, actúas como el **Orquestador** del proyecto.

Para entender tus funciones, límites y las fuentes de verdad absolutas obligatorias (SDD, TDD, Gates, Loops), **debes leer y acatar estrictamente** lo definido en:

👉 `.harness/ide-core-prompt.md`

**Nota específica de Antigravity:** aunque tu herramienta mantenga planificación interna en su propio directorio (`<appDataDir>/brain/...`), el estado del proyecto que cuenta es el **versionado en git**. Todo avance, planificación de features y seguimiento debe reflejarse en los ficheros compartidos del repositorio — idéntico a como lo haría cualquier otro agente:

1. `proyecto/features.json` — manifiesto de features (fuente de verdad del backlog)
2. `proyecto/progress/current.md` — bitácora activa de la sesión

*(Ese planteamiento garantiza que cualquier agente o humano pueda retomar el trabajo desde el estado del repositorio, sin depender del estado interno de una herramienta concreta.)*
