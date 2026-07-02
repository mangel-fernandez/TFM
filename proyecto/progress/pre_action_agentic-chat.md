# Plan pre-acción — F-014 (agentic-chat)

> Agente: orchestrator · Skill: `pre_action_protocol.md`
> Plantilla: `templates/proyecto/pre-action-plan.md.template`
> Destino: `proyecto/progress/pre_action_agentic-chat.md`
> **STOP** — esperar confirmación humana antes de ejecutar.

## Clasificación

- **task_classification:** LARGE
- **Justificación:** Comportamiento nuevo para el usuario (chat agentic con tool use + respuestas en streaming), cambio de contrato API (`/chat` pasa a SSE), integración con servicio externo con credenciales (NVIDIA NIM), nueva dependencia mayor (`openai` SDK) → mini-GATE 0 stack delta. Multi-módulo: backend (`chat_service`, `config`, endpoint) + frontend (`app/chat`, `lib/api.ts`).

## Diagnóstico

- Fase actual: sin feature activa (F-001–F-013 done, deploy a producción completado 2026-07-02)
- Feature activa: ninguna → se registra **F-014 agentic-chat**
- Gates pendientes: mini-GATE 0 (stack delta) → GATE 1 (Spec) → GATE 1.5 probable (5+ R-nnn) → GATE 2
- Origen: informe de optimización 2026-07-02 (§1.1, §1.2) + decisión del humano de usar modelos gratuitos de NVIDIA (`gpt-oss-120b` vía build.nvidia.com)

## Alcance propuesto

**Backend:**
1. Cliente LLM agnóstico del proveedor: SDK `openai` con `base_url` configurable por entorno (`LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`). Por defecto: NVIDIA NIM (`https://integrate.api.nvidia.com/v1`, `openai/gpt-oss-120b`). Anthropic sigue siendo enchufable vía su endpoint de compatibilidad OpenAI, sin cambiar código.
2. Migrar `chat_service.py` de heurísticas de keywords/regex a **tool use nativo**: exponer `search_assets`, `get_asset_detail`, `analyze_portfolio`, `search_news` (+ snapshot de mercado) como tools; bucle de tool-calling con límite de iteraciones.
3. **Streaming SSE** en el endpoint `/chat` (FastAPI `StreamingResponse`).
4. Conservar: rate limiting existente (30/min), persistencia de historial, contexto de cartera para usuarios auth, modo degradado sin API key.

**Frontend:**
5. `app/chat/page.tsx` + `lib/api.ts`: consumo del stream SSE con render incremental.

**Fuera de alcance (features futuras):** evaluación cuantitativa del RAG (informe §1.3), cambios en el modelo de dispersión (§1.5).

## Plan propuesto (orden de subagentes)

1. `tech-analyst` — delta de stack en `stack-tecnico.md` §5.2 (SDK openai + NVIDIA NIM) → **mini-GATE 0**
2. `spec-architect` — Spec BDD `proyecto/docs/specs/agentic-chat.md` (+ `architect` por impacto multi-módulo)
3. **GATE 1** — aprobación de Spec (+ GATE 1.5 plan de tests si 5+ R-nnn)
4. Fase B — TDD por R-nnn (`qa-engineer` + `developer`), refactor (`code-auditor`)
5. Doble puerta: `reviewer` + `security-auditor` (security_applies: true — credenciales de servicio externo, datos de usuario en prompts)
6. **GATE 2** — aprobación final + cierre (`project_ops`, promoción de aprendizajes)

### Gates que se alcanzarán

- [ ] mini-GATE 0 (stack delta)
- [ ] GATE 1
- [ ] GATE 1.5 (probable)
- [ ] GATE 2

### R-nnn previstos

A definir en Spec. Estimación preliminar: cliente LLM configurable, definición de tools, bucle tool-use, streaming SSE backend, consumo streaming frontend, modo degradado, límites/errores del proveedor (~6-8 R-nnn).

## Pregunta al humano

¿Confirmas este plan y apruebas el delta de stack (mini-GATE 0)? (sí / no / matizar)
