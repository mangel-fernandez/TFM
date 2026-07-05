# Plan pre-acción — F-022 portfolio-workspace

> Agente: orchestrator · Skill: `pre_action_protocol.md`
> Plantilla: `templates/proyecto/pre-action-plan.md.template`
> **STOP** — esperar confirmación humana antes de ejecutar.

## Clasificación

- **task_classification:** LARGE
- **Justificación:** Multi-módulo (frontend page rewrite + API client + dashboard integration + risk integration), comportamiento nuevo para usuarios (CRUD carteras múltiples, simulación anónima, persistencia BD, crypto en cartera), cambio de contrato API (`api.ts` +8 funciones). Auth involucrado → `security_applies: true`. Backend CRUD ya existe (F-011) → no DB-HEAVY, no requiere migraciones.

## Diagnóstico

- Fase actual: F-021 cerrada (done). Sin feature activa.
- Feature activa: ninguna → se registra F-022 `portfolio-workspace`
- Gates pendientes: ninguno

### Estado del código existente

**Backend (ya completo, F-011):**
- `api/portfolios.py`: CRUD portfolios + CRUD assets + stress-test + rebalance (10 endpoints)
- `schemas/portfolio.py`: PortfolioCreate/Update/Out, AssetCreate/Update/Out, StressTest/Rebalance
- `services/portfolio_crud_service.py`: lógica de negocio (límite 5 carteras, 50 activos)
- `services/wealth_service.py`: stress-test + rebalance

**Frontend (gap):**
- `api.ts`: solo `listPortfolios()` y `getPortfolioAssets()` — faltan 8 funciones CRUD
- `portfolio/page.tsx`: simulador monolítico (262 líneas), sin CRUD, sin tabs, sin Stitch design
- `risk/page.tsx`: 70% duplicado con portfolio (formulario idéntico de añadir holdings)
- `page.tsx` (dashboard): sección "Resumen de cartera" básica, sin cards Stitch

### Requisitos del usuario

1. **Anónimos:** pueden simular carteras (modo actual mejorado con diseño Stitch)
2. **Registrados:** simular + crear + modificar + analizar + eliminar carteras ilimitadas*
3. Datos persisten en BD hasta eliminación
4. Auto-actualización del monitor según composición
5. Crypto (BTC-USD, ETH-USD, SOL-USD...) integrable en carteras
6. Dashboard con cards de carteras estilo Stitch (valor, cambio, riesgo)
7. Riesgo integrado como pestaña dentro de portfolio (no página separada)

*Backend limita a 5 carteras y 50 activos por cartera (ya implementado).

## Plan propuesto

### Pre-Fase 0 — Stack técnico
`stack-tecnico.md` ya completo (§7 OK), stack no cambia → **saltar a Fase A**.

### Fase A — Especificación (Spec BDD)

1. **spec-architect** → Spec BDD en `proyecto/docs/specs/portfolio-workspace.md`
   - Escenarios R-nnn cubriendo: simulación anónima, CRUD carteras, CRUD activos, crypto, dashboard cards, integración riesgo, stress-test, rebalance
2. **architect** → diseño multi-módulo (flujo frontend↔API, estado compartido, componentes)
3. **frontend-designer** → descomposición componentes Stitch (8+4 grid, sidebar config, asset table, portfolio cards)
4. **GATE 1** — humano aprueba Spec

### Fase A.5 — Plan de tests (GATE 1.5)

5. **qa-engineer** → `progress/plan_portfolio-workspace.md` (mapping R-nnn → test files)
6. **GATE 1.5** — humano aprueba plan de tests

### Fase B — Implementación (TDD por R-nnn)

7. Por cada R-nnn: qa-engineer (test rojo) → developer (verde) → siguiente R-nnn
8. **code-auditor** → refactor global
9. **reviewer** → PASS requerido
10. **security-auditor** → PASS requerido (auth + datos usuario)
11. **GATE 2** — humano aprueba implementación final

### Componentes nuevos previstos (orientativo)

| Componente | Ubicación | Función |
|---|---|---|
| `PortfolioSidebar` | `components/portfolio/` | Config panel (crear/editar cartera, metadata) |
| `AssetTable` | `components/portfolio/` | Tabla 8-col con activos, precios, ganancia |
| `AssetSearchModal` | `components/portfolio/` | Búsqueda + añadir activo (incluye crypto) |
| `PortfolioTabs` | `components/portfolio/` | Pestañas (Resumen, Holdings, Riesgo, Stress Test) |
| `PortfolioCard` | `components/dashboard/` | Card compacta para dashboard (valor, Δ, riesgo) |
| `PortfolioSelector` | `components/portfolio/` | Dropdown para cambiar entre carteras |
| `StressTestPanel` | `components/portfolio/` | UI para stress-test con escenarios |
| `RebalancePanel` | `components/portfolio/` | UI para rebalanceo con pesos objetivo |

### Funciones API a añadir en `api.ts`

```typescript
createPortfolio(data)    // POST /portfolios
updatePortfolio(id, data) // PUT /portfolios/{id}
deletePortfolio(id)       // DELETE /portfolios/{id}
addAsset(portfolioId, data)     // POST /portfolios/{id}/assets
updateAsset(portfolioId, assetId, data) // PUT /portfolios/{id}/assets/{assetId}
deleteAsset(portfolioId, assetId)       // DELETE /portfolios/{id}/assets/{assetId}
stressTest(portfolioId, scenarios)      // POST /portfolios/{id}/stress-test
rebalance(portfolioId, targets)         // POST /portfolios/{id}/rebalance
```

### Gates que se alcanzarán

- [ ] GATE 1 (Spec BDD)
- [ ] GATE 1.5 (Plan de tests)
- [ ] GATE 2 (Implementación final)

### R-nnn previstos

A definir en Spec. Estimación ~10-12 escenarios:
- R-001: Simulación anónima (formulario + análisis sin login)
- R-002: Listar carteras del usuario registrado
- R-003: Crear nueva cartera
- R-004: Editar/eliminar cartera
- R-005: Añadir activo a cartera (incluye crypto)
- R-006: Editar/eliminar activo de cartera
- R-007: Dashboard cards de carteras
- R-008: Pestaña Riesgo integrada en portfolio
- R-009: Stress-test panel
- R-010: Rebalanceo panel
- R-011: Portfolio selector (cambiar entre carteras)
- R-012: Layout Stitch 8+4 grid

### Dependencias

- F-011 (CRUD backend) — done
- F-012 (auth frontend) — done
- F-002 (búsqueda activos) — done (para búsqueda al añadir activos)

### Impacto en otras páginas

- `/risk` → se integra como tab dentro de `/portfolio`, la página `/risk` se mantiene como acceso directo (redirigir o simplificar)
- `/` (dashboard) → añadir sección de cards de carteras
- Sidebar → posible renombre "Mi cartera" → "Mis carteras"

## Pregunta al humano

¿Confirmas este plan? (sí / no / matizar)

Notas:
- Hay 1 commit local pendiente de push (ticker tape overflow fix) y cambios no commiteados (header compacto del dashboard). Se commitearán antes de iniciar Fase A.
- La página `/risk` se mantiene funcional — el contenido se integra como pestaña adicional en portfolio pero la ruta sigue disponible.
