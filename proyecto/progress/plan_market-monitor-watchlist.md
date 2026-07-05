# Plan de tests — F-021 market-monitor-watchlist

> Agente: qa-engineer · Skill: `plan_test_mapping.md`
> Spec: `proyecto/docs/specs/market-monitor-watchlist.md` (7 R-nnn)
> Fecha: 2026-07-05

## Mapeo R-nnn → Tests

### R-001 — Endpoint overview de mercado (Backend)

| Test | Archivo | Tipo |
|------|---------|------|
| R-001.1 GET /market/overview devuelve 200 con array `indices` de 9 elementos | `tests/backend/api/test_market_overview.py` | API |
| R-001.2 Cada elemento tiene ticker, label, price, change_pct, currency, closes | `tests/backend/api/test_market_overview.py` | API |
| R-001.3 `closes` es array de hasta 20 floats | `tests/backend/api/test_market_overview.py` | API |
| R-001.4 Segunda llamada dentro de 5 min usa caché (no llama a Finnhub) | `tests/backend/api/test_market_overview.py` | API |

### R-002 — Pestañas del monitor (Frontend)

| Test | Archivo | Tipo |
|------|---------|------|
| R-002.1 Renderiza 3 pestañas con labels correctos | `tests/frontend/components/market-monitor.test.tsx` | Component |
| R-002.2 Pestaña activa por defecto es "Índices populares" | `tests/frontend/components/market-monitor.test.tsx` | Component |
| R-002.3 "Mejores del día" muestra los 3 con mayor change_pct | `tests/frontend/components/market-monitor.test.tsx` | Component |
| R-002.4 "Peores del día" muestra los 3 con menor change_pct | `tests/frontend/components/market-monitor.test.tsx` | Component |

### R-003 — Card de índice con sparkline (Frontend)

| Test | Archivo | Tipo |
|------|---------|------|
| R-003.1 Card muestra label, ticker, precio y variación | `tests/frontend/components/market-monitor.test.tsx` | Component |
| R-003.2 Variación positiva → clase metric-up; negativa → metric-down | `tests/frontend/components/market-monitor.test.tsx` | Component |
| R-003.3 Sparkline se renderiza con closes válidos | `tests/frontend/components/market-monitor.test.tsx` | Component |
| R-003.4 Card es un link a /asset/{ticker} | `tests/frontend/components/market-monitor.test.tsx` | Component |

### R-004 — Migración tabla watchlist (BD)

| Test | Archivo | Tipo |
|------|---------|------|
| R-004.1 Tabla existe con las 4 columnas correctas | Verificación MCP post-migración | Manual |

*Nota: La migración se verifica via MCP (information_schema + advisor). No se escribe test automatizado para DDL.*

### R-005 — CRUD de watchlist (Backend)

| Test | Archivo | Tipo |
|------|---------|------|
| R-005.1 POST /user/watchlist con ticker válido → 201 | `tests/backend/api/test_watchlist.py` | API |
| R-005.2 GET /user/watchlist devuelve items del usuario | `tests/backend/api/test_watchlist.py` | API |
| R-005.3 POST duplicado → 409 | `tests/backend/api/test_watchlist.py` | API |
| R-005.4 POST con 3 existentes → 422 (límite) | `tests/backend/api/test_watchlist.py` | API |
| R-005.5 DELETE /user/watchlist/{ticker} → 204 | `tests/backend/api/test_watchlist.py` | API |
| R-005.6 DELETE ticker inexistente → 204 (idempotente) | `tests/backend/api/test_watchlist.py` | API |
| R-005.7 Sin auth → 401 en POST/GET/DELETE | `tests/backend/api/test_watchlist.py` | API |
| R-005.8 GET /user/export incluye watchlist | `tests/backend/api/test_watchlist.py` | API |

### R-006 — Sección favoritos en dashboard (Frontend)

| Test | Archivo | Tipo |
|------|---------|------|
| R-006.1 Usuario autenticado con favoritos ve la sección | `tests/frontend/app/dashboard-watchlist.test.tsx` | Page |
| R-006.2 Estado vacío muestra CTA "Añade tus activos favoritos" | `tests/frontend/app/dashboard-watchlist.test.tsx` | Page |
| R-006.3 Botón × llama DELETE y quita la card | `tests/frontend/app/dashboard-watchlist.test.tsx` | Page |
| R-006.4 Botón + abre buscador y POST añade el activo | `tests/frontend/app/dashboard-watchlist.test.tsx` | Page |
| R-006.5 Usuario no autenticado no ve la sección | `tests/frontend/app/dashboard-watchlist.test.tsx` | Page |

### R-007 — Caché diferenciada (Backend)

| Test | Archivo | Tipo |
|------|---------|------|
| R-007.1 mini-history usa TTL de 300s (distinto de quotes 30s) | `tests/backend/api/test_market_overview.py` | API |

## Resumen

| Capa | Archivo | Tests |
|------|---------|-------|
| Backend | `test_market_overview.py` | 5 (R-001 × 4 + R-007 × 1) |
| Backend | `test_watchlist.py` | 8 (R-005 × 8) |
| Frontend | `market-monitor.test.tsx` | 8 (R-002 × 4 + R-003 × 4) |
| Frontend | `dashboard-watchlist.test.tsx` | 5 (R-006 × 5) |
| **Total** | | **26 tests** |

## Batching propuesto

| Lote | R-nnn | Justificación |
|------|-------|---------------|
| L1 | R-001 + R-007 | Backend: endpoint overview + caché diferenciada (acoplados) |
| L2 | R-002 + R-003 | Frontend: monitor con pestañas + cards (mismo componente) |
| L3 | R-004 + R-005 | BD + Backend: migración + CRUD watchlist (dependencia directa) |
| L4 | R-006 | Frontend: sección favoritos (depende de L3 para los endpoints) |
