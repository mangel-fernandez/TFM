# Spec: Monitor de mercado + Watchlist de favoritos

> Feature: `market-monitor-watchlist` · `features.json` id F-021
> Plantilla: `.harness/templates/proyecto/spec-bdd.md.template`
> Estado: borrador → GATE 1

## Contexto

El dashboard actual muestra solo 3 tarjetas de índices (SPY, QQQ, DIA) sin sparklines ni pestañas. Los usuarios no pueden personalizar qué activos ven al entrar. Esta feature transforma la sección "Mercado" del dashboard en un monitor financiero con 3 pestañas (Popular Indices, Top Performers, Under Performers) y permite a los usuarios registrados añadir hasta 3 activos favoritos con persistencia en base de datos, todo con sparklines y variación porcentual.

## Requerimientos

- **R-001:** Endpoint backend `GET /market/overview` que devuelve quotes y mini-history (últimos 20 closes) para una lista curada de 9 ETFs proxy de índices globales, con caché de 5 minutos.
- **R-002:** Sección "Hoy en los mercados" con 3 pestañas: Popular (orden fijo), Top Performers (3 con mayor `change_pct`), Under Performers (3 con menor `change_pct`). Cada pestaña muestra 3 cards.
- **R-003:** Cada card muestra: ticker con etiqueta legible, precio formateado, variación % con color (verde positivo, terracota negativo), sparkline SVG con gradiente de fondo. Cards clicables → `/asset/{ticker}`.
- **R-004:** Migración BD: tabla `user_watchlist` con `(id, user_id, ticker, added_at)`, FK a `auth.users(id) ON DELETE CASCADE`, UNIQUE `(user_id, ticker)`, RLS habilitado con política owner.
- **R-005:** Endpoints CRUD autenticados: `GET /user/watchlist` (lista de tickers), `POST /user/watchlist` (añadir, máx 3, 409 si duplicado, 422 si límite), `DELETE /user/watchlist/{ticker}` (quitar). Export GDPR (`GET /user/export`) incluye watchlist.
- **R-006:** Sección "Mis favoritos" en el dashboard para usuarios autenticados: cards con el mismo estilo que el monitor, botón "+" para buscar y añadir (reutiliza `searchAssets`), botón "×" para quitar. Estado vacío con CTA "Añade tus activos favoritos". Máximo 3 favoritos visible.
- **R-007:** Caché diferenciada en el backend: quotes con TTL de 60s (actual), candles de mini-history con TTL de 5 min (nuevo), para reducir consumo de Finnhub.

## Escenario: R-001 — Endpoint overview de mercado

**Dado** que la lista curada de ETFs proxy es: SPY (S&P 500), QQQ (NASDAQ), DIA (Dow Jones), EWJ (Nikkei), FXI (China), EWG (DAX), EWU (FTSE), EWP (IBEX), EEM (Emergentes)
**Cuando** un cliente (autenticado o no) hace `GET /api/v1/market/overview`
**Entonces** recibe un JSON con un array `indices` donde cada elemento contiene: `ticker`, `label`, `price`, `change_pct`, `currency` y `closes` (array de hasta 20 floats representando los últimos 20 precios de cierre diarios)
**Y** la respuesta está cacheada 5 minutos (peticiones dentro de la ventana devuelven los mismos datos sin llamar a Finnhub)

## Escenario: R-002 — Pestañas del monitor

**Dado** que el usuario está en la página principal (dashboard)
**Cuando** se carga la sección "Hoy en los mercados"
**Entonces** se muestran 3 pestañas: "Índices populares", "Mejores del día", "Peores del día"
**Y** la pestaña activa por defecto es "Índices populares"
**Y** "Índices populares" muestra las 3 primeras del orden fijo (SPY, QQQ, DIA)
**Y** "Mejores del día" muestra las 3 con mayor `change_pct` del array `indices`
**Y** "Peores del día" muestra las 3 con menor `change_pct` del array `indices`

## Escenario: R-003 — Card de índice con sparkline

**Dado** que una pestaña del monitor está activa y los datos se han cargado
**Cuando** se renderiza una card de índice
**Entonces** muestra: la etiqueta legible (ej. "S&P 500"), el ticker entre paréntesis, el precio con formato numérico y divisa, la variación % con clase `metric-up` (positiva) o `metric-down` (negativa), y un sparkline SVG de los últimos 20 closes con gradiente de fondo (verde si positivo, terracota si negativo)
**Y** al hacer clic en la card, el usuario navega a `/asset/{ticker}`

## Escenario: R-004 — Migración tabla watchlist

**Dado** que se aplica la migración `create_user_watchlist`
**Cuando** se verifica el esquema en Supabase
**Entonces** la tabla `user_watchlist` existe con columnas `id` (uuid PK), `user_id` (uuid FK NOT NULL), `ticker` (varchar(20) NOT NULL), `added_at` (timestamptz NOT NULL)
**Y** existe un constraint UNIQUE sobre `(user_id, ticker)`
**Y** la FK a `auth.users(id)` tiene `ON DELETE CASCADE`
**Y** RLS está habilitado con una política `user_watchlist_owner` para ALL usando `user_id = auth.uid()`

## Escenario: R-005 — CRUD de watchlist

**Dado** un usuario autenticado sin favoritos
**Cuando** hace `POST /api/v1/user/watchlist` con body `{"ticker": "AAPL"}`
**Entonces** recibe 201 con `{"ticker": "AAPL", "added_at": "..."}`
**Y** `GET /api/v1/user/watchlist` devuelve `{"items": [{"ticker": "AAPL", "added_at": "..."}]}`

