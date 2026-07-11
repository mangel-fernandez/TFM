# Spec: Workspace de carteras — CRUD, simulación, Stitch design, crypto, dashboard cards

> Feature: `portfolio-workspace` · `features.json` id F-022
> Plantilla: `.harness/templates/proyecto/spec-bdd.md.template`
> Estado: borrador → GATE 1

## Contexto

La página `/portfolio` actual es un simulador monolítico (262 líneas) que permite introducir tickers y pesos manualmente para obtener métricas de riesgo-retorno. No consume los endpoints CRUD de cartera del backend (creados en F-011) ni permite a usuarios registrados persistir sus carteras. La página `/risk` duplica ~70% del formulario de entrada. El dashboard no muestra resumen de carteras guardadas.

Esta feature transforma `/portfolio` en un workspace completo con diseño Stitch (grid 8+4): tabla de activos a la izquierda, panel de configuración a la derecha. Usuarios anónimos simulan; registrados crean, guardan, analizan y eliminan carteras con persistencia en BD. Se integra análisis de riesgo, stress-test y rebalanceo como pestañas, y se añaden cards de cartera al dashboard.

## Requerimientos

- **R-001:** Añadir las funciones CRUD de cartera al cliente API frontend (`api.ts`)
- **R-002:** Un usuario registrado ve la lista de sus carteras y puede seleccionar una
- **R-003:** Un usuario registrado puede crear una nueva cartera con nombre, moneda y benchmark
- **R-004:** Un usuario registrado puede añadir activos a su cartera (búsqueda con soporte crypto)
- **R-005:** Un usuario registrado puede editar cantidad o eliminar un activo de su cartera
- **R-006:** Un usuario registrado puede editar metadatos o eliminar una cartera
- **R-007:** Un usuario anónimo puede simular una cartera y ver métricas (modo simulación mejorado)
- **R-008:** El dashboard muestra cards de carteras guardadas con valor total, variación y nivel de riesgo
- **R-009:** La pestaña Riesgo dentro de `/portfolio` muestra concentración, correlación y exposición sectorial
- **R-010:** La pestaña Stress Test permite ejecutar escenarios de shock sobre la cartera activa
- **R-011:** La pestaña Rebalanceo muestra deltas para alcanzar pesos objetivo

---

## Escenario: R-001 — Funciones CRUD en api.ts

**Dado** que `api.ts` expone el objeto `api` con funciones que llaman al backend
**Cuando** se importan las funciones de cartera del módulo
**Entonces** existen y son invocables:
  - `createPortfolio(data)` → POST `/portfolios` → `PortfolioOut`
  - `updatePortfolio(id, data)` → PUT `/portfolios/{id}` → `PortfolioOut`
  - `deletePortfolio(id)` → DELETE `/portfolios/{id}` → void
  - `addAsset(portfolioId, data)` → POST `/portfolios/{id}/assets` → `PortfolioAssetOut`
  - `updateAsset(portfolioId, assetId, data)` → PUT `/portfolios/{id}/assets/{assetId}` → `PortfolioAssetOut`
  - `deleteAsset(portfolioId, assetId)` → DELETE `/portfolios/{id}/assets/{assetId}` → void
  - `stressTest(portfolioId, scenarios)` → POST `/portfolios/{id}/stress-test` → `StressResult[]`
  - `rebalance(portfolioId, targets)` → POST `/portfolios/{id}/rebalance` → `RebalanceResponse`

---

## Escenario: R-002 — Lista y selección de carteras

**Dado** un usuario autenticado con 2+ carteras guardadas
**Cuando** accede a `/portfolio`
**Entonces**:
  - Se muestra un selector (dropdown o tabs) con todas sus carteras
  - La cartera por defecto (`is_default: true`) aparece preseleccionada
  - Al seleccionar otra cartera, el contenido del workspace se actualiza con los activos de esa cartera
  - Se muestra un botón "Nueva cartera" visible

