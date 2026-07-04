-- Migración F-019 chat-model-selection (R-001)
-- Fecha: 2026-07-04 · Diseño: progress/db_model-selection.md (database-reviewer PASS)
-- Aplicación: Supabase MCP apply_migration (nombre: add_llm_model_to_user_preferences)
--   Tras GATE 2 y ANTES de desplegar el backend (aditiva/nullable: no rompe el actual).
-- Reversión: ALTER TABLE public.user_preferences DROP COLUMN llm_model;
--
-- NULL = usar el modelo por defecto del servidor (LLM_MODEL). Sin CHECK de
-- valores a propósito: la whitelist es configuración (LLM_ALLOWED_MODELS),
-- no esquema. varchar(120) como defensa en profundidad de forma/longitud.

ALTER TABLE public.user_preferences
  ADD COLUMN llm_model varchar(120);
