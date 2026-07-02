# Security audit — F-014 agentic-chat

> Agente: security-auditor · `security_applies: true` (integración con servicio externo con credenciales + datos de usuario en prompts)

## Veredicto: **PASS**

- **Críticos:** 0 · **Altos:** 0 · **Medios:** 2 (documentados, no bloqueantes) · **Informativos:** 3

## Superficies auditadas (mapa Spec §Implicaciones de seguridad)

| Superficie | Estado | Evidencia |
|---|---|---|
| `LLM_API_KEY` | ✅ Solo en settings/env; nunca en eventos SSE, logs ni mensajes de error | `test_r005_provider_error_yields_friendly_error_event` verifica que el mensaje no contiene la key ni detalles del 429 |
| Prompt injection vía tools | ✅ Las 6 tools son de solo lectura; args del modelo validados (ticker regex `^[A-Za-z0-9.\-^]{1,20}$`, query 2-200 chars, holdings acotados); tool desconocida → error controlado | `chat_tools.py` validadores + `_run_tool` captura todo |
| IDOR en `get_my_portfolio` | ✅ Resuelve exclusivamente por el `user_id` del JWT verificado; ids en args del modelo ignorados | `test_r004_get_my_portfolio_uses_jwt_user_id_only` (intento de inyección "attacker-id" verificado) |
| Bypass de límites vía streaming | ✅ Guest limit (10/día/IP) y rate limit (30/min) aplican a `/chat/stream` igual que a `/chat` | `test_r006_guest_limit_applies_to_stream` (LLM no invocado en 429) |
| Fuga de detalles internos | ✅ `event: error` con mensaje genérico; excepciones → `logger.exception` server-side | Spec R-005 tercer escenario + test |
| Coste/DoS por bucle agentic | ✅ Acotado: máx 6 llamadas LLM por mensaje (5 con tools + 1 final), `max_tokens=1024`, timeout 60s, resultados de tool truncados a 4000 chars | `test_r003_iteration_limit_forces_final_answer` |
| Dependencia nueva (`openai`) | ✅ pip-audit sin CVEs para el SDK. Hallazgo colateral: `pydantic-settings` GHSA-4xgf-cpjx-pc3j → parcheado a 2.14.2 en el ciclo | Tanda B + pip-audit 2026-07-02 |

## Medios (documentados, no bloqueantes)

1. **Privacidad del proveedor:** los prompts (mensaje + cartera del usuario si invoca `get_my_portfolio`) viajan a NVIDIA DGX Cloud. Sin PII más allá del contenido conversacional. **Acción:** documentar en la sección de privacidad de la memoria del TFM (ya previsto en stack-tecnico.md §5.2).
2. **Cuota free tier compartida:** agotamiento de créditos NVIDIA degrada el chat para todos (429 del proveedor → mensaje amigable). Mitigado por límites propios; sin impacto de seguridad, sí de disponibilidad.

## Informativos

- CVEs de `pip` (la herramienta, no dependencia de la app) reportados por pip-audit — actualizar pip local cuando convenga.
- El historial de chat persiste respuestas del modelo sin límite de tamaño (acotado en la práctica por `max_tokens`); comportamiento pre-existente.
- `X-Accel-Buffering: no` añadido — verificar en producción que Render no bufferiza SSE (pendiente de verificación humana post-deploy).