**Dado** un usuario autenticado sin carteras
**Cuando** accede a `/portfolio`
**Entonces** se muestra un estado vacío con CTA "Crear tu primera cartera" y opción de simular

---

## Escenario: R-003 — Crear nueva cartera

**Dado** un usuario autenticado en `/portfolio`
**Cuando** pulsa "Nueva cartera" y rellena nombre (obligatorio), moneda (default EUR) y benchmark (default SPY)
**Entonces**:
  - Se llama a `api.createPortfolio(data)`
  - La nueva cartera aparece en el selector
  - Se selecciona automáticamente
  - Si el backend devuelve error 422 (límite 5 carteras), se muestra mensaje de error

---

## Escenario: R-004 — Añadir activo a cartera

**Dado** un usuario autenticado con una cartera seleccionada
**Cuando** pulsa "Añadir activo" y busca un ticker (ej: "AAPL" o "BTC-USD")
**Entonces**:
  - Se muestra un modal/panel con campo de búsqueda que llama a `api.searchAssets(q)`
  - Los resultados incluyen acciones, ETFs y criptomonedas
  - Al seleccionar un resultado, se pide cantidad y precio medio de compra (opcional)
  - Se llama a `api.addAsset(portfolioId, { symbol, asset_type, quantity, avg_buy_price })`
  - El activo aparece en la tabla de holdings
  - Si el backend devuelve error 422 (límite 50 activos), se muestra mensaje de error

**Dado** un activo crypto (ej: "BTC-USD")
**Cuando** se añade a la cartera
**Entonces** `asset_type` se envía como `"crypto"` y se acepta sin error

---

## Escenario: R-005 — Editar y eliminar activo

**Dado** un activo existente en la cartera activa
**Cuando** el usuario edita la cantidad o precio medio
**Entonces** se llama a `api.updateAsset(portfolioId, assetId, { quantity, avg_buy_price })` y la tabla se actualiza

**Dado** un activo existente en la cartera activa
**Cuando** el usuario pulsa eliminar y confirma
**Entonces** se llama a `api.deleteAsset(portfolioId, assetId)` y el activo desaparece de la tabla

---

## Escenario: R-006 — Editar y eliminar cartera

**Dado** una cartera seleccionada
**Cuando** el usuario edita nombre, moneda o benchmark desde el panel lateral
**Entonces** se llama a `api.updatePortfolio(id, data)` y el selector refleja el nuevo nombre

**Dado** una cartera seleccionada que no es la única
**Cuando** el usuario pulsa "Eliminar cartera" y confirma en diálogo
**Entonces** se llama a `api.deletePortfolio(id)`, la cartera desaparece del selector, y se selecciona la siguiente disponible

---

## Escenario: R-007 — Simulación anónima

**Dado** un usuario NO autenticado en `/portfolio`
**Cuando** añade activos a la simulación y pulsa "Analizar cartera"
**Entonces**:
  - Se llama a `api.analyzePortfolio(holdings)` (endpoint público existente)
  - Se muestran las métricas de cartera (Sharpe, volatilidad, drawdown, etc.)
  - Se muestra el bloque premium con CTA "Desbloquear Premium Gratis" que enlaza a `/signup`
  - El resultado se almacena en `sessionStorage` (comportamiento actual preservado)

> **Enmienda 2026-07-11 (rediseño F-037/F-042):** la interacción de añadir
> activos pasa de formulario libre (ticker + peso + "Añadir") a
> **búsqueda-y-selección** (`SearchBar` con `api.searchAssets`; el activo
> entra con peso por defecto editable por fila) y el botón "Analizar cartera"
> exige que los pesos sumen 100% ± 0,1. El CTA de registro se sustituye por el
> bloque premium ("Desbloquear Premium Gratis" → `/signup`). El núcleo del
> escenario (análisis público, métricas, `sessionStorage`) no cambia.

**Dado** un usuario autenticado
**Cuando** accede al modo simulación (tab o toggle)
**Entonces** puede simular sin afectar sus carteras guardadas

