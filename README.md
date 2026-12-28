# AI Portfolio Analyzer — Documentación del TFM 📈🤖

[![CI](https://github.com/mangel-fernandez/TFM/actions/workflows/ci.yml/badge.svg)](https://github.com/mangel-fernandez/TFM/actions/workflows/ci.yml)

> Trabajo de Fin de Máster (TFM). Este documento cubre dos capas deliberadamente separadas: **(1)** la metodología de ingeniería con la que se ha construido el proyecto — genérica, reutilizable en cualquier otro repositorio — y **(2)** el producto concreto: AI Portfolio Analyzer.

> 🌐 **Demo operativa en producción**
> - **Aplicación:** [https://tfm-frontend-plum.vercel.app/](https://tfm-frontend-plum.vercel.app/)
> - **Usuario de prueba:** se facilita en el formulario de entrega.
> 
> 📊 **Presentación:** [`docs/presentacion/Institutional_AI_Portfolio_Engineering.pdf`](docs/presentacion/Institutional_AI_Portfolio_Engineering.pdf) (visualizable directamente en GitHub; [`.pptx`](docs/presentacion/Institutional_AI_Portfolio_Engineering.pptx) editable también disponible) — guion de apoyo en [`proyecto/docs/presentacion.md`](proyecto/docs/presentacion.md).
> 
> 📄 **Memoria del TFM:** [`memoria-tfm.md`](memoria-tfm.md) — documento completo (introducción, objetivos, arquitectura, stack, IA, seguridad, resultados, líneas futuras, anexos).
> 
> 🎥 **Vídeo de presentación:** [https://youtu.be/9KQVIWcVqUM](https://youtu.be/9KQVIWcVqUM)
> 
> ⚠️ **Nota inicial:** El backend usa el plan gratuito de Render. Tras detectar inactividad, la instancia gratuita se suspende (sleep). Esto puede hacer que la carga inicial de la aplicación tarde unos **50 segundos** en despertar. Una vez levantada, la navegación es muy rápida.

---

## Índice

- [Parte 1 — Metodología: Harness Engineering (SDD + TDD)](#parte-1--metodología-harness-engineering-sdd--tdd)
- [Parte 2 — El proyecto: AI Portfolio Analyzer](#parte-2--el-proyecto-ai-portfolio-analyzer)
  - [a. Descripción general](#a-descripción-general-del-proyecto)
  - [b. Stack tecnológico](#b-stack-tecnológico-utilizado)
  - [c. Arquitectura del sistema](#c-arquitectura-del-sistema)
  - [d. Instalación y ejecución](#d-instalación-y-ejecución)
  - [e. Estructura del proyecto](#e-estructura-del-proyecto)
  - [f. Funcionalidades principales](#f-funcionalidades-principales)
  - [g. Registro de usuario](#g-registro-de-usuario)
  - [h. APIs gratuitas utilizadas y limitaciones](#h-apis-gratuitas-utilizadas-y-limitaciones)

---

## Parte 1 — Metodología: Harness Engineering (SDD + TDD)

Esta sección documenta el **framework de orquestación de agentes de IA** bajo el que se ha desarrollado todo el código de este repositorio. Vive en la carpeta [`.harness/`](.harness/), en la raíz de este mismo repositorio, y está diseñado para ser **agnóstico al proyecto y a la herramienta de IA**: el mismo `.harness/` podría gobernar cualquier otro producto, y está explícitamente pensado para funcionar con Claude Code, Cursor, Windsurf, GitHub Copilot u otros agentes ([`AGENTS.md`](AGENTS.md)).

> Punto de entrada completo del framework: [`.harness/ide-core-prompt.md`](.harness/ide-core-prompt.md). Lo que sigue es un resumen riguroso pensado para la evaluación del TFM.

![Harness Engineering: arquitectura de agentes, pipeline de 5 rutas y sistema de Gates](docs/screenshots/Arquitectura_de_Agentes_y_Flujos.png)

### 1.1 Filosofía y el problema que resuelve

Un agente de IA sin restricciones estructurales tiende a: escribir código y test a partir de la misma suposición (el test nunca valida nada independiente), "arreglar" un test que falla debilitando la aserción en vez de corregir el código, expandir el alcance silenciosamente, perder el contexto entre sesiones largas, y repetir el mismo intento fallido indefinidamente. Harness Engineering responde a cada uno de estos riesgos con una regla estructural, no con la esperanza de que "el modelo se comporte":

| Riesgo | Contramedida del Harness |
|---|---|
| Código y test comparten la misma suposición errónea | **SDD**: una Spec BDD aprobada por el humano debe existir antes de escribir ningún test |
| Test escrito para encajar con código ya existente | **TDD estricto**: Spec → test en rojo → código en verde, un requisito (`R-nnn`) cada vez |
| El agente "hace trampa" para que el test pase | Dominios de escritura exclusivos por rol + doble puerta de revisión (funcional + seguridad) independiente del implementador |
| Expansión de alcance silenciosa | `escalate_scope.md` — el developer debe **parar** y escalar antes de tocar nada fuera del `R-nnn` asignado |
| Reintentos infinitos improductivos | Regla de **2 strikes** (`loop_engineering.md`): tras 2 ciclos completos sin progreso sobre la misma causa raíz, el pipeline se detiene y escala al humano |
| Pérdida de contexto entre sesiones | `workspace_state.md`, `features.json` y `progress/` como estado persistente versionado en git |
| Feedback del humano olvidado | `learning_feedback.md` — cada corrección se captura de inmediato en `pending-learnings.md`, y se promueve (con aprobación humana) a `human-preferences.md` / `decisions-log.md` |

**Dos velocidades, una misma disciplina.** No todo cambio merece la ceremonia completa: `classify_task.md` clasifica cada petición en HOTFIX / SMALL / LARGE / DB-HEAVY / REFACTOR / DOCS. Solo las features con comportamiento nuevo observable por el usuario, un contrato/API nuevo, o que tocan auth/pagos/PII, pasan por el pipeline completo de SDD+TDD con Gates humanos. Ante la duda, siempre se resuelve hacia la vía más estricta ("si hay duda → LARGE").

### 1.2 Roles: Orquestador + 12 subagentes

Cada rol tiene un dominio de escritura exclusivo, un ámbito de solo-lectura, y una sección explícita de "qué no hacer" (definidos en `.harness/subagents/*.md`). Solo el Orquestador invoca subagentes.

| Rol | Función |
|---|---|
| **orchestrator** | Director. Nunca escribe código/tests/Specs de producto; enruta el trabajo, hace cumplir el orden de los Gates, y captura el aprendizaje. |
| **tech-analyst** | Analista previo al pipeline; investiga y documenta el stack técnico en `stack-tecnico.md` (alimenta el GATE 0). |
| **spec-architect** | Analista funcional; convierte una petición en una Spec BDD (Dado/Cuando/Entonces) con IDs `R-nnn`. Único escritor de `proyecto/docs/`. |
| **architect** | Diseñador técnico multi-módulo; propone descomposición en módulos y contratos backend↔frontend (el Orquestador traslada su propuesta a spec-architect). |
| **frontend-designer** | Diseñador de UI; define árbol de componentes, props, estados y flujo de datos antes del GATE 1, en features con impacto visual relevante. |
| **database-reviewer** | Especialista en BD; revisa el diseño de esquema antes de implementar y optimiza queries/migraciones después. |
| **qa-engineer** | Traduce un escenario `R-nnn` aprobado en un test que falla ("rojo válido"). Nunca escribe código de producción. |
| **developer** | Escribe el código mínimo para que un test asignado pase a verde. Nunca toca `tests/` ni `docs/` (salvo las 2 excepciones explícitas: hotfix de regresión y modo Unified TDD). |
| **code-auditor** | Refactoriza una vez todos los `R-nnn` están en verde, sin cambiar comportamiento observable; revierte de inmediato si un refactor rompe un test. |
| **reviewer** | Revisor funcional independiente; emite veredicto PASS/FAIL/INDEFINIDO comparando Spec vs. código vs. tests. No lee el informe de ningún otro agente (aislamiento). |
| **security-auditor** | Revisor de seguridad independiente; solo reporta vulnerabilidades, nunca las corrige. Segunda puerta antes de features sensibles. |
| **docs-writer** | Redactor técnico post-implementación; produce READMEs de módulo/docstrings/documentación de API. |
| **tester** | Escritor de cobertura para código legado; tiene **prohibido explícitamente** escribir tests de comportamiento de negocio nuevo sin Spec aprobada (eso es dominio exclusivo de qa-engineer). |

### 1.3 El sistema de Gates (humano-en-el-bucle)

Los Gates son puntos de control donde el Orquestador debe obtener aprobación humana **explícita** antes de avanzar; una respuesta ambigua se trata como no-aprobación. Aplican al pipeline LARGE/DB-HEAVY (`.harness/pipelines/feature-dev.md`).

| Gate | Qué verifica | Artefacto revisado |
|---|---|---|
| **GATE 0 — Stack** | El stack propuesto; que los comandos de instalación/test/lint funcionan de verdad; filas de escaneo de seguridad ("Tanda B") definidas | `stack-tecnico.md` |
| **GATE 1 — Spec** | La Spec BDD y su lista de escenarios `R-nnn`; límites de alcance ("Fuera de alcance") | `proyecto/docs/specs/{nombre}.md` |
| **GATE 1.5 — Plan de tests** (opcional, automático si hay ≥5 `R-nnn`) | Mapeo de cada test planeado a su `R-nnn`, antes de escribir ningún test | `progress/plan_{nombre}.md` |
| **GATE 2 — Implementación** | Trazabilidad completa, veredicto PASS del reviewer, PASS del security-auditor (si aplica), checklist `CHECKPOINTS.md` | Código + tests + informes en `progress/` |

Regla de enrutamiento crítica: un veredicto **INDEFINIDO siempre vuelve a `spec-architect`, nunca a `developer`** — un test o Spec ambiguos nunca se resuelven "adivinando" la intención; solo una revisión de Spec (con nuevo GATE 1) puede resolverlos.

### 1.4 Flujo SDD → TDD, de punta a punta

1. El Orquestador clasifica la petición (`classify_task.md`); si es LARGE, `pre_action_protocol.md` obliga a un **STOP** — un plan escrito de 4 fases (diagnóstico → hipótesis → plan detallado → STOP) que espera confirmación humana explícita antes de invocar ningún subagente.
2. `spec-architect` redacta la Spec en `proyecto/docs/specs/{nombre}.md`: Contexto → Requisitos (`R-001`, `R-002`…) → uno o más escenarios **Dado/Cuando/Entonces** por requisito → Casos límite → Implicaciones de seguridad → Fuera de alcance.
3. GATE 1: el humano aprueba la Spec. **A partir de aquí la Spec es el contrato inmutable** — no se reinterpreta.
4. Cada `R-nnn` es la unidad de trabajo: qa-engineer deriva exactamente un test por escenario (trazable por ID), developer implementa un `R-nnn` cada vez, y `verify_traceability.md` comprueba al final que todo `R-nnn` tiene test y todo test tiene al menos un assert por "Entonces" — sin huérfanos en ninguna dirección.
5. Ciclo TDD estándar por `R-nnn`: qa-engineer escribe el test (rojo válido) → developer escribe el código mínimo (verde) → siguiente `R-nnn`.
6. **Modo "Unified TDD"** (`rules/sdd_tdd_workflow.md` §4): atajo opcional para reducir el cambio de rol en el IDE. El Orquestador puede delegar el ciclo completo de un `R-nnn` (escribir el test, confirmar rojo válido, escribir el código a verde) **exclusivamente a `developer.md`** — nunca al Orquestador ni a ningún otro rol. El orden Spec→rojo→verde no se relaja; solo se unifica quién lo ejecuta, y el permiso de escritura en `tests/` queda acotado al `R-nnn` activo de ese ciclo.
7. Con todos los `R-nnn` en verde: `code-auditor` refactoriza (sin cambiar comportamiento) → `reviewer` (PASS funcional) → escaneo de seguridad → `security-auditor` (si aplica) → **GATE 2** → `docs-writer`.

![Detalle: capas DRY/Operativa, los 3 Gates HITL, fase SDD con R-nnn, bloque Unified TDD y regla 2-strikes](docs/screenshots/Arquitectura_de_agentes_y_flujo.png)

### 1.5 Loop Engineering (disciplina de corrección iterativa)

Ciclo cerrado aplicado a cada fix: **DETECTAR → DIAGNOSTICAR → CORREGIR → VERIFICAR**, repetido hasta que la suite pasa a verde, nunca aplicando un fix "a ciegas". Si tras **2 ciclos completos sobre la misma causa raíz** no hay progreso (el error cambia = sí hay progreso, el contador se resetea), el Orquestador **para**: marca la feature como `blocked` en `features.json`, documenta en `workspace_state.md`, y espera intervención humana.

### 1.6 Documentación viva del proyecto

Tres artefactos forman, juntos, la fuente de verdad auditable del estado del proyecto:

- **`features.json`** — backlog completo. Cada feature tiene `status` (`pending → awaiting_gate_1 → awaiting_gate_1_5 → in_progress → awaiting_gate_2 → done`, o `blocked`) y su `spec_path`.
- **`progress/current.md`** — bitácora de sesión en tiempo real (no al cerrar), con causa raíz, fix y evidencia de verificación de cada cambio.
- **`proyecto/docs/specs/*.md`** — las Specs BDD aprobadas, con requisitos `R-nnn` numerados, contrato durable contra el que se comprueban tests y código en cada Gate.

---

## Parte 2 — El proyecto: AI Portfolio Analyzer

### a. Descripción general del proyecto

**AI Portfolio Analyzer** es una plataforma web de análisis financiero multi-activo (acciones, ETFs y criptomonedas) con asistencia conversacional de IA, desarrollada como Trabajo de Fin de Máster. Permite construir y simular carteras de inversión, calcular métricas de riesgo estadísticamente correctas (Sharpe, Sortino, VaR, HHI de concentración, correlaciones), ejecutar pruebas de estrés (stress testing) sobre escenarios de mercado, proyectar rangos de precio probabilísticos con Machine Learning, comparar activos entre sí, y consultar todo ello a través de un asistente de IA conversacional con acceso a herramientas (tool use) sobre los datos reales de la cartera del usuario.

El proyecto se apoya deliberadamente en **servicios de terceros de nivel gratuito** (ver [sección h](#h-apis-gratuitas-utilizadas-y-limitaciones)) — una restricción de diseño explícita para demostrar que es posible construir una plataforma financiera robusta sin presupuesto de infraestructura, asumiendo y gestionando activamente las limitaciones que ello implica (cuotas, cold starts, colas de espera).

Todo el código del producto vive en la carpeta [`proyecto/`](proyecto/) de este repositorio; la carpeta [`.harness/`](.harness/) documentada en la Parte 1 es independiente del producto y no forma parte de su código fuente.

![AI Portfolio Analyzer: capacidades de análisis, asistente de IA agentic, predicción con Machine Learning, ingeniería y resiliencia del sistema, y stack tecnológico](docs/screenshots/Análisis_Financiero_con_Inteligencia_Artificial.png)

### b. Stack tecnológico utilizado

| Capa | Tecnología |
|---|---|
| **Frontend** | Next.js 16 (App Router, Turbopack), React 19, TypeScript, TailwindCSS, Recharts, `next-intl` (i18n ES/EN) |
| **Backend** | Python 3.12+, FastAPI (async), Pydantic v2, SQLAlchemy 2 (async) |
| **Base de datos e identidad** | Supabase (PostgreSQL + `pgvector`), Auth JWT (ES256 vía JWKS con fallback HS256) |
| **IA — Chat conversacional** | NVIDIA NIM (modelos open-weight vía cliente compatible OpenAI) |
| **IA — Búsqueda semántica (RAG)** | HuggingFace Inference API (embeddings `sentence-transformers/all-MiniLM-L6-v2`, 384 dim) sobre `pgvector` |
| **Modelos cuantitativos** | XGBoost y scikit-learn (conos de probabilidad P10/P50/P90), NumPy/pandas |
| **Datos de mercado** | Finnhub (proveedor primario) + Yahoo Finance (fallback no oficial) + FRED (tipo libre de riesgo) |
| **Testing** | pytest + pytest-asyncio (backend), Vitest + Testing Library (frontend, unitario/componente), Playwright (E2E contra build de producción) |
| **Despliegue** | Render (backend, free tier) + Vercel (frontend, free tier), ambos con auto-deploy sobre `git push` |
| **Contenerización local** | Docker Compose (backend + frontend + PostgreSQL 16) |

> Detalle técnico completo (versiones exactas, comandos de instalación/test/lint verificados, checklist de GATE 0): [`proyecto/stack-tecnico.md`](proyecto/stack-tecnico.md).

### c. Arquitectura del sistema

**Arquitectura software.** Cliente-servidor desacoplado: un backend API REST (FastAPI) sin estado de sesión propio — la identidad viaja en un JWT verificado en cada petición — y un frontend Next.js que consume esa API vía `fetch`. No hay renderizado del backend hacia el frontend ni acoplamiento de sesión a nivel de servidor entre ambos.

**Arquitectura lógica.** El backend se organiza por capas dentro de `src/backend/`: `api/` (routers REST, un módulo por dominio), `core/` (configuración y autenticación JWT), `services/` (integraciones externas y lógica de negocio), `quant/` (módulos estadísticos puros) y `schemas/` (contratos Pydantic). El frontend sigue el App Router de Next.js: `app/` (rutas), `components/` (UI por dominio), `lib/` (cliente API, auth, i18n) y `messages/` (diccionarios ES/EN).

**Arquitectura física.** En producción, el backend se despliega en **Render** (contenedor `uvicorn`, free tier) y el frontend en **Vercel** (free tier, auto-deploy sobre `git push`), ambos independientes entre sí. La base de datos y la identidad viven en **Supabase** (PostgreSQL + `pgvector` + Auth), fuera de los dos hostings anteriores. En local, `docker-compose.yml` levanta los tres servicios (backend, frontend, PostgreSQL 16 con `pgvector`) para un entorno reproducible sin depender de servicios cloud.

**Comunicación entre componentes.** El frontend llama al backend exclusivamente vía HTTP/JSON bajo el prefijo `/api/v1`, adjuntando el JWT de sesión de Supabase como cabecera `Authorization: Bearer`. El backend valida ese JWT de forma *stateless* contra las claves públicas JWKS de Supabase (caché de 1h, sin llamar a Supabase en cada petición) y nunca comparte sesión de servidor con Supabase Auth. El streaming del asistente de IA usa Server-Sent Events (SSE) sobre el mismo canal HTTP. El backend, a su vez, llama a los proveedores externos (Finnhub, Yahoo Finance, FRED, HuggingFace, NVIDIA NIM) vía `httpx` asíncrono.

> Detalle ampliado (con diagramas de referencia y justificación de cada decisión): [`memoria-tfm.md`](memoria-tfm.md), sección 4. Esquema completo de base de datos (tablas, relaciones, índices): [`proyecto/docs/database-schema.md`](proyecto/docs/database-schema.md).

### d. Instalación y ejecución

#### Prerrequisitos

- [Node.js](https://nodejs.org/) **20+**
- [Python](https://www.python.org/) **3.12+**
- PostgreSQL 16 (o usar el `proyecto/docker-compose.yml` incluido, que ya lo levanta)
- Credenciales gratuitas de: Supabase, Finnhub, FRED, HuggingFace, NVIDIA NIM (ver [sección h](#h-apis-gratuitas-utilizadas-y-limitaciones) para cómo obtenerlas)

Todos los comandos siguientes se ejecutan desde la **raíz de este repositorio**.

#### Variables de entorno — Backend (`proyecto/src/backend/.env`)

Plantilla en `proyecto/src/backend/.env.template`.

| Variable | Por defecto | Descripción |
|---|---|---|
| `DATABASE_URL` | `postgresql+asyncpg://localhost:5432/portfolio_analyzer` | Conexión async a PostgreSQL |
| `SUPABASE_URL` | — | URL del proyecto Supabase |
| `SUPABASE_KEY` | — | Clave anónima/pública |
| `SUPABASE_JWT_SECRET` | — | Validación de JWT (fallback HS256) |
| `SUPABASE_SERVICE_ROLE_KEY` | — | Operaciones admin (borrado de cuenta GDPR) |
| `FINNHUB_API_KEY` | — | Datos de mercado |
| `FRED_API_KEY` | — | Tipo libre de riesgo (DGS3MO) |
| `HUGGINGFACE_API_KEY` | — | Embeddings para búsqueda semántica |
| `LLM_API_KEY` | — | Clave de NVIDIA NIM (o cualquier proveedor compatible OpenAI) |
| `LLM_BASE_URL` | `https://integrate.api.nvidia.com/v1` | Endpoint del proveedor LLM |
| `LLM_MODEL` | `nvidia/nemotron-3.5-lightning-30b-a3b` | Modelo por defecto del chat. Desde 2026-12-28; los modelos `gpt-oss`/`llama-3.x` originales fueron retirados por NVIDIA y, si esta variable aún apunta a uno, el backend usa el default vigente |
| `LLM_ALLOWED_MODELS` | — | CSV de modelos seleccionables por el usuario |
| `CORS_ORIGINS` | `["http://localhost:3000"]` | Orígenes permitidos |
| `DEBUG` | `false` | Modo debug |

#### Variables de entorno — Frontend (`proyecto/src/frontend/.env.local`)

| Variable | Por defecto | Descripción |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | — (obligatoria, lanza error si falta) | URL del proyecto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | — (obligatoria, lanza error si falta) | Clave anónima de Supabase |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000/api/v1` | URL base del backend |

#### 1. Backend

```bash
cd proyecto/src/backend
python -m venv .venv
# Windows: .\.venv\Scripts\activate
# Mac/Linux: source .venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

#### 2. Frontend

```bash
cd proyecto/src/frontend
npm install
npm run dev          # Desarrollo local, puerto 3000

# Producción:
# npm run build && npm run start
```

#### 3. Alternativa: Docker Compose (levanta los 3 servicios: backend, frontend y PostgreSQL)

```bash
cd proyecto
docker compose up --build
```

#### Tests

```bash
# Backend (pytest)
cd proyecto && pytest tests/backend

# Frontend — unitario/componente (Vitest)
cd proyecto/src/frontend && npm test

# Frontend — E2E contra build de producción (Playwright)
cd proyecto/src/frontend && npm run test:e2e
```

> El E2E corre deliberadamente contra un **build de producción** (puerto dedicado 3100, no el `next dev` de 3000) porque la clase de bug que detecta (`useSearchParams` sin `<Suspense>`) solo se manifiesta en build de producción, no en desarrollo.

### e. Estructura del proyecto

```text
ai-development-proyects/            # Raíz del repositorio
├── README.md                       # Este documento
├── AGENTS.md                       # Punto de entrada del Harness para agentes de IA
├── .harness/                       # Framework de orquestación (Parte 1) — agnóstico al proyecto
├── docs/
│   └── screenshots/                # Infografías del Harness usadas en este documento
└── proyecto/                       # AI Portfolio Analyzer (Parte 2) — el producto
    ├── README.md                   # Pointer a este documento
    ├── context.md                  # Brief funcional del producto
    ├── stack-tecnico.md            # Stack técnico detallado (bisagra con el Harness)
    ├── features.json               # Backlog completo (31 features, todas "done")
    ├── CHECKPOINTS.md              # Checklist C1–C6 pre-Gate 2 / cierre de sesión
    ├── docker-compose.yml          # Backend + Frontend + PostgreSQL 16
    ├── docs/
    │   └── specs/                  # Specs BDD aprobadas (R-nnn) por feature
    ├── progress/
    │   ├── current.md              # Bitácora viva de la sesión en curso
    │   └── history.md              # Histórico de sesiones cerradas
    ├── src/
    │   ├── backend/                # FastAPI
    │   │   ├── api/                # Routers REST (portfolios, assets, risk, chat, alerts...)
    │   │   ├── core/                # Config, seguridad/auth JWT
    │   │   ├── services/            # Integraciones externas, caché, lógica de negocio
    │   │   ├── quant/                # Módulos estadísticos (concentración, dispersión)
    │   │   ├── schemas/              # Modelos Pydantic
    │   │   └── requirements*.txt
    │   └── frontend/                # Next.js
    │       ├── app/                  # Rutas (App Router): portfolio, risk, lab, compare, news...
    │       ├── components/           # UI: dashboard, portfolio, auth, chat, topbar...
    │       ├── lib/                  # Cliente API, auth, i18n, utilidades
    │       └── messages/             # Diccionarios i18n (es.json / en.json)
    ├── tests/
    │   ├── backend/                  # pytest
    │   └── frontend/                 # Vitest (unitario/componente)
    ├── infra/                        # verify.ps1 / verify.sh — validación estructural ejecutable
    └── docker/                       # Dockerfiles backend/frontend
```

### f. Funcionalidades principales

El backlog completo (`proyecto/features.json`) contiene 31 features, todas cerradas (`done`). Agrupadas por área funcional:

> Análisis feature a feature (trazabilidad SDD, cobertura de tests y hallazgos técnicos de desarrollo): [`proyecto/docs/analisis-funcional.md`](proyecto/docs/analisis-funcional.md).

![AI Portfolio Analyzer: radiografía de capacidades y calidad técnica — 385 tests automatizados (backend, frontend, E2E), 77% de trazabilidad SDD, seguridad de doble puerta y áreas funcionales de alto impacto](docs/screenshots/Análisis_de_Capacidades_de_IA.png)

**Análisis de mercado y activos**
- Búsqueda universal de activos (acciones, ETFs, cripto) por ticker o nombre.
- Ficha de activo con métricas, gráfico histórico y noticias relacionadas.
- Comparador de activos con rendimiento normalizado (base 100) y correlación visual.
- Monitor de mercado con pestañas (índices, top ganadores/perdedores, cripto) y watchlist de favoritos.
- Laboratorio de Machine Learning: conos de probabilidad (P10/P50/P90) vía XGBoost sobre micro-movimientos históricos.

**Gestión de carteras**
- Workspace CRUD de carteras (crear, editar, eliminar; multi-divisa).
- Simulación anónima de cartera (modo invitado, sin registro).
- Análisis de riesgo: HHI de concentración, exposición sectorial, matriz de correlación con leyenda visual, Sharpe/Sortino/VaR referenciados al tipo libre de riesgo real (FRED).
- Stress testing: escenarios de shock configurables con historial de simulaciones.
- Rebalanceo: cálculo de operaciones (compra/venta) necesarias para alcanzar pesos objetivo.
- Alertas de precio con evaluación perezosa (lazy) y notificación en el Topbar.
- Tarjetas educativas ("por qué importa esta métrica") integradas en cada pantalla de análisis.

**Asistente de IA**
- Chat conversacional flotante con acceso a herramientas (tool use) sobre los datos reales del usuario (cartera, mercado, noticias) y streaming de respuesta. **Solo disponible para usuarios registrados** — el widget muestra un CTA de registro a los invitados en vez del campo de texto.
- Selección de modelo LLM por el usuario registrado (whitelist configurable).
- Búsqueda semántica de noticias (RAG) vía embeddings, con fallback a búsqueda por palabra clave si el servicio de embeddings no está disponible.
- Guardarrailes deterministas en capas: filtro pre-LLM que corta peticiones de consejo de compra/venta (MiFID II), jailbreak y contenido dañino sin coste ni latencia; ámbito temático restringido a finanzas (rechaza código o tareas generales); apostilla normativa automática si el modelo emite consejo directo; techo de 200 mensajes/día por cuenta; disclaimer visible de contenido IA en el widget.

**Cuenta y cumplimiento**
- Autenticación completa (registro, login, recuperación de contraseña vía PKCE server-side).
- Perfil de usuario (datos personales, divisa, perfil de riesgo, cambio de contraseña) y exportación/borrado de datos (derechos GDPR).
- Internacionalización completa ES/EN (incluida la Landing Page, también para invitados).
- Avisos de cumplimiento normativo: MiFID II (perfil de riesgo) y EU AI Act (contenido generado por IA).
- Generación de informes en PDF.
- Landing Page cinematográfica para visitantes no registrados, con modo invitado/simulación sin necesidad de cuenta.
- Aviso de "iniciando servicios" durante el cold-start del backend (plan gratuito de Render).

**Seguridad y Arquitectura Defensiva**
- **Protección de rutas y sesión:** la frontera de seguridad es el backend: cada endpoint con datos de usuario exige un JWT verificado en el servidor (401 si falta o no es válido), así que sin sesión válida no se sirve ningún dato. En el frontend, el hook `useRequireAuth` redirige a `/login` con el destino saneado contra *open redirect*; es una capa de experiencia de usuario, no la barrera de seguridad. La sesión la gestiona el SDK de Supabase en el navegador, y el proxy de Next.js (`proxy.ts`) solo reenvía los enlaces de los correos de Supabase a `/auth/callback`.
- **Flujos Criptográficos:** Autenticación JWT híbrida (FastAPI) con validación asimétrica remota (JWKS) y recuperación de contraseñas por intercambio *server-side* (PKCE).
- **Aislamiento Multi-Tenant:** RLS estricto a nivel aplicación; las consultas cruzan obligatoriamente el `user_id` extraído del JWT tras verificar su firma (imposible leer recursos ajenos).
- **Cumplimiento RGPD (Art. 17):** Endpoint de borrado íntegro de identidad en base a llaves de administrador (Service Role) con purga en cascada.
- **Resiliencia de Red:** Arquitectura con *Circuit Breakers* en las operaciones de mercado para evitar el colapso del ecosistema ante los rate-limits (HTTP 429) de Finnhub.
- **Guardarrailes del asistente de IA (F-046):** defensa en capas determinista y sin dependencias externas — filtro de entrada previo al LLM (consejo financiero/MiFID II, jailbreak, contenido dañino), system prompt endurecido contra inyección indirecta vía titulares de noticias, presupuesto de contexto, cuota diaria por cuenta y transparencia EU AI Act visible en el widget. Verificado con peticiones reales contra producción.

### g. Registro de usuario

Existen dos niveles de acceso para evaluar el proyecto:

**Modo invitado (sin registro)** — funcionalidades mínimas de evaluación rápida: desde la Landing Page, botón "Comenzar Gratis" (o navegando directamente a `/?guest=true`). Permite simular una cartera anónima y ver su análisis de riesgo/rendimiento, y navegar el dashboard, comparador de activos, noticias y laboratorio ML sin necesidad de autenticarse. **El asistente de IA no está disponible en este modo** — el widget flotante muestra un CTA de registro en vez del campo de chat.

**Cuenta de referencia (funcionalidades completas)**
- Datos de acceso (usuario y contraseña): facilitados por separado al evaluador/tutor — no se incluye en este documento por motivos de seguridad, al tratarse de una cuenta real y no de una cuenta demo dedicada.

Alternativamente, cualquier evaluador puede registrar su propia cuenta desde `/signup` con un email propio, recibiendo el correo de confirmación al instante. *(Nota: inicialmente se configuró el SMTP de Resend, pero por sus restricciones en cuentas gratuitas, se migró a Google App Passwords para asegurar una evaluación sin fricciones).*

### h. APIs gratuitas utilizadas y limitaciones

**Premisa del proyecto:** todos los servicios externos utilizados se sostienen sobre su **nivel gratuito** — una restricción de diseño deliberada del TFM, no una limitación de presupuesto sobrevenida. Esto implica cuotas, límites de tasa y comportamientos de "arranque en frío" que el código gestiona activamente (caché, *circuit breakers*, proveedores de respaldo, degradación controlada) en vez de ocultar o ignorar.

| Servicio | Uso | Límite del nivel gratuito | Cómo lo gestiona el código |
|---|---|---|---|
| **Finnhub** | Cotizaciones, perfiles de empresa, métricas fundamentales, velas OHLCV, búsqueda de tickers, noticias | 60 peticiones/minuto, cotizaciones con 20 min de retardo; **no soporta índices bursátiles nativos** (`^GSPC`, etc.) | *Circuit breaker*: tras un `429`, deja de llamar a Finnhub durante 60s y cae directo a Yahoo (sin gastar cuota en peticiones condenadas a fallar). Caché en memoria (30s cotizaciones, 1h perfiles/métricas) + almacén de "último valor bueno" sin caducidad para degradar a dato viejo en vez de a vacío. Los índices se sustituyen por ETFs proxy (`SPY`, `QQQ`, `DIA`). |
| **Yahoo Finance** | Respaldo de cotizaciones/velas cuando Finnhub falla o está en cooldown; único proveedor para criptomonedas y tipos de cambio (FX) | Sin API oficial ni clave — endpoint público no documentado | Filtrado de huecos `null` en las velas; usado también para enriquecer nombre/moneda/máx-mín 52 semanas cuando Finnhub no responde. |
| **FRED** (Reserva Federal de EE.UU.) | Tipo libre de riesgo real (letra del Tesoro a 3 meses, serie `DGS3MO`) para Sharpe/Sortino/VaR | Sin límite estricto documentado por FRED; el proyecto se auto-limita a máx. 1 llamada/día | Caché de 24h. Si la clave no está configurada o el servicio falla, degrada a un valor fijo de referencia (5%) sin bloquear el análisis. Las excepciones se registran solo por tipo (nunca el mensaje completo), porque la URL de FRED lleva la API key como parámetro de consulta y podría filtrarse en logs. |
| **HuggingFace Inference API** | Embeddings de texto para búsqueda semántica de noticias (RAG) sobre `pgvector` | Cuotas de inferencia del nivel gratuito; latencia variable si el modelo necesita "despertar" | Timeout ampliado a 30s. Si no hay clave configurada, no se intenta la llamada de red y se degrada directamente a búsqueda por palabra clave. *Nota histórica:* el endpoint legacy (`api-inference.huggingface.co`) fue retirado por HuggingFace durante el desarrollo; se migró a `router.huggingface.co/hf-inference`. |
| **NVIDIA NIM** | Modelo LLM del chat conversacional, vía cliente compatible con la API de OpenAI | El pool gratuito puede encolar peticiones bajo carga (hasta ~2 minutos en pruebas) | Timeout ampliado a 240s para tolerar la cola. El usuario puede elegir entre varios modelos (whitelist configurable); modelos más pequeños responden en pocos segundos frente a los ~90s+ de los más grandes bajo congestión. NVIDIA retira modelos (los 6 originales devolvieron 410 en 2026-12): el catálogo se rehízo con modelos Nemotron 3.5 / Qwen4 verificados y los IDs retirados degradan al default. |
| **Supabase** (free tier) | PostgreSQL + `pgvector`, autenticación JWT, almacenamiento de perfil | SMTP propio (inicialmente Resend, luego migrado a Google App Passwords) para independizarse del envío nativo del nivel gratuito y asegurar entrega a evaluadores externos. | Flujo de recuperación de contraseña migrado a PKCE server-side (intercambio de token en el servidor). Las peticiones auth se apoyan en el rate-limiting de Supabase Auth. |
| **Render** (hosting backend, free tier) | Despliegue del backend FastAPI | El servicio "duerme" tras un período de inactividad; la siguiente petición sufre un *cold start* de hasta ~1 minuto | Sin scheduler en segundo plano (las alertas de precio se evalúan de forma perezosa, no por cron). Un componente dedicado (`BackendWakeBanner`) hace ping a `/health` al cargar la app y solo muestra un aviso de "iniciando servicios" si la respuesta tarda más de lo normal, evitando falsos positivos en arranques ya calientes. |
| **Vercel** (hosting frontend, free tier) | Despliegue del frontend Next.js | Auto-deploy sobre `git push`, sin configuración adicional | — |

> Detalle de las optimizaciones de cuota/latencia aplicadas (caché, paralelización, *circuit breakers*): [`proyecto/docs/informe-optimizacion.md`](proyecto/docs/informe-optimizacion.md).
