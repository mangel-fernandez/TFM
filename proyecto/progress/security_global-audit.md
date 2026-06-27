# Security review — global-audit

> Agente: security-auditor · Fecha: 2026-06-27
> Revisión completa del proyecto tras migración a Render free tier.

---
feature_id: global-audit
evaluator: security-auditor
verdict: PASS
---

**Veredicto:** PASS — sin bloqueantes. 1 hallazgo MEDIA.

## Escaneos Tanda B (automáticos)

| Escaneo | Resultado | Notas |
|---------|-----------|-------|
| Secretos | LIMPIO | baseline verify_security.py + patrones adicionales (rnd_*, vcp_*, sbp_*, sk-*) |
| Audit deps | N/A | Sin comando configurado en stack-tecnico.md §2 |
| SAST | N/A | Sin comando configurado en stack-tecnico.md §2 |

## Hallazgos

| Severidad | Ubicación | Descripción | Recomendación |
|-----------|-----------|-------------|---------------|
| MEDIA | `proyecto/src/backend/core/config.py:9` | Default value `postgres:postgres` en `database_url` — aunque solo aplica si no hay `DATABASE_URL` en env, es un secreto local por defecto | Cambiar a `""` (vací́o) y forzar error si no está configurada en producción |

## Detalle por categoría

### Gestión de secretos — PASS
- `.gitignore`: `.env`, `.env.*` ignorados (solo `!.env.template`). OK.
- `.env.example`: eliminado del repo y del tracking. OK.
- `SESSION_LOG.md`: solo patrones con wildcard (`rnd_*`, `vcp_*`), no valores reales. OK.
- `verify_security.py`: baseline grep + patrones específicos para Render/Vercel/Supabase/Anthropic. OK.
- `corporate-policies.md` §2.1: política actualizada con tabla de permisos `.env.*`. OK.

### CORS — PASS
- `allow_origins` lee de `settings.cors_origins` (variable de entorno `CORS_ORIGINS`).
- En Render: `["http://localhost:3000","https://tfm-frontend-plum.vercel.app"]`.
- No usa `["*"]`. OK.

### Validación de entrada — PASS
- Todos los endpoints de búsqueda usan `Query(min_length=2)`.
- Límite de news: `Query(default=20, le=100)`.
- Schemas Pydantic validan tipos automáticamente.

### SQL injection — PASS
- Todas las consultas usan SQLAlchemy ORM con `select()` y parámetros vinculados.
- Único `text()` es para `CREATE EXTENSION IF NOT EXISTS vector` en lifespan (sin input usuario).

### Configuración segura — PASS
- `anthropic_api_key` default `""` — si no está configurado, el chat informa al usuario.
- `cors_origins` default `["http://localhost:3000"]` — seguro para desarrollo.
- `database_url` default con credencial local — ver hallazgo MEDIA.

### Dependencias
- Backend: FastAPI, SQLAlchemy, yfinance, httpx — sin `requests` en prod.
- Frontend: Next.js 14, React 18, Tailwind 3.4 — versiones recientes.
- Pendiente: configurar `pip-audit` y `npm audit` en stack-tecnico.md §2.

## Resumen

- Críticos: 0
- Altos: 0
- Medios: 1 (database_url default local)
- Bajos: 0
- Bloquea GATE 2: No — PASS

## Confianza del análisis: Alta
- Escaneo automatizado ejecutado + revisión manual de todos los patrones de seguridad relevantes.