---

## Escenario: R-008 — Dashboard portfolio cards

**Dado** un usuario autenticado con 1+ carteras con activos en `/` (dashboard)
**Cuando** la página carga
**Entonces**:
  - Se muestran cards compactas (máx 3) con: nombre de cartera, número de activos, benchmark
  - Cada card es un enlace a `/portfolio` con la cartera preseleccionada
  - Si no hay carteras o no hay activos, no se muestra la sección

**Dado** un usuario anónimo
**Cuando** accede al dashboard
**Entonces** no se muestra la sección de cards de carteras (solo el resumen de simulación si existe en sessionStorage)

---

## Escenario: R-009 — Pestaña Riesgo

**Dado** una cartera con 2+ activos (guardada o simulada)
**Cuando** el usuario selecciona la pestaña "Riesgo"
**Entonces**:
  - Se llama a `api.riskAnalyze(holdings)` con los holdings de la cartera activa
  - Se muestran: HHI, top holding %, número de sectores, exposición sectorial (barras), correlaciones (heatmap)
  - Se muestra el resumen en lenguaje natural

---

## Escenario: R-010 — Stress Test

**Dado** un usuario autenticado con una cartera guardada que tiene activos
**Cuando** selecciona la pestaña "Stress Test" y define escenarios (nombre + shock %)
**Entonces**:
  - Se llama a `api.stressTest(portfolioId, { scenarios })`
  - Se muestra una tabla con: escenario, shock %, impacto en cartera %, detalle por activo
  - Disclaimer MiFID visible

---

## Escenario: R-011 — Rebalanceo

**Dado** un usuario autenticado con una cartera guardada que tiene activos
**Cuando** selecciona la pestaña "Rebalanceo" y define pesos objetivo por activo
**Entonces**:
  - Se llama a `api.rebalance(portfolioId, { targets })`
  - Se muestra una tabla con: símbolo, peso actual, peso objetivo, delta unidades, delta valor
  - Disclaimer MiFID visible (no constituyen órdenes de compra/venta)

---

## Notas de diseño

### Diseño de architect — flujo multi-módulo

```
┌──────────────────────────────────────────────────────────────────┐
│  /portfolio                                                      │
│  ┌──────────────┐  ┌────────────────────────────────────────┐    │
│  │ Selector de   │  │  Tabs: Resumen │ Holdings │ Riesgo │   │    │
│  │ cartera       │  │        Stress  │ Rebalanceo           │    │
│  │ [+ Nueva]     │  ├────────────────────────────────────────┤    │
│  ├──────────────┤  │                                        │    │
│  │ Sidebar       │  │  Contenido principal (8 cols)          │    │
│  │ - Metadata    │  │  - Tabla de activos                   │    │
│  │ - Benchmark   │  │  - Métricas                           │    │
│  │ - Acciones    │  │  - Gráficos                           │    │
│  │   (4 cols)    │  │                                        │    │
│  └──────────────┘  └────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────┘
```

**Flujo de datos:**
1. Al montar `/portfolio`, si autenticado → `listPortfolios()` → seleccionar default
2. Al seleccionar cartera → `getPortfolioAssets(id)` → popular tabla
3. Al cambiar tab → cargar datos específicos (riesgo/stress/rebalance)
4. CRUD opera contra `api.ts` → backend → BD → re-fetch lista/activos

**Estado compartido:**
- `selectedPortfolioId` — ID de cartera activa
- `portfolios` — lista de carteras del usuario
- `assets` — activos de la cartera activa
- `isSimulation` — modo simulación vs cartera guardada

### Diseño frontend — descomposición de componentes

