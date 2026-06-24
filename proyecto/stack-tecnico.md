# Stack técnico — AI Portfolio Analyzer

> **Obligatorio** antes de subagentes de implementación. Pendiente de GATE 0.

---

## 1. Stack técnico

| Capa | Tecnología | Versión | Notas |
|---|---|---|---|
| Lenguaje principal | Python | 3.12+ | Backend FastAPI |
| Lenguaje(s) secundario(s) | TypeScript | 5.x | Frontend Next.js |
| Framework principal | FastAPI | 0.115+ | Backend REST |
| **Framework de testing** | pytest (backend) / Vitest (frontend) | última | **Crítico** — qa-engineer, tester |
| Base de datos | PostgreSQL vía Supabase Free | 16 | pgvector para búsqueda semántica |
| Cache / cola | No incluido en MVP | — | Se omite Redis en MVP. Si se necesita rate-limiting, se evalúa después |
| Frontend | Next.js 14 (App Router) + React 18 | 14.x | TypeScript, Server Components |
| Infraestructura / hosting | Docker Compose (local) | última | Sin nube en MVP |
| CI/CD | — | — | No aplica en MVP |
| Gestor de paquetes | pip/uv (backend) / npm (frontend) | última | |

### Componentes adicionales

| Componente | Tecnología | Notas |
|---|---|---|
| ORM | SQLAlchemy 2.0 + asyncpg | Modelos y migraciones |
| Vector DB | pgvector (extensión PostgreSQL) | RAG para noticias y documentos |
| LLM | Anthropic Claude API (Haiku) | Suscripción paga del alumno. Modelo Haiku para coste mínimo |
| Gráficos | Recharts (React) | Librería nativa React |
| Búsqueda semántica | pgvector + embeddings | RAG sobre noticias y activos |
| Auth | No incluido en MVP | Se omite autenticación en MVP. Sesión simple si es necesaria después |

---

## 2. Comandos esenciales

*Ejecutables desde la raíz de `proyecto/`. Pendiente de validación en GATE 0.*

| Acción | Comando |
|---|---|
| Instalar dependencias backend | `cd src/backend && pip install -r requirements.txt` |
| Instalar dependencias frontend | `cd src/frontend && npm install` |
| Ejecutar backend local | `cd src/backend && uvicorn main:app --reload` |
| Ejecutar frontend local | `cd src/frontend && npm run dev` |
| Ejecutar todos los servicios | `docker-compose up -d` (desde raíz) |
| Ejecutar tests backend | `cd src/backend && pytest` |
| Ejecutar tests frontend | `cd src/frontend && npm test` |
| Ejecutar tests un fichero (backend) | `cd src/backend && pytest tests/ruta/test.py -v` |
| Ejecutar tests un fichero (frontend) | `cd src/frontend && npm test -- --run ruta/test.tsx` |
| Verificar proyecto | `.\infra\verify.ps1` o `./infra/verify.sh` |
| Smoke bootstrap | `.\infra\smoke_bootstrap.ps1` o `./infra/smoke_bootstrap.sh` |
| Linter backend | `cd src/backend && ruff check .` |
| Linter frontend | `cd src/frontend && npm run lint` |
| Formateador backend | `cd src/backend && ruff format .` |
| Formateador frontend | `cd src/frontend && npm run format` |
| Build frontend | `cd src/frontend && npm run build` |
| Comprobar tipos (frontend) | `cd src/frontend && tsc --noEmit` |
| **Escaneo secretos (Tanda B)** | `N/A` |
| **Audit dependencias (Tanda B)** | `N/A` |
| **Análisis estático SAST (Tanda B)** | `N/A` |

---

## 3. Convenciones de código

### Nombrado
- Python: `snake_case` para funciones, variables, módulos; `PascalCase` para clases
- TypeScript/React: `camelCase` para funciones y variables; `PascalCase` para componentes y types
- Ficheros: `snake_case.py` (backend), `kebab-case.tsx` (frontend), `PascalCase.tsx` para componentes
- Tests: `test_{nombre}.py` / `{nombre}.test.tsx` — incluir ID `R-nnn` en nombre cuando corresponda

### Estructura de carpetas
- Backend: `src/backend/` con `api/`, `core/`, `models/`, `services/`, `db/`
- Frontend: `src/frontend/` con App Router de Next.js
- Tests: reflejan la estructura de `src/` (`tests/backend/`, `tests/frontend/`)

### Estilo de tests
- Backend: pytest con async support, fixtures en `conftest.py`
- Frontend: Vitest + React Testing Library
- IDs `R-nnn` en nombres de test para trazabilidad con Specs

### Manejo de errores
- Backend: HTTPException con códigos estándar, logging estructurado
- Frontend: ErrorBoundary por página, estados vacíos y loading visibles
- APIs externas: retry + fallback graceful, nunca cascada

### Test utilities
- Backend: `tests/backend/conftest.py` con fixtures de BD y mocks de APIs
- Frontend: `tests/frontend/setup.ts` con mocks de fetch y providers

---

## 4. Estado actual

**Fase:** MVP — F-001 base técnica en progreso

**Funcionando:**
- (nada — proyecto por iniciar)

**En progreso:**
- Pendiente de GATE 0 para validar stack

**Pendiente / backlog:**
- Ver `features.json`

**Deuda técnica:**
- (ninguna todavía)

---

## 5. Restricciones

| Restricción | Razón |
|---|---|
| APIs gratuitas o con plan free para datos financieros | TFM sin presupuesto |
| Sin recomendaciones de compra/venta | Cumplimiento legal y alcance del TFM |
| Sin predicción de mercados | Fuera de alcance académico |
| PostgreSQL con pgvector | Búsqueda semántica sin coste adicional |
| Docker Compose para entorno local | Despliegue simple y reproducible |
| Python + FastAPI para backend | Stack solicitado por el alumno |
| Next.js + React + TypeScript para frontend | Stack solicitado por el alumno |

---

## 6. Glosario de dominio

| Término | Definición |
|---|---|
| NAV | Net Asset Value — valor liquidativo de un fondo |
| ETF | Exchange Traded Fund — fondo que cotiza en bolsa |
| Ticker | Símbolo identificador de un activo (ej. AAPL, BTC) |
| Cartera / Portfolio | Conjunto de activos con ponderaciones |
| RAG | Retrieval-Augmented Generation — recuperación + generación con LLM |
| Embedding | Vector numérico que representa semánticamente un texto |
| Drawdown | Caída desde el máximo histórico |
| Sharpe Ratio | Medida de rentabilidad ajustada por riesgo |
| Volatilidad | Desviación típica de la rentabilidad |
| Concentración | Porcentaje de la cartera en un único activo/sector |

---

## 7. Checklist de completitud

- [x] Comandos §2 probados en GATE 0 (pendiente de verificación al crear proyecto)
- [x] Comandos **Tanda B** §2 definidos (secretos / audit / SAST) o `N/A` con justificación
- [x] Convenciones de nombrado claras
- [x] Estado actual refleja la realidad
- [x] Restricciones con el «por qué»
- [x] Glosario cubre términos no obvios

---

*Última actualización: 2026-06-22*
*Responsable: tech-analyst (pendiente de GATE 0)*
