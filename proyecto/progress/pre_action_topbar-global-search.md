# Plan pre-acción — F-016 topbar-global-search

> Agente: orchestrator · Skill: `pre_action_protocol.md`
> Confirmación humana de arranque: recibida 2026-07-04 (captura de referencia + «El buscador de activos de la parte superior no funciona. Podría ser algo parecido a la siguiente imagen y siguiendo los patrones de diseño según corresponda»).

## Clasificación

- **task_classification:** LARGE (frontend)
- **Justificación:** Componente global nuevo multi-página (overlay de búsqueda en el Topbar), comportamiento con estado (debounce, teclado, localStorage), accesibilidad (listbox/option, atajo global). Sin cambios de backend ni BD (`security_applies: false` — solo endpoints públicos de solo lectura ya existentes).

## Diagnóstico

- Fase actual: sin feature activa (F-015 y F-019 cerradas 2026-07-04).
- Feature: F-016 (pending en `features.json` desde Incidencias.md #5) → arranca Fase A.
- Gates: 1 (Spec), 1.5 (aplica: 6 R-nnn), 2. **Sin GATE 0** (cero dependencias nuevas: el sparkline es SVG inline).
- **Base existente verificada:**
  - `Topbar.tsx` — el input actual es decorativo (sin estado ni handlers): se sustituye por el componente nuevo.
  - `GET /assets/search` (F-002) ya devuelve `price`, `currency` y `change_pct` por resultado (`AssetResult`) → el dropdown de resultados no necesita llamadas extra.
  - `api.batchAssets(tickers)` → refresco de precios de las búsquedas recientes en UNA llamada.
  - `api.assetHistory(ticker, period)` → datos para el mini-sparkline de recientes.
  - `SearchBar.tsx` — patrones a reutilizar: umbral 2 chars, `metric-up`/`metric-down`, `label-caps`, `card`, navegación a `/asset/{ticker}`.
  - Referencia visual del humano: overlay oscuro con input + hint Ctrl+K, sección "BÚSQUEDAS RECIENTES" con acción "Borrar", filas con icono, nombre/ticker, sparkline, variación % y precio. Se adapta a los tokens del design system (temas warm/dark/indigo), no se copia literal.

## Plan propuesto

1. **Fase A:** esta pre-acción + Spec BDD `docs/specs/topbar-global-search.md`.
2. 🛑 **GATE 1** — aprobación de la Spec por el humano.
3. GATE 1.5: plan de tests `progress/plan_topbar-global-search.md`.
4. **Fase B:** TDD por R-nnn en lotes cohesivos; refactor.
5. Doble puerta: reviewer + security-auditor (ligera: sin auth ni datos de usuario, pero localStorage y listener global de teclado se revisan).
6. 🛑 **GATE 2** — aprobación final + deploy (solo Vercel; sin migración ni cambios de backend).

### R-nnn previstos

- R-001 apertura/cierre del overlay (click, Ctrl+K, Esc, click fuera; hint visible)
- R-002 búsqueda live con debounce ≥2 chars contra `/assets/search`; estados carga/vacío/error
- R-003 resultados con ticker, nombre, tipo, precio y variación coloreada; click navega a `/asset/{ticker}` y cierra
- R-004 navegación por teclado (↑/↓/Enter) con roles accesibles (combobox/listbox/option)
- R-005 búsquedas recientes (localStorage, máx 5, dedup, "Borrar") con precios refrescados vía `batchAssets`
- R-006 sparkline SVG en recientes vía `assetHistory` con degradación silenciosa

## Pregunta al humano

Plan confirmado por instrucción de arranque con referencia visual. Siguiente STOP: GATE 1 (Spec).