**Dado** un usuario autenticado con 3 favoritos
**Cuando** hace `POST /api/v1/user/watchlist` con body `{"ticker": "NVDA"}`
**Entonces** recibe 422 con detail indicando que el límite es 3

**Dado** un usuario autenticado con "AAPL" en su watchlist
**Cuando** hace `POST /api/v1/user/watchlist` con body `{"ticker": "AAPL"}`
**Entonces** recibe 409 con detail indicando duplicado

**Dado** un usuario autenticado con "AAPL" en su watchlist
**Cuando** hace `DELETE /api/v1/user/watchlist/AAPL`
**Entonces** recibe 204
**Y** `GET /api/v1/user/watchlist` ya no incluye "AAPL"

**Dado** un usuario no autenticado
**Cuando** hace `POST /api/v1/user/watchlist` con body `{"ticker": "AAPL"}`
**Entonces** recibe 401

**Dado** un usuario autenticado con favoritos en su watchlist
**Cuando** hace `GET /api/v1/user/export`
**Entonces** el JSON de exportación incluye la clave `"watchlist"` con sus tickers

## Escenario: R-006 — Sección favoritos en dashboard

**Dado** un usuario autenticado con favoritos (ej. AAPL, MSFT)
**Cuando** se carga el dashboard
**Entonces** aparece la sección "Mis favoritos" debajo del monitor de mercado
**Y** muestra cards con el mismo estilo (sparkline, precio, variación)
**Y** cada card tiene un botón "×" que al pulsarlo ejecuta `DELETE /user/watchlist/{ticker}` y la elimina de la vista

**Dado** un usuario autenticado sin favoritos
**Cuando** se carga el dashboard
**Entonces** la sección "Mis favoritos" muestra un estado vacío con texto "Añade tus activos favoritos" y un botón "+" que abre un buscador

**Dado** un usuario autenticado con menos de 3 favoritos
**Cuando** pulsa el botón "+" en la sección de favoritos
**Entonces** aparece un campo de búsqueda que usa `searchAssets` con debounce
**Y** al seleccionar un resultado, se ejecuta `POST /user/watchlist` y el activo aparece como card en la sección

**Dado** un usuario no autenticado
**Cuando** se carga el dashboard
**Entonces** la sección "Mis favoritos" NO se muestra

## Escenario: R-007 — Caché diferenciada para mini-history

**Dado** que el endpoint `GET /market/overview` necesita candles (últimos 20 closes) para los 9 ETFs
**Cuando** se solicita la mini-history de un ETF
**Entonces** los datos se cachean con TTL de 5 minutos (300 s)
**Y** los quotes siguen con TTL de 30-60 s (sin cambio respecto al comportamiento actual)
**Y** dentro de la ventana de caché, no se realizan llamadas adicionales a Finnhub

## Notas de diseño

### Lista curada de ETFs proxy

| ETF | Índice que replica | Label |
|-----|-------------------|-------|
| SPY | S&P 500 | S&P 500 |
| QQQ | NASDAQ 100 | NASDAQ |
| DIA | Dow Jones | Dow Jones |
| EWJ | Nikkei 225 | Nikkei |
| FXI | FTSE China 50 | China |
| EWG | DAX | DAX |
| EWU | FTSE 100 | FTSE |
| EWP | MSCI Spain | IBEX |
| EEM | MSCI EM | Emergentes |

### Endpoint `GET /market/overview` — estructura de respuesta

```json
{
  "indices": [
    {
      "ticker": "SPY",
      "label": "S&P 500",
      "price": 543.21,
      "change_pct": 0.0127,
      "currency": "USD",
      "closes": [530.1, 531.5, ..., 543.21]
    }
  ]
}
```

### Diseño BD

Ver `progress/db_market-monitor-watchlist.md` — tabla `user_watchlist`, PASS diseño.

### Frontend

- Las cards siguen el patrón `.card` existente con hover y link a `/asset/{ticker}`
- Sparkline reutiliza `topbar/Sparkline.tsx` (F-016), ampliado con gradiente de fondo
- Las pestañas son botones con estado local (sin routing)
- La sección de favoritos usa auth context (`useSession`) para decidir si se muestra

## Casos límite considerados

- Finnhub devuelve `null` para un ETF → la card se omite del grid (degradación silenciosa)
- Candles vacíos para un ETF → sparkline no se renderiza, card muestra precio sin gráfico
- Usuario con 3 favoritos pulsa "+" → el botón se deshabilita con tooltip "Límite de 3 favoritos"
- Ticker de favorito eliminado en Finnhub → card muestra "Sin datos" en vez de crashear
- 0 ETFs responden → sección "Hoy en los mercados" muestra skeleton indefinido
- `DELETE /user/watchlist/{ticker}` con ticker inexistente → 204 (idempotente)

## Fuera de alcance

- Tiempo real / WebSocket para actualización sin recarga
- Más de 3 favoritos por usuario
- Más de 9 ETFs en el monitor curado
- Notificaciones de precio en favoritos (→ F-017)
- Persistencia de la pestaña activa entre sesiones

## Implicaciones de seguridad (Tanda B)

| R-nnn | Superficie | Comportamiento / restricción esperada |
|---|---|---|
| R-004 | BD / RLS | RLS habilitado + política owner; FK con ON DELETE CASCADE para GDPR |
| R-005 | auth / input | Solo usuarios autenticados; ticker sanitizado (varchar 20, regex simple); límite de 3 en capa aplicación |
| R-005 | GDPR export | Watchlist incluida en `GET /user/export` |
| R-001 | API pública | Endpoint público (sin auth), solo lectura, datos de mercado no sensibles |