| Componente | Props | Estado local |
|---|---|---|
| `PortfolioWorkspace` (page) | — | `selectedPortfolioId`, `activeTab`, `isSimulation` |
| `PortfolioSelector` | `portfolios`, `selectedId`, `onSelect`, `onCreate` | dropdown open |
| `PortfolioSidebar` | `portfolio`, `onUpdate`, `onDelete` | edit form values |
| `AssetTable` | `assets`, `onEdit`, `onDelete` | — |
| `AddAssetModal` | `portfolioId`, `onAdded`, `open`, `onClose` | search query, results, form |
| `PortfolioMetrics` | `analysis` | — (presentacional) |
| `RiskTab` | `holdings` | loading, riskData |
| `StressTestTab` | `portfolioId` | scenarios, results |
| `RebalanceTab` | `portfolioId`, `assets` | targets, results |
| `SimulationPanel` | — | holdings, analysis |
| `PortfolioCard` (dashboard) | `portfolio` | — (presentacional) |

### Tipos nuevos en `api.ts`

```typescript
// Crear/actualizar cartera
interface PortfolioCreateInput { name: string; currency?: string; benchmark?: string }
interface PortfolioUpdateInput { name?: string; description?: string; currency?: string; benchmark?: string }

// Crear/actualizar activo
interface AssetCreateInput { symbol: string; asset_type?: string; name?: string; quantity: number; avg_buy_price?: number; currency?: string; notes?: string }
interface AssetUpdateInput { quantity?: number; avg_buy_price?: number; notes?: string }

// Stress test
interface StressScenarioInput { name: string; shock_pct: number }
interface StressTestInput { scenarios: StressScenarioInput[] }
interface StressResultOut { scenario: string; shock_pct: number; portfolio_impact_pct: number; per_asset: Record<string, unknown>[] }

// Rebalance
interface RebalanceTargetInput { symbol: string; target_weight: number }
interface RebalanceInput { targets: RebalanceTargetInput[] }
interface RebalanceResultOut { symbol: string; current_weight: number; target_weight: number; current_value: number; target_value: number; delta_units: number; delta_value: number }
interface RebalanceResponse { disclaimer: string; results: RebalanceResultOut[] }
```

## Casos límite considerados

- Usuario con 0 carteras → estado vacío con CTA crear
- Cartera con 0 activos → tabs de análisis deshabilitadas o mensaje "añade activos"
- Límite de 5 carteras alcanzado → error 422, mensaje usuario
- Límite de 50 activos por cartera → error 422, mensaje usuario
- Ticker crypto (BTC-USD) → `asset_type: "crypto"` automático
- Sesión expirada durante CRUD → error 401, redirect login
- Simulación con pesos que no suman 100% → normalización automática (ya implementada en backend)
- Usuario anónimo intenta CRUD → solo ve simulación + CTA registro

## Fuera de alcance

- Modificar endpoints backend de CRUD (ya completos en F-011)
- Nuevas migraciones de BD
- Importación de cartera por CSV/JSON (feature futura)
- Alertas de precio sobre activos de cartera (feature futura)
- Gráfico de evolución temporal de la cartera (feature futura)
- Eliminar la página `/risk` (se mantiene como acceso directo, redirige o simplifica)

## Implicaciones de seguridad (Tanda B)

| R-nnn | Superficie | Comportamiento / restricción esperada |
|---|---|---|
| R-001 | auth | Funciones CRUD usan `fetchUserApi` (JWT required) |
| R-002 | auth | `listPortfolios` solo devuelve carteras del usuario autenticado (RLS en BD) |
| R-003 | auth + input | Nombre sanitizado (max 100 chars, validación backend) |
| R-004 | auth + input | Symbol validado por regex (max 20 chars, backend `AssetCreate`) |
| R-005 | auth | Update/delete solo sobre activos propios (owner check en servicio) |
| R-006 | auth | Delete con confirmación UI; backend verifica ownership |
| R-007 | — | Endpoint público `analyzePortfolio` — sin PII |
| R-008 | auth | Cards solo para usuario autenticado; datos de `listPortfolios` (ya protegido) |
| R-010 | auth | Stress-test solo sobre carteras propias; rate-limited (10/min) |
| R-011 | auth | Rebalanceo solo sobre carteras propias; rate-limited (10/min); disclaimer obligatorio |
