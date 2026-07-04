# Review — F-016 topbar-global-search (Fase B)

> Agente: reviewer (doble puerta) · Fecha: 2026-07-04
> Veredicto: **PASS** — 0 Bloqueantes · 0 Importantes · 3 Sugerencias

## Alcance revisado

`components/topbar/GlobalSearch.tsx` (nuevo), `components/topbar/Sparkline.tsx` (nuevo),
`components/Topbar.tsx` (sustitución del input decorativo), `tests/frontend/components/global-search.test.tsx`
(16 tests) y mantenimiento de `topbar.test.tsx` (mock de `@/lib/api`, sin tocar aserciones R-005).

## Verificaciones

- **Trazabilidad Spec↔tests:** los 6 R-nnn cubiertos con 16 tests con ID; todos verdes a la primera pasada.
- **Regresión:** suite FE completa 90 pass + 2 skip (los 5 tests R-005 del Topbar F-012 intactos); `tsc --noEmit` limpio.
- **Debounce correcto:** una única llamada por ráfaga de tecleo (probado con fake timers), timer limpiado en el cleanup del efecto.
- **Respuestas fuera de orden:** guarda con `seqRef` — solo se pinta la respuesta de la query vigente (evita parpadeo de resultados obsoletos).
- **Listeners globales:** `keydown` (Ctrl/Cmd+K, Esc) y `mousedown` (click fuera) añadidos en `useEffect` y limpiados en unmount; el de click-fuera solo vive mientras el panel está abierto.
- **localStorage defensivo:** `loadRecents` con try/catch + validación de forma (array, ticker string) + truncado a 5; `saveRecent`/`clearRecents` toleran modo privado.
- **Reutilización de patrones:** formato precio/variación y umbral 2 chars calcados de `SearchBar.tsx`; tokens del design system (`card`, `label-caps`, `metric-up/down`, `data-value-sm`) — se adapta a los 3 temas.
- **Sin dependencias nuevas:** sparkline como SVG puro.

## Sugerencias (no bloquean)

1. **Sparklines sin caché entre aperturas:** cada apertura del panel relanza hasta 5 `assetHistory`. Con el free tier de datos aguanta, pero un caché en memoria por sesión (Map módulo-nivel) ahorraría llamadas. Candidato a mejora si se nota latencia.
2. **`aria-activedescendant` no está seteado en el input** (la selección se expone solo vía `aria-selected` en las options). Los lectores de pantalla modernos lo manejan, pero añadirlo redondearía el patrón combobox WAI-ARIA. Trivial cuando se toque el componente.
3. **Ctrl+K abre el buscador aunque el foco esté en otro input** (decisión de Spec, comportamiento estándar de command-palette) — documentado; si algún día molesta en formularios largos, exceptuar `textarea`.
