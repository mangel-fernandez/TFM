# Plan pre-acción — F-019 chat-model-selection

> Agente: orchestrator · Skill: `pre_action_protocol.md`
> Plantilla: `templates/proyecto/pre-action-plan.md.template`
> Confirmación humana de arranque: recibida 2026-07-04 («Pues adelante con la lista corta e indicando la nota de "la velocidad varía según carga" […] Dale caña»).

## Clasificación

- **task_classification:** LARGE (DB-HEAVY)
- **Justificación:** Nueva columna en `user_preferences` (migración BD) + cambio de contrato API (`PATCH /user/preferences`, nuevo `GET /chat/models`) + selección de modelo por petición en `chat_service` + selector en la UI de Ajustes. Input del usuario que se inyecta en llamadas a un proveedor externo (string de modelo) → validación por whitelist en servidor → `security_applies: true`.

## Diagnóstico

- Fase actual: sin feature activa (F-015 cerrada y en producción 2026-07-04).
- Feature activa: F-019 chat-model-selection (nueva, se registra en `features.json`).
- Gates pendientes: 1 (Spec), 1.5 (aplica: 6 R-nnn previstos), 2.
- Stack: sin dependencia nueva ni cambio de stack → **no requiere GATE 0**.
- Migraciones: SQL vía MCP de Supabase (`apply_migration`), patrón F-015.
- **Base ya existente que reduce el riesgo:** el chat ya distingue anónimo/registrado (`get_optional_user` en `api/chat.py`); `run_agent_stream` ya recibe `user_id`; el modelo se resuelve en un único punto (`llm_client.get_model()`, usado en `chat_service.py:75`); `PATCH /user/preferences` ya existe con whitelist de campos (`USER_PREFERENCES_UPDATE_FIELDS`) y validadores `ALLOWED_*` en `UserPreferencesUpdate`.

## Contexto de producto (decisión humana 2026-07-04)

- Usuarios **sin registrar**: siempre el modelo por defecto del servidor (`LLM_MODEL`, que pasa a ser `openai/gpt-oss-20b` — el más ligero en créditos del free tier compartido).
- Usuarios **registrados**: pueden elegir modelo en Ajustes entre una **lista corta curada** (no los ~24 del catálogo NIM: solo modelos de texto con tool calling verificado con la clave del proyecto — el chat agentic lo exige — y coste razonable para la cuota compartida).
- La UI debe indicar que **«la velocidad de respuesta varía según la carga del servicio»** (medido 2026-07-04: mismas condiciones, 0,6 s a >180 s según modelo y momento — ver `pending-learnings.md`).
- Whitelist en servidor vía env var `LLM_ALLOWED_MODELS` (CSV) — ampliable sin tocar código, igual que `LLM_MODEL`. El backend NUNCA acepta un string de modelo fuera de la whitelist.

## Plan propuesto

1. **Fase A:** verificación en vivo de candidatos (sonda de tool calling con la clave real) + database-reviewer (diseño columna `user_preferences.llm_model`) → `progress/db_model-selection.md`.
2. spec-architect: Spec BDD `docs/specs/model-selection.md` con diseño BD y catálogo verificado integrados.
3. 🛑 **GATE 1** — aprobación de la Spec por el humano.
4. GATE 1.5 (aplica: 6 R-nnn): plan de tests `progress/plan_model-selection.md`.
5. **Fase B:** TDD por R-nnn en lotes cohesivos (precedente F-012/F-015), refactor, pase database-reviewer.
6. Doble puerta: reviewer + security-auditor (input de usuario hacia proveedor externo → obligatorio).
7. 🛑 **GATE 2** — aprobación final + migración + deploy.

### Gates que se alcanzarán

- [ ] GATE 1
- [ ] GATE 1.5
- [ ] GATE 2

### R-nnn previstos

- R-001 migración BD (`llm_model` nullable en `user_preferences`)
- R-002 catálogo servidor: whitelist `LLM_ALLOWED_MODELS` + `GET /chat/models` (público: modelos permitidos con etiqueta/descripción + cuál es el default)
- R-003 `PATCH /user/preferences` acepta `llm_model` validado contra whitelist (422 fuera de lista; `null` = volver al default)
- R-004 resolución de modelo por petición en el chat: registrado con preferencia → su modelo; anónimo o sin preferencia → `LLM_MODEL`
- R-005 export GDPR incluye `llm_model` (portabilidad de la preferencia)
- R-006 UI Ajustes: selector solo para registrados, con descripción por modelo y la nota de velocidad variable

## Pregunta al humano

Plan confirmado por instrucción explícita de arranque. Siguiente STOP: GATE 1 (Spec).
