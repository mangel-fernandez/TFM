# Plan de tests — F-022 portfolio-workspace

> Agente: qa-engineer · Skill: `plan_test_mapping.md`
> Spec: `proyecto/docs/specs/portfolio-workspace.md` (11 R-nnn)
> Estado: borrador → GATE 1.5

## Mapping R-nnn → ficheros de test

| R-nnn | Descripción | Fichero de test | Tipo | Assertions clave |
|-------|-------------|-----------------|------|-----------------|
| R-001 | CRUD api.ts | `tests/frontend/lib/api-portfolio-crud.test.ts` | Unit (FE) | 8 funciones invocables, URLs correctas, métodos HTTP correctos, tipos de respuesta |
| R-002 | Lista y selección carteras | `tests/frontend/app/portfolio-workspace.test.tsx` | Component (FE) | Renderiza selector, preselecciona default, cambia cartera, estado vacío |
| R-003 | Crear cartera | `tests/frontend/app/portfolio-workspace.test.tsx` | Component (FE) | Modal crear, campos obligatorios, llamada API, error 422 |
| R-004 | Añadir activo + crypto | `tests/frontend/app/portfolio-workspace.test.tsx` | Component (FE) | Modal búsqueda, resultados, formulario cantidad, crypto auto-type |
| R-005 | Editar/eliminar activo | `tests/frontend/app/portfolio-workspace.test.tsx` | Component (FE) | Edit inline, delete + confirm, llamadas API |
| R-006 | Editar/eliminar cartera | `tests/frontend/app/portfolio-workspace.test.tsx` | Component (FE) | Edit sidebar, delete + diálogo, re-selección |
| R-007 | Simulación anónima | `tests/frontend/app/portfolio-workspace.test.tsx` | Component (FE) | Formulario sin auth, analyzePortfolio, CTA registro, sessionStorage |
| R-008 | Dashboard cards | `tests/frontend/app/dashboard-portfolio-cards.test.tsx` | Component (FE) | Cards visibles (auth), ocultas (anon), enlaces correctos |
| R-009 | Pestaña Riesgo | `tests/frontend/app/portfolio-workspace.test.tsx` | Component (FE) | Tab riesgo, llamada riskAnalyze, HHI/sectores/correlaciones |
| R-010 | Stress Test | `tests/frontend/app/portfolio-workspace.test.tsx` | Component (FE) | Tab stress, formulario escenarios, resultados, disclaimer |
| R-011 | Rebalanceo | `tests/frontend/app/portfolio-workspace.test.tsx` | Component (FE) | Tab rebalance, formulario pesos, resultados, disclaimer |

## Estructura de ficheros de test

```
proyecto/tests/frontend/
├── lib/
│   └── api-portfolio-crud.test.ts        ← R-001 (nuevo)
└── app/
    ├── portfolio-workspace.test.tsx       ← R-002..R-007, R-009..R-011 (nuevo)
    └── dashboard-portfolio-cards.test.tsx ← R-008 (nuevo)
```

**Total: 3 ficheros nuevos, ~35-40 assertions.**

## Detalle por R-nnn

### R-001 — `api-portfolio-crud.test.ts`

```
describe("Portfolio CRUD API functions — R-001")
  it("R-001.1 createPortfolio llama POST /portfolios con body correcto")
  it("R-001.2 updatePortfolio llama PUT /portfolios/{id}")
  it("R-001.3 deletePortfolio llama DELETE /portfolios/{id}")
  it("R-001.4 addAsset llama POST /portfolios/{id}/assets")
  it("R-001.5 updateAsset llama PUT /portfolios/{id}/assets/{assetId}")
  it("R-001.6 deleteAsset llama DELETE /portfolios/{id}/assets/{assetId}")
  it("R-001.7 stressTest llama POST /portfolios/{id}/stress-test")
  it("R-001.8 rebalance llama POST /portfolios/{id}/rebalance")
```

Mocks: `@/lib/supabase` (session con token), `globalThis.fetch` (respuestas 200/201/204).

### R-002 — Selector de carteras

```
describe("Portfolio selector — R-002")
  it("R-002.1 renderiza selector con nombres de carteras")
  it("R-002.2 preselecciona la cartera is_default")
  it("R-002.3 al cambiar selección, carga activos de la cartera elegida")
  it("R-002.4 sin carteras → estado vacío con CTA")
```

Mocks: `api.listPortfolios`, `api.getPortfolioAssets`, `useAuth`.

### R-003 — Crear cartera

```
describe("Crear cartera — R-003")
  it("R-003.1 botón Nueva cartera abre formulario")
  it("R-003.2 submit llama createPortfolio y actualiza selector")
  it("R-003.3 error 422 (límite) muestra mensaje")
```

