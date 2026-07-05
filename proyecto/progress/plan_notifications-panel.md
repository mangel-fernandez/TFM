# Plan de tests — F-017 notifications-panel

**Spec:** `proyecto/docs/specs/notifications-panel.md`
**GATE 1:** aprobado 2026-07-05
**Tipo:** MEDIUM (solo frontend)

## Tests por R-nnn

### R-001 — Selector de idioma en Topbar

| Test | Archivo | Tipo |
|------|---------|------|
| R-001.1 Usuario autenticado ve el botón bandera | `tests/frontend/components/topbar-lang.test.tsx` | Component |
| R-001.2 Click abre dropdown con ES y EN | `tests/frontend/components/topbar-lang.test.tsx` | Component |
| R-001.3 Seleccionar idioma llama updatePreferences | `tests/frontend/components/topbar-lang.test.tsx` | Component |
| R-001.4 Usuario no autenticado no ve el selector | `tests/frontend/components/topbar-lang.test.tsx` | Component |

### R-002 + R-003 + R-007 + R-008 — Badge, panel, vacío, leídas

| Test | Archivo | Tipo |
|------|---------|------|
| R-002.1 Badge muestra conteo de no leídas | `tests/frontend/components/notifications-panel.test.tsx` | Component |
| R-002.2 Badge no aparece si todo está leído | `tests/frontend/components/notifications-panel.test.tsx` | Component |
| R-003.1 Click en campana abre panel con secciones | `tests/frontend/components/notifications-panel.test.tsx` | Component |
| R-003.2 Click fuera cierra el panel | `tests/frontend/components/notifications-panel.test.tsx` | Component |
| R-007.1 Sin notificaciones muestra "Ya estás al día" | `tests/frontend/components/notifications-panel.test.tsx` | Component |
| R-008.1 Abrir panel marca leídas en localStorage | `tests/frontend/components/notifications-panel.test.tsx` | Component |

### R-004 + R-005 + R-006 — Secciones de contenido

| Test | Archivo | Tipo |
|------|---------|------|
| R-004.1 Alertas disparadas se muestran (máx 3) | `tests/frontend/components/notifications-panel.test.tsx` | Component |
| R-004.2 Sin alertas disparadas no muestra sección | `tests/frontend/components/notifications-panel.test.tsx` | Component |
| R-005.1 Noticias de favoritos se muestran (máx 4) | `tests/frontend/components/notifications-panel.test.tsx` | Component |
| R-005.2 Sin watchlist no muestra sección noticias | `tests/frontend/components/notifications-panel.test.tsx` | Component |
| R-006.1 Movimientos > ±2% se muestran (máx 3) | `tests/frontend/components/notifications-panel.test.tsx` | Component |
| R-006.2 Sin movimientos > ±2% no muestra sección | `tests/frontend/components/notifications-panel.test.tsx` | Component |

## Resumen

| Archivo | Tests |
|---------|-------|
| `topbar-lang.test.tsx` | 4 (R-001 × 4) |
| `notifications-panel.test.tsx` | 12 (R-002 × 2 + R-003 × 2 + R-004 × 2 + R-005 × 2 + R-006 × 2 + R-007 × 1 + R-008 × 1) |
| **Total** | **16 tests** |

## Batching

| Lote | R-nnn | Justificación |
|------|-------|---------------|
| L1 | R-001 | Selector de idioma (componente independiente) |
| L2 | R-002 + R-003 + R-007 + R-008 | Badge + panel + vacío + leídas (estructura del panel) |
| L3 | R-004 + R-005 + R-006 | Secciones de contenido (dependen de L2 para el panel) |
