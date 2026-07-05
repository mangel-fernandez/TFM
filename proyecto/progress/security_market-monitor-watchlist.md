# Security Audit — F-021 market-monitor-watchlist

**Fecha:** 2026-07-05
**Agente:** security-auditor (orquestador inline)
**Spec:** `proyecto/docs/specs/market-monitor-watchlist.md`

## Alcance

- Backend: `api/market.py`, `api/watchlist.py`, `services/market_overview.py`
- Frontend: `components/dashboard/MarketMonitor.tsx`, `components/dashboard/WatchlistSection.tsx`
- Base de datos: tabla `user_watchlist` con RLS + política `user_watchlist_owner`
- GDPR: export actualizado en `api/user.py`

## Análisis

### Autenticación y autorización
- **GET /market/overview**: Endpoint público (sin auth), expone solo datos de mercado agregados → OK
- **GET/POST/DELETE /user/watchlist**: Todos requieren `get_current_user` (JWT Bearer) → OK
- **RLS**: `user_watchlist_owner` policy usa `auth.uid()`, ON DELETE CASCADE desde `auth.users` → OK
- **IDOR**: Watchlist queries filtran por `user_id = :uid` del token JWT, no del request body → Protegido

### Inyección SQL
- Todas las queries usan `text()` con parámetros nombrados (`:uid`, `:ticker`) → Sin riesgo
- Ticker validado con regex `^[A-Za-z0-9.\-]{1,20}$` tanto en POST (Pydantic) como DELETE (path param) → OK

### Input validation
- POST: Pydantic `field_validator` sanitiza (strip + upper + regex) → OK
- DELETE: Validación regex añadida en revisión → OK
- Límite de 3 favoritos verificado server-side antes del INSERT → OK

### Datos sensibles
- No se exponen datos personales en endpoints públicos
- Watchlist data (ticker + timestamp) = bajo riesgo PII
- GDPR export incluye watchlist → Cumple art. 20

### Frontend
- XSS: Todos los datos renderizados via JSX (React escapa automáticamente) → OK
- Links: `href={/asset/${ticker}}` con tickers validados server-side → OK
- Search debounce (300ms) previene flood de requests → OK

## Hallazgos

| # | Severidad | Descripción |
|---|-----------|-------------|
| 1 | Informativo | El count-then-insert en POST watchlist tiene una ventana teórica de race condition (dos POSTs simultáneos podrían superar el límite). Mitigado por UNIQUE constraint (el segundo INSERT fallaría con 409). Aceptable para MVP con límite de 3. |
| 2 | Informativo | `verify_security.py` Tanda B completada: baseline secretos limpio, no SAST/audit deps configurados (N/A documentado en stack §2). |

## Veredicto

**PASS**
