# Spec: Buscador global de activos en el Topbar

> Feature: `topbar-global-search` · `features.json` id F-016
> Plantilla: `.harness/templates/proyecto/spec-bdd.md.template`
> Estado: borrador → GATE 1
> Origen: Incidencias.md #5 + referencia visual del humano (2026-07-04)

## Contexto

El input "Buscar activos..." del Topbar es decorativo: no reacciona a nada. Se convierte en un buscador global accesible desde cualquier página, inspirado en la referencia aportada por el humano (overlay con hint Ctrl+K, resultados con precio y variación, búsquedas recientes con sparkline y acción "Borrar"), adaptado a los tokens del design system del proyecto (temas warm/dark/indigo). Solo frontend: reutiliza `GET /assets/search` (que ya devuelve precio y variación), `GET /assets/batch` y `GET /assets/{ticker}/history`.

## Requerimientos

- **R-001:** El overlay se abre con click/foco en el input del Topbar o con Ctrl+K (Cmd+K en Mac) desde cualquier página; se cierra con Esc o click fuera; el input muestra el hint del atajo.
- **R-002:** Teclear ≥2 caracteres lanza búsqueda live con debounce (~300 ms) contra `/assets/search`, con estados de carga, vacío ("No se encontraron resultados…") y error, sin romper el overlay.
- **R-003:** Cada resultado muestra ticker, nombre, tipo, precio formateado y variación % coloreada (`metric-up`/`metric-down`); click (o Enter sobre él) navega a `/asset/{ticker}` y cierra el overlay.
- **R-004:** El overlay es navegable por teclado: ↑/↓ mueven la selección, Enter abre el activo seleccionado; roles ARIA de combobox/listbox/option con `aria-selected`.
- **R-005:** Al abrir sin texto se muestra "Búsquedas recientes" (localStorage, máx 5, sin duplicados, más reciente primero); seleccionar un resultado la registra; "Borrar" vacía la lista; los precios/variaciones de recientes se refrescan al abrir vía `batchAssets` en una sola llamada.
- **R-006:** Cada búsqueda reciente muestra un mini-sparkline (SVG inline, ~1 mes de cierres vía `assetHistory`, coloreado según la variación); si history falla o tarda, la fila se muestra sin sparkline (degradación silenciosa, sin error visible).

## Escenario: R-001 — Apertura y cierre del overlay

**Dado** cualquier página con el Topbar visible
**Cuando** el usuario hace click en el input de búsqueda o pulsa Ctrl+K (Cmd+K en Mac)
**Entonces** se abre el overlay de búsqueda con el input enfocado y el hint del atajo visible; pulsar Esc o hacer click fuera lo cierra y devuelve el Topbar a su estado normal; Ctrl+K con el overlay abierto no lo duplica.

## Escenario: R-002 — Búsqueda live con debounce

**Dado** el overlay abierto
**Cuando** el usuario teclea "bitc"
**Entonces** tras el debounce se llama una única vez a `/assets/search?q=bitc` (no una llamada por tecla), mostrando indicador de carga mientras tanto; con <2 caracteres no se llama; si la búsqueda devuelve vacío se muestra el estado "sin resultados"; si falla, un mensaje de error dentro del overlay sin romper la página.

## Escenario: R-003 — Resultados con precio y navegación

**Dado** resultados de búsqueda (p. ej. BTC-USD con `price` y `change_pct`)
**Cuando** se renderizan
**Entonces** cada fila muestra ticker, nombre, tipo, precio localizado con divisa y variación % con signo y color (`metric-up` si ≥0, `metric-down` si <0, "—" si null); hacer click navega a `/asset/BTC-USD` y el overlay se cierra.

## Escenario: R-004 — Navegación por teclado

**Dado** el overlay abierto con 3 resultados
**Cuando** el usuario pulsa ↓ dos veces y Enter
**Entonces** la selección se mueve visualmente (aria-selected) del primero al segundo resultado y Enter navega al activo seleccionado; ↑ en el primero no rompe; la lista tiene rol listbox y las filas option.

## Escenario: R-005 — Búsquedas recientes

