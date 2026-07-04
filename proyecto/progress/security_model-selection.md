# Auditoría de seguridad — F-019 chat-model-selection (Fase B)

> Agente: security-auditor (doble puerta) · Fecha: 2026-07-04
> Veredicto: **PASS** — 0 Críticos · 0 Altos · 0 Medios · 2 Informativos
> Tanda B scan: `verify_security.py` limpio · sin dependencias nuevas

## Superficie analizada

Input de usuario (string de modelo) que acaba en llamadas a un proveedor externo
(NVIDIA NIM) con la clave compartida del servidor — la superficie crítica de esta feature.

## Verificaciones

- **El input del cliente JAMÁS llega al proveedor sin whitelist (defensa en doble capa):**
  1. Escritura: `UserPreferencesUpdate._check_llm_model` rechaza con 422 todo valor fuera de `allowed_models()` (probado: modelo inventado, `""`, 300 chars — `mock_db.execute.assert_not_called()` confirma que ni siquiera se toca la BD).
  2. Lectura: aunque la BD contuviera un valor manipulado (p. ej. escrito por otra vía), `resolve_model` lo re-valida contra la whitelist antes de usarlo y degrada al default. Un valor arbitrario en `user_preferences.llm_model` no puede inyectarse en la petición al proveedor.
- **SQL:** parametrizado; columna vía `USER_PREFERENCES_UPDATE_FIELDS` (whitelist de columnas, patrón decisions-log 2026-06-30 contra CWE-89).
- **`GET /chat/models` no filtra secretos:** respuesta construida exclusivamente con `MODEL_CATALOG` (constante) + `settings.llm_model` (id público del modelo). Ni `llm_api_key`, ni `llm_base_url`, ni configuración interna.
- **Autorización:** la preferencia se lee/escribe solo con JWT del propio usuario (`get_current_user` en PATCH; `WHERE user_id = :uid` en la lectura del chat). Sin acceso cross-user.
- **GDPR:** la preferencia se exporta (portabilidad, R-005 probado) y se borra con la cuenta (CASCADE vigente en `user_preferences`).
- **Logs sin PII:** la degradación de preferencia huérfana loguea el ID de modelo truncado a 60 chars (identificador técnico, no dato personal).
- **Cuota compartida:** la lista corta curada ES el control de coste — todos los modelos ofertados están verificados y dentro del free tier; los >200B quedaron fuera por diseño (Spec §Fuera de alcance).

## Informativos (no requieren acción)

1. **`GET /chat/models` sin rate limit específico:** endpoint público, estático y barato (sin BD, sin proveedor). El riesgo de abuso es de ancho de banda trivial. Si se añadiera contenido dinámico en el futuro, aplicar el limiter de slowapi como en POST /chat.
2. **`LLM_ALLOWED_MODELS` permite ampliar modelos sin código:** operativamente cómodo, pero un operador podría añadir un ID no verificado (rompería el chat de quien lo elija, sin impacto de seguridad — el catálogo con metadatos actúa de segunda whitelist: un ID fuera de `MODEL_CATALOG` no se sirve ni valida). Documentado en `.env.template`.
