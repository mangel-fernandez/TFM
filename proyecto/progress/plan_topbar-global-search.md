# Plan de tests — F-016 topbar-global-search (GATE 1.5)

> Agente: qa-engineer (plan) · Fecha: 2026-07-04 · GATE 1 aprobado 2026-07-04 («aprobado»)
> Convención: `R-00X.Y` en cada `it()` · Lotes cohesivos: L1 (R-001+R-002), L2 (R-003+R-004), L3 (R-005+R-006)
> Solo frontend: `tests/frontend/components/global-search.test.tsx` (15 tests)

| ID | Descripción | Rojo esperado |
|---|---|---|
| R-001.1 | Click/foco en el input abre el panel | componente no existe |
| R-001.2 | Ctrl+K (y Cmd+K) abre el panel y enfoca el input; el hint del atajo es visible | — |
| R-001.3 | Esc cierra el panel | — |
| R-001.4 | Click fuera cierra el panel | — |
| R-002.1 | Teclear "bitc" produce UNA llamada a searchAssets tras el debounce (no 4) | — |
| R-002.2 | Con <2 caracteres no se llama a searchAssets | — |
| R-002.3 | Error de la API → mensaje de error dentro del panel, sin crash | — |
| R-002.4 | Búsqueda sin resultados → estado "No se encontraron resultados" | — |
| R-003.1 | Fila de resultado muestra ticker, nombre, tipo, precio localizado y variación con color/signo ("—" si null) | — |
| R-003.2 | Click en un resultado navega a /asset/{ticker} y cierra el panel | — |
| R-004.1 | ↓↓ + Enter navega al segundo resultado; roles listbox/option con aria-selected | — |
| R-005.1 | Al abrir sin query se muestran las recientes de localStorage con precios refrescados vía UNA llamada a batchAssets | — |
| R-005.2 | Seleccionar un activo lo registra en recientes (dedup, más reciente primero, máx 5) | — |
| R-005.3 | "Borrar" vacía la lista y el localStorage | — |
| R-006.1 | Con history disponible la fila reciente muestra el sparkline (SVG) | — |
| R-006.2 | Si assetHistory falla, la fila se muestra sin sparkline y sin error visible | — |

## Notas

- Mocks: `@/lib/api` (searchAssets/batchAssets/assetHistory), `next/navigation` (router.push). localStorage real de jsdom, limpiado por test.
- R-002.1 con fake timers (`vi.advanceTimersByTimeAsync`); el resto con timers reales + `waitFor`.
- Mantenimiento colateral: `topbar.test.tsx` (F-012 R-005) gana un mock de `@/lib/api` porque Topbar ahora monta GlobalSearch (que importa `@/lib/api` → `@/lib/supabase`, cuyo import real lanza sin env). No cambia ninguna aserción de R-005.