**Dado** un usuario que previamente abrió BTC-USD y AAPL desde el buscador
**Cuando** abre el overlay sin teclear
**Entonces** ve "Búsquedas recientes" con esos activos (más reciente primero, máx 5, sin duplicados — repetir un activo lo sube arriba), con precio y variación refrescados vía una única llamada a `batchAssets`; el botón "Borrar" vacía la lista y el estado se persiste en localStorage entre sesiones; sin recientes, se muestra un estado vacío discreto (p. ej. "Busca activos, mercados y más").

## Escenario: R-006 — Sparkline con degradación silenciosa

**Dado** búsquedas recientes visibles
**Cuando** `assetHistory(ticker, "1mo")` responde para un activo
**Entonces** su fila muestra un sparkline SVG (polyline de cierres, color según variación positiva/negativa); **y cuando** history falla o no ha respondido aún **entonces** la fila se muestra completa sin sparkline, sin mensaje de error ni layout roto.

## Notas de diseño

- **Componente nuevo:** `components/topbar/GlobalSearch.tsx` (client), sustituye el input decorativo de `Topbar.tsx`. Overlay como panel anclado bajo el input (posición absoluta, z-40), estilo `card`/`surface-container-lowest` + `border-divider` — se adapta a los 3 temas; NO se copian los colores literales de la captura.
- **Estado:** `useState` + `useRef` locales; sin estado global. Debounce con `setTimeout`/`clearTimeout` en `useEffect` (patrón simple, testeable con fake timers).
- **Atajo global:** `useEffect` con `keydown` en `document` (Ctrl+K / metaKey+K → preventDefault, abre y enfoca; Esc → cierra). Listener limpiado en unmount.
- **Recientes:** clave localStorage `topbar-recent-searches`, array de `{ticker, name, type}` (≤5). Los precios NUNCA se persisten (siempre refrescados) — evita mostrar datos rancios.
- **Sparkline:** componente puro `Sparkline` (SVG viewBox fijo, polyline normalizada de cierres); datos vía `assetHistory` lanzadas en paralelo y toleradas con `.catch(() => null)`.
- **Reutilización:** umbral 2 chars y formato precio/variación calcados de `SearchBar.tsx` (que se mantiene en su página); tokens `label-caps`, `metric-up/down`, `data-value-sm`.

## Casos límite considerados

- Ctrl+K mientras se escribe en otro input/textarea de la página → el atajo abre el buscador igualmente (comportamiento estándar tipo command-palette); Esc solo cierra si el overlay está abierto.
- Respuestas de búsqueda fuera de orden (query cambia mientras vuela una petición) → solo se pinta la respuesta de la query vigente.
- Activo en recientes que ya no existe/batch no lo devuelve → fila con "—" en precio, sin romper.
- localStorage corrupto o inaccesible (modo privado) → se trata como lista vacía, sin excepción.
- `price`/`change_pct` null en resultados → "—" (patrón SearchBar).
- Sidebar de 16rem: el overlay no debe solaparse con ella en anchos pequeños (max-width y right-anchor del panel).

## Fuera de alcance

- Búsqueda de noticias/portfolios/páginas (solo activos — "mercados y más" del placeholder de referencia queda como texto).
- Historial de búsqueda por usuario en BD (localStorage es suficiente; sin PII).
- Botones Comprar/Vender de la referencia (no existen en el producto).
- i18n de literales nuevos (F-018).

## Implicaciones de seguridad (Tanda B)

| R-nnn | Superficie | Comportamiento / restricción esperada |
|---|---|---|
| R-002/R-003 | input → URL | El query va SIEMPRE con `encodeURIComponent` (patrón `api.searchAssets` vigente); el ticker navegado viene de la respuesta de la API, no de input libre. |
| R-005 | localStorage | Solo `{ticker, name, type}` — sin PII, sin precios persistidos. Lectura con try/catch (JSON corrupto = lista vacía). |
| R-001 | listener global | `keydown` en document limpiado en unmount; sin captura de texto tecleado fuera del overlay. |
| Global | endpoints | Solo GET públicos de solo lectura ya existentes; sin auth nueva ni datos de usuario. |