### R-004 — Añadir activo

```
describe("Añadir activo — R-004")
  it("R-004.1 botón Añadir activo abre modal de búsqueda")
  it("R-004.2 búsqueda llama searchAssets y muestra resultados")
  it("R-004.3 seleccionar resultado pide cantidad y llama addAsset")
  it("R-004.4 activo crypto detecta asset_type automáticamente")
```

### R-005 — Editar/eliminar activo

```
describe("Editar/eliminar activo — R-005")
  it("R-005.1 editar cantidad llama updateAsset")
  it("R-005.2 eliminar con confirmación llama deleteAsset")
```

### R-006 — Editar/eliminar cartera

```
describe("Editar/eliminar cartera — R-006")
  it("R-006.1 editar nombre llama updatePortfolio")
  it("R-006.2 eliminar cartera con diálogo llama deletePortfolio")
  it("R-006.3 tras eliminar, selecciona siguiente cartera")
```

### R-007 — Simulación anónima

```
describe("Simulación anónima — R-007")
  it("R-007.1 usuario no autenticado ve modo simulación")
  it("R-007.2 añadir holdings y analizar llama analyzePortfolio")
  it("R-007.3 muestra CTA registro")
  it("R-007.4 resultado se guarda en sessionStorage")
```

### R-008 — Dashboard cards

```
describe("Dashboard portfolio cards — R-008")
  it("R-008.1 usuario autenticado con carteras ve cards")
  it("R-008.2 card muestra nombre y nº activos")
  it("R-008.3 card es enlace a /portfolio")
  it("R-008.4 usuario anónimo no ve sección de carteras")
```

### R-009 — Pestaña Riesgo

```
describe("Pestaña Riesgo — R-009")
  it("R-009.1 tab Riesgo visible con 2+ activos")
  it("R-009.2 al seleccionar tab, llama riskAnalyze con holdings")
  it("R-009.3 muestra HHI, exposición sectorial y correlaciones")
```

### R-010 — Stress Test

```
describe("Stress Test — R-010")
  it("R-010.1 tab Stress Test permite añadir escenarios")
  it("R-010.2 submit llama stressTest y muestra resultados")
  it("R-010.3 disclaimer MiFID visible")
```

### R-011 — Rebalanceo

```
describe("Rebalanceo — R-011")
  it("R-011.1 tab Rebalanceo muestra formulario pesos objetivo")
  it("R-011.2 submit llama rebalance y muestra tabla de deltas")
  it("R-011.3 disclaimer MiFID visible")
```

## Mocks compartidos (portfolio-workspace.test.tsx)

```typescript
// Mock @/lib/api
const apiMocks = {
  listPortfolios: vi.fn(),
  getPortfolioAssets: vi.fn(),
  createPortfolio: vi.fn(),
  updatePortfolio: vi.fn(),
  deletePortfolio: vi.fn(),
  addAsset: vi.fn(),
  updateAsset: vi.fn(),
  deleteAsset: vi.fn(),
  searchAssets: vi.fn(),
  analyzePortfolio: vi.fn(),
  riskAnalyze: vi.fn(),
  stressTest: vi.fn(),
  rebalance: vi.fn(),
}

// Mock @/lib/auth
const mockUseAuth = vi.fn()
// Alternar entre { user: null } (anon) y { user: { id: "u1" } } (auth)
```

## Datos de prueba

```typescript
const MOCK_PORTFOLIOS = [
  { id: "p1", name: "Mi cartera", is_default: true, asset_count: 3, currency: "EUR", benchmark: "SPY", ... },
  { id: "p2", name: "Crypto", is_default: false, asset_count: 2, currency: "USD", benchmark: null, ... },
]

const MOCK_ASSETS = [
  { id: "a1", symbol: "AAPL", asset_type: "stock", name: "Apple", quantity: 10, avg_buy_price: 150, ... },
  { id: "a2", symbol: "BTC-USD", asset_type: "crypto", name: "Bitcoin", quantity: 0.5, avg_buy_price: 40000, ... },
  { id: "a3", symbol: "SPY", asset_type: "etf", name: "S&P 500 ETF", quantity: 5, avg_buy_price: 450, ... },
]
```

## Notas

- No se crean tests backend nuevos — el CRUD backend ya tiene cobertura en `test_portfolios_crud.py`.
- Los tests frontend mockean `@/lib/api` y `@/lib/auth` — no llaman al backend real.
- El orden de implementación TDD será: R-001 → R-007 → R-002 → R-003 → R-004 → R-005 → R-006 → R-008 → R-009 → R-010 → R-011 (primero API client y simulación base, luego CRUD, luego dashboard y tabs avanzadas).
