# Spec BDD — F-017 Panel de notificaciones + selector de idioma en Topbar

**Feature:** F-017 notifications-panel
**Tipo:** MEDIUM (solo frontend)
**Origen:** Incidencias.md #6 (2026-07-04) + propuesta humano 2026-07-05
**Dependencias:** F-011 (alertas), F-012 (auth), F-021 (watchlist)

## Resumen

Activar la campana de notificaciones del Topbar con panel desplegable que agrega 3 fuentes de datos existentes: alertas de precio disparadas, noticias relevantes para los favoritos del usuario, y movimientos destacados (variación > ±2%) de los activos en watchlist. Badge rojo con contador de no leídas. Estado de lectura en `localStorage`. Selector de idioma (bandera ES/EN) junto a la campana.

## Decisiones de diseño

- **Sin tabla nueva:** estado "leído" en `localStorage` (key `notifications_read_ids`). No persiste entre dispositivos — aceptable para MVP.
- **Sin endpoints nuevos:** reutiliza `GET /alerts`, `GET /news/recent`, `GET /user/watchlist` + `assetDetail` (todos ya auditados).
- **Sin worker/cron:** las notificaciones se generan lazy al abrir el panel (fetch on-demand).
- **Límite visual:** máximo 10 notificaciones visibles (3 alertas + 4 noticias + 3 movimientos).

## Requisitos (R-nnn)

- **R-001:** Selector de idioma en el Topbar y en la Landing Page (bandera SVG + dropdown ES/EN). El cambio de idioma persiste siempre vía cookie (`NEXT_LOCALE`); si el usuario está autenticado, además se guarda en BBDD vía `PATCH /user/preferences`.
- **R-002:** Botón campana con badge rojo que muestra el conteo de notificaciones no leídas.
- **R-003:** Panel desplegable al hacer clic en la campana con 3 secciones: "Alertas", "Noticias", "Movimientos".
- **R-004:** Sección Alertas muestra alertas con `triggered_at` no null (máx 3). Cada item: símbolo, tipo, threshold, fecha.
- **R-005:** Sección Noticias muestra noticias recientes relacionadas con los tickers de la watchlist del usuario (máx 4). Cada item: título, publisher, fecha.
- **R-006:** Sección Movimientos muestra activos de la watchlist con variación > ±2% (máx 3). Cada item: ticker, nombre, precio, variación.
- **R-007:** Estado vacío "Ya estás al día" cuando no hay notificaciones.
- **R-008:** Marcar como leídas: al abrir el panel, las notificaciones se marcan leídas en `localStorage` y el badge se actualiza.

## Escenario: R-001 — Selector de idioma en Topbar

**Dado** un usuario autenticado
**Cuando** se renderiza el Topbar
**Entonces** aparece un botón con la bandera del idioma actual (ES o EN) junto a la campana
**Y** al hacer clic se despliega un dropdown con las dos opciones
**Y** al seleccionar un idioma se llama a `PATCH /user/preferences` con `{ language: "es"|"en" }`
**Y** la bandera se actualiza inmediatamente

## Escenario: R-002 — Badge de notificaciones

**Dado** un usuario autenticado con notificaciones no leídas
**Cuando** se renderiza el Topbar
**Entonces** la campana muestra un badge rojo con el número de notificaciones pendientes
**Y** si no hay notificaciones (o todas leídas), el badge no se muestra

## Escenario: R-003 — Panel desplegable

**Dado** un usuario autenticado
**Cuando** hace clic en la campana
**Entonces** se abre un panel desplegable con las secciones "Alertas", "Noticias" y "Movimientos"
**Y** al hacer clic fuera del panel, este se cierra

## Escenario: R-004 — Sección Alertas

**Dado** un usuario con alertas donde `triggered_at IS NOT NULL`
**Cuando** abre el panel de notificaciones
**Entonces** la sección "Alertas" muestra hasta 3 alertas disparadas, cada una con símbolo, tipo de alerta, threshold y fecha de disparo

**Dado** un usuario sin alertas disparadas
**Cuando** abre el panel
**Entonces** la sección "Alertas" no se muestra

## Escenario: R-005 — Sección Noticias de favoritos

**Dado** un usuario con tickers en su watchlist
**Cuando** abre el panel de notificaciones
**Entonces** la sección "Noticias" muestra hasta 4 noticias recientes que contengan alguno de los tickers de su watchlist
**Y** cada noticia muestra título (truncado), publisher y enlace externo

**Dado** un usuario sin watchlist o sin noticias relacionadas
**Cuando** abre el panel
**Entonces** la sección "Noticias" no se muestra

## Escenario: R-006 — Sección Movimientos destacados

**Dado** un usuario con activos en su watchlist cuya variación diaria supera ±2%
**Cuando** abre el panel de notificaciones
**Entonces** la sección "Movimientos" muestra hasta 3 activos con variación > ±2%
**Y** cada item muestra ticker, precio actual y variación con color metric-up/metric-down

**Dado** que ningún activo de la watchlist supera ±2%
**Cuando** abre el panel
**Entonces** la sección "Movimientos" no se muestra

## Escenario: R-007 — Estado vacío

**Dado** un usuario autenticado sin alertas disparadas, sin noticias de favoritos y sin movimientos > ±2%
**Cuando** abre el panel
**Entonces** se muestra "Ya estás al día" con un icono decorativo

## Escenario: R-008 — Marcar leídas

**Dado** un usuario que abre el panel con notificaciones no leídas
**Cuando** el panel se abre
**Entonces** las notificaciones actuales se registran como leídas en `localStorage`
**Y** el badge de la campana se actualiza a 0 (desaparece)
**Y** si se recarga la página, las notificaciones ya leídas no incrementan el badge

## Escenario: R-001 (no auth) — Usuario no autenticado

**Dado** un usuario no autenticado (incluida la Landing Page)
**Cuando** se renderiza el Topbar o la navegación de la Landing Page
**Entonces** el selector de idioma sí se muestra y funciona (cambia la cookie `NEXT_LOCALE` y refresca la UI)
**Y** al seleccionar un idioma NO se llama a `PATCH /user/preferences` (no hay sesión ni perfil donde persistirlo)
**Y** la campana no muestra badge (no hay datos de alertas/watchlist)
**Y** al abrir el panel muestra solo noticias recientes generales (sin sección alertas ni movimientos)
