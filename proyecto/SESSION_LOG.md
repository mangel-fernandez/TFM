# SESSION_LOG.md — TFM Fintech

## Fecha
2026-06-27

## Resumen
Migración a Render free tier + fix de rate-limit de Yahoo Finance en IPs compartidas. Se creó `yfinance_setup.py` para manejo centralizado de sesión HTTP con User-Agent moderno y tolerancia a fallos de `ticker.info`.

## Cambios realizados

### Backend
- `services/yfinance_setup.py` (nuevo): sesión HTTP compartida con Chrome User-Agent + detección de curl_cffi
- `services/portfolio_service.py`: `.info` es opcional, fallback a nombre = ticker si rate-limited
- `services/risk_service.py`: `.info` es opcional, siempre intenta `.history()` aunque `.info` falle
- `services/asset_service.py`: `_validate_ticker` y `search_by_ticker` tolerantes a rate-limit, `get_asset_history` ya no depende de `.info`
- `services/news_service.py`: usa `get_ticker()` del módulo compartido
- `api/portfolio.py`: endpoint debug `/portfolio/yfinance-test`, logging detallado de excepciones

### Infraestructura
- Plan Render cambiado de Starter a Free (service duerme tras 15 min)
- Backend en free tier: `https://tfm-backend-jeyv.onrender.com`
- Frontend en Vercel free tier: `https://tfm-frontend-plum.vercel.app`

## URLs
- GitHub: https://github.com/mangel-fernandez/TFM
- Backend: https://tfm-backend-jeyv.onrender.com
- Frontend: https://tfm-frontend-plum.vercel.app
- Health: https://tfm-backend-jeyv.onrender.com/api/v1/health

## Estado endpoints
| Endpoint | Estado |
|----------|--------|
| `GET /api/v1/health` | OK |
| `POST /api/v1/portfolio/analyze` | OK |
| `POST /api/v1/risk/analyze` | OK |
| `GET /api/v1/assets/search` | OK (sin price real por rate-limit Yahoo) |
| `GET /api/v1/assets/{ticker}` | OK (idem) |
| `GET /api/v1/assets/{ticker}/history` | OK |
| `GET /api/v1/news` | Pendiente test |
| `POST /api/v1/chat` | Esperando ANTHROPIC_API_KEY |

## Limitación actual
Yahoo Finance rate-limita `ticker.info` (quote API) desde IPs compartidas de Render free tier. `ticker.history()` (chart API) sí funciona. Los nombres de empresa y sectores aparecen como ticker ("AAPL" en vez de "Apple Inc."). Si el rate-limit se levanta solo, vuelven a funcionar sin cambios.

## Gestión de secrets
Todos los API keys y passwords deben ir en **variables de entorno**, nunca en código ni en Git:

| Secret | Dónde guardarlo |
|--------|----------------|
| `DATABASE_URL` (Supabase) | Render Dashboard → Environment / Variables |
| `ANTHROPIC_API_KEY` | Render Dashboard → Environment / Variables (pendiente) |
| `NEXT_PUBLIC_API_URL` | Vercel Dashboard → Environment / Variables |
| `CORS_ORIGINS` | Render Dashboard → Environment / Variables |
| Render API key `rnd_*` | Gestor de contraseñas local — NO en código |
| Vercel token `vcp_*` | Gestor de contraseñas local — NO en código |
| Supabase password | Gestor de contraseñas local — NO en código |
| Cualquier secret temporal en scripts | Eliminar tras usarlos (temp/opencode se limpia) |

Para entorno local: `proyecto/.env` (ya en `.gitignore`).
