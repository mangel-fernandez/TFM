# Memoria del Trabajo Fin de Máster

**Título:** AI Portfolio Analyzer: Plataforma Inteligente para el Análisis Cuantitativo de Carteras Financieras mediante Inteligencia Artificial
**Autor:** Miguel Ángel Fernández Cabano
**Máster:** Desarrollo con IA

> Esta memoria documenta el producto **AI Portfolio Analyzer** y las decisiones de ingeniería que lo sostienen. Se apoya en la documentación técnica viva del repositorio (`README.md`, `proyecto/stack-tecnico.md`, `proyecto/docs/analisis-funcional.md`, `proyecto/docs/presentacion.md`) y en el código fuente real, no en descripciones aspiracionales: cada cifra y cada afirmación de comportamiento citada aquí ha sido verificada contra el código o contra la ejecución real de las suites de test.

---

## Índice

1. [Introducción](#1-introducción)
2. [Objetivos](#2-objetivos)
3. [Descripción General del Proyecto](#3-descripción-general-del-proyecto)
4. [Arquitectura del Sistema](#4-arquitectura-del-sistema)
5. [Stack Tecnológico](#5-stack-tecnológico)
6. [Base de Datos](#6-base-de-datos)
7. [Backend](#7-backend)
8. [Frontend](#8-frontend)
9. [Módulo de Inteligencia Artificial](#9-módulo-de-inteligencia-artificial)
10. [Seguridad](#10-seguridad)
11. [Sistema de Cuotas y Consumo de IA](#11-sistema-de-cuotas-y-consumo-de-ia)
12. [Integración con Fuentes Externas](#12-integración-con-fuentes-externas)
13. [Despliegue e Infraestructura](#13-despliegue-e-infraestructura)
14. [Funcionalidades Principales](#14-funcionalidades-principales)
15. [Decisiones Técnicas Relevantes](#15-decisiones-técnicas-relevantes)
16. [Resultados](#16-resultados)
17. [Líneas Futuras](#17-líneas-futuras)
18. [Conclusiones](#18-conclusiones)
19. [Bibliografía](#19-bibliografía)
20. [Anexos](#20-anexos)

---

## 1. Introducción

### Contexto

La inversión particular en acciones, ETFs y criptomonedas ha crecido de forma sostenida gracias a la reducción de barreras de entrada (brokers de bajo coste, fraccionamiento de acciones, exchanges de criptoactivos), pero la capa de **análisis** no ha seguido el mismo ritmo de democratización. Las herramientas que ofrecen métricas de riesgo rigurosas (Sharpe, Sortino, VaR, concentración HHI, correlación entre activos) y capacidad de simulación de escenarios siguen concentradas en plataformas institucionales de pago, mientras que las alternativas gratuitas orientadas al público general se limitan a mostrar precio y variación porcentual.

### Motivación

Este proyecto nace de la intersección de dos intereses del autor: la ingeniería de software aplicada a dominios con reglas de negocio estrictas (finanzas, con sus obligaciones normativas de transparencia y no-asesoramiento) y el uso de la Inteligencia Artificial no como una funcionalidad decorativa, sino como un **agente con acceso a herramientas** sobre datos reales del usuario. El Máster en Desarrollo con IA plantea como reto implícito no limitarse a "llamar a un LLM", sino construir un sistema en el que la IA razone, decida qué información necesita y actúe en consecuencia de forma verificable.

### Problema que se pretende resolver

Un inversor particular que quiere entender el riesgo real de su cartera —no solo su rentabilidad— se enfrenta a tres barreras: (1) las métricas de riesgo estadísticamente correctas no son triviales de calcular a mano (correlaciones, HHI, VaR paramétrico); (2) no existe una interfaz conversacional que permita preguntar "¿qué pasaría si el mercado cae un 20%?" y obtener una respuesta que use los datos reales de la cartera, no una respuesta genérica; y (3) las herramientas que sí ofrecen esto son de pago o requieren conocimientos técnicos de análisis cuantitativo.

### Justificación del proyecto

AI Portfolio Analyzer responde a estas tres barreras con una plataforma web que unifica datos de mercado, análisis cuantitativo y un asistente de IA agentic, construida en su totalidad sobre **servicios de nivel gratuito** — una restricción de diseño deliberada (no una limitación de presupuesto sobrevenida) que demuestra que es posible construir un producto financiero robusto sin inversión en infraestructura, siempre que se gestionen activamente sus límites (cuotas, *cold starts*, colas de espera). Esta misma decisión aporta valor académico añadido: obliga a diseñar cachés, *circuit breakers* y degradaciones controladas en vez de asumir un backend siempre disponible.

---

## 2. Objetivos

### Objetivo general

Diseñar, implementar y desplegar una plataforma web de análisis financiero multi-activo que integre un asistente de Inteligencia Artificial conversacional con acceso a herramientas (*tool use*) sobre los datos reales del usuario, aplicando una metodología de ingeniería de software rigurosa (Spec-Driven Development + Test-Driven Development) que garantice trazabilidad entre requisito, test y código.

### Objetivos específicos

- Implementar el cálculo de métricas de riesgo y rendimiento estadísticamente correctas (Sharpe, Sortino, VaR histórico al 95%, HHI de concentración, correlación entre activos) referenciadas a un tipo libre de riesgo real (FRED), no a una constante arbitraria.
- Construir un asistente conversacional *agentic* (con *tool use* nativo y streaming de respuesta) capaz de consultar cartera, mercado y noticias del usuario en tiempo real, evitando la fragilidad de las heurísticas de palabras clave.
- Aplicar Machine Learning (XGBoost) a la proyección probabilística de rango de precio, evitando tanto la falsa certeza de una predicción puntual como la sobreestimación estadística de una composición ingenua de percentiles.
- Cumplir con las obligaciones normativas aplicables a datos financieros y personales: RGPD (exportación y borrado de datos), transparencia MiFID II (perfil de riesgo, disclaimers) y marcado de contenido generado por IA (EU AI Act).
- Sostener todo el sistema sobre servicios de nivel gratuito, documentando y gestionando activamente sus límites en vez de ignorarlos.
- Aplicar una metodología de desarrollo con agentes de IA (Harness Engineering) que garantice trazabilidad Spec→test→código y una doble puerta de revisión (funcional + seguridad) en las funcionalidades sensibles.

### Alcance

El proyecto cubre: búsqueda y ficha de activos, comparador, monitor de mercado y watchlist; construcción y gestión de carteras (CRUD completo para usuarios registrados, simulación anónima para invitados); análisis de riesgo y rendimiento; *stress testing* de escenarios; rebalanceo algebraico; un laboratorio de Machine Learning con proyección de dispersión de precio; un asistente de IA conversacional con herramientas; alertas de precio; informes descargables en PDF; autenticación completa con cumplimiento GDPR; e internacionalización ES/EN.

### Limitaciones

Quedan explícitamente **fuera de alcance**, por decisión de diseño y no por omisión: cualquier recomendación de compra/venta de activos (asesoramiento financiero real), la ejecución de órdenes en mercados reales, y la predicción de precio futuro como valor puntual (el modelo de Machine Learning modela *dispersión* de resultados posibles, nunca un precio objetivo). El asistente de IA y el rebalanceo algebraico están disponibles solo para usuarios registrados. Las alertas de precio se evalúan de forma perezosa (al abrir la aplicación), no en tiempo real, por ausencia de un *scheduler* en el nivel gratuito de Render.

---

## 3. Descripción General del Proyecto

### Visión general

AI Portfolio Analyzer es una plataforma web de análisis financiero multi-activo (acciones, ETFs y criptomonedas) que actúa como **copiloto de análisis**: explica métricas, tendencias y riesgos sin recomendar compra/venta ni operar de forma automatizada. El proyecto convive con un segundo entregable, independiente del producto: un framework de orquestación de agentes de IA reutilizable (**Harness Engineering**, carpeta `.harness/` en la raíz del repositorio) bajo el que se ha construido todo el código.

### Casos de uso

- **Visitante no registrado**: accede a la Landing Page cinematográfica y puede simular una cartera anónima (modo invitado, `/?guest=true`) sin crear cuenta, con análisis de riesgo/rendimiento completo.
- **Usuario registrado**: además de todo lo anterior, guarda carteras reales en la nube (hasta 5, con hasta 50 activos cada una), accede al asistente de IA conversacional, ejecuta rebalanceos, configura alertas de precio, y ejerce sus derechos GDPR (exportar/eliminar sus datos).
- **Evaluador/tutor del TFM**: puede registrar su propia cuenta con un correo real (confirmación instantánea) o usar una cuenta de referencia facilitada por separado.

### Arquitectura funcional

El sistema se organiza en siete áreas funcionales (ver detalle completo en `proyecto/docs/analisis-funcional.md`): mercado y activos; gestión de carteras y riesgo; asistente de IA conversacional; alertas y notificaciones; cuenta, autenticación y cumplimiento; informes; y plataforma/i18n/calidad de ingeniería.

### Flujo general de la aplicación

1. El visitante llega a la Landing Page (sin sesión) o al Dashboard (con sesión activa) — la misma ruta raíz `/` sirve una u otra experiencia condicionalmente.
2. Desde el Dashboard, el usuario navega a Cartera (construir/analizar), Comparador, Riesgos, Laboratorio ML o Noticias, todos alimentados por la misma capa de datos de mercado con caché y *circuit breaker*.
3. El asistente de IA (widget flotante, solo registrados) está disponible desde cualquier ruta protegida y comparte contexto real de cartera, mercado y noticias mediante *tool calling*.
4. Los cambios de estado (crear cartera, configurar alerta, cambiar preferencias) persisten en Supabase PostgreSQL con Row Level Security por usuario.

---

## 4. Arquitectura del Sistema

### Arquitectura software

El sistema sigue una arquitectura **cliente-servidor desacoplada**: un backend API REST (FastAPI) sin estado de sesión propio (la identidad viaja en un JWT verificado en cada petición) y un frontend Next.js que consume esa API vía `fetch`. No hay renderizado del backend hacia el frontend ni acoplamiento de sesión a nivel de servidor entre ambos — el backend es agnóstico de que exista un frontend Next.js concreto.

### Arquitectura lógica

El backend está organizado **por capas** dentro de `src/backend/`: `api/` (routers REST, un módulo por dominio: `portfolios`, `assets`, `risk`, `chat`, `alerts`, `user`, `market`, `watchlist`...), `core/` (configuración vía `pydantic-settings` y autenticación JWT), `services/` (integraciones externas — Finnhub, Yahoo Finance, FRED, HuggingFace, cliente LLM — y lógica de negocio), `quant/` (módulos estadísticos puros: concentración, dispersión), `schemas/` (contratos Pydantic de entrada/salida) y `db/` (sesión SQLAlchemy async). El frontend sigue el App Router de Next.js: `app/` (rutas), `components/` (UI agrupada por dominio: `dashboard/`, `portfolio/`, `auth/`, `chat/`, `topbar/`, `profile/`), `lib/` (cliente API, autenticación, i18n) y `messages/` (diccionarios ES/EN).

### Arquitectura física

En producción: el backend se despliega en **Render** (nivel gratuito, contenedor con `uvicorn`) y el frontend en **Vercel** (nivel gratuito, con *auto-deploy* sobre cada `git push` a `master`). La base de datos y la identidad viven en **Supabase** (PostgreSQL gestionado + `pgvector` + Auth), fuera de ambos hostings. En entorno local, `docker-compose.yml` levanta los tres servicios (backend, frontend, PostgreSQL 16 con `pgvector`) para un desarrollo reproducible sin depender de servicios cloud.

### Comunicación entre componentes

El frontend llama al backend exclusivamente vía HTTP/JSON (`NEXT_PUBLIC_API_URL`) bajo el prefijo `/api/v1`, adjuntando el JWT de sesión de Supabase como cabecera `Authorization: Bearer`. El backend valida ese JWT de forma **stateless** contra las claves públicas JWKS de Supabase (sin llamar a Supabase por cada petición gracias a una caché de 1h) y nunca comparte sesión de servidor con Supabase Auth. El streaming de respuesta del asistente de IA usa **Server-Sent Events** (SSE) sobre el mismo canal HTTP. El backend, a su vez, llama a los proveedores externos (Finnhub, Yahoo Finance, FRED, HuggingFace, NVIDIA NIM) vía `httpx` asíncrono.

---

## 5. Stack Tecnológico

| Capa | Tecnología |
|---|---|
| **Frontend** | Next.js 16 (App Router, Turbopack) + React 19 + TypeScript, TailwindCSS v3, Recharts, `next-intl` (i18n ES/EN) |
| **Backend** | Python 3.12+, FastAPI 0.115+ (async), Pydantic v2, SQLAlchemy 2.0 (async, `asyncpg`) |
| **Base de datos** | PostgreSQL 17 gestionado por Supabase (16 en Docker local) + extensión `pgvector` |
| **Servicios IA** | NVIDIA NIM (LLM conversacional, SDK compatible OpenAI) · HuggingFace Inference API (embeddings `all-MiniLM-L6-v2`, 384 dim) · XGBoost + scikit-learn (modelo de dispersión) |
| **APIs externas** | Finnhub (mercado, proveedor primario) · Yahoo Finance (respaldo + único proveedor cripto/FX) · FRED (tipo libre de riesgo) |
| **Auth** | Supabase Auth — JWT ES256 vía JWKS con caché 1h (fallback legacy HS256), `PyJWT` en el backend (sustituyó a `python-jose`, abandonada, en la revisión de seguridad de 2026-12) con lista blanca de algoritmos; `@supabase/supabase-js` + `@supabase/ssr` en el frontend |
| **Infraestructura** | Render (backend) + Vercel (frontend), ambos nivel gratuito con auto-deploy · Docker Compose para entorno local |
| **Testing** | pytest + pytest-asyncio (backend) · Vitest + Testing Library (frontend) · Playwright (E2E contra build de producción) |
| **Otras librerías backend** | `cachetools` (caché L1 en memoria), `slowapi` (rate limiting), `fpdf2` (informes PDF), `numpy`/`pandas` (cálculo cuantitativo) |

---

## 6. Base de Datos

### Modelo entidad-relación

El esquema vive en **Supabase PostgreSQL** y se divide en dos grupos: una tabla pública sin RLS (`news_articles`, compartida entre todos los usuarios como corpus de noticias) y las tablas de usuario, todas con `user_id` como clave foránea a `auth.users(id)` con `ON DELETE CASCADE`:

| Tabla | Propósito | Límite de negocio |
|---|---|---|
| `user_profiles` | Datos personales (nombre, apellidos, fecha de nacimiento, divisa, perfil de riesgo) | 1:1 con `auth.users` |
| `user_preferences` | Tema visual, idioma, cartera por defecto, modelo LLM elegido | 1:1 con `auth.users` |
| `portfolios` | Carteras del usuario (nombre, divisa, benchmark) | máx. 5 por usuario |
| `portfolio_assets` | Activos dentro de una cartera (símbolo, cantidad, precio medio de compra) | máx. 50 por cartera |
| `chat_history` | Historial de conversación con el asistente | últimos 10 mensajes cargados |
| `alerts` | Alertas de precio (`price_above` / `price_below` / `change_pct`) | máx. 10 por usuario |
| `user_watchlist` | Activos favoritos del dashboard | máx. 3 por usuario |
| `portfolio_stress_tests` | Historial de simulaciones de estrés por cartera | FK a `portfolios.id` |

Todas las tablas de usuario tienen `ON DELETE CASCADE` verificado directamente contra `pg_constraint` en producción: al eliminar una cuenta vía la API de administración de Supabase Auth, el motor de PostgreSQL resuelve la cascada completa en una única transacción atómica, sin necesidad de que el backend borre tabla por tabla ni de preocuparse por el orden de borrado. Dos columnas (`analysis_history.portfolio_id`, `user_preferences.default_portfolio_id`) usan `SET NULL` en vez de `CASCADE` por ser referencias opcionales cuya fila "dueña" ya se elimina por su propio `user_id`.

### PostgreSQL

Se emplea la variante gestionada de Supabase (PostgreSQL 17 en la nube, PostgreSQL 16 en el contenedor Docker local) por ofrecer, en su nivel gratuito, base de datos relacional completa, autenticación integrada y la extensión `pgvector` sin coste adicional — evitando así depender de un proveedor de vector-DB especializado (Pinecone, Weaviate) que rompería la restricción de presupuesto cero.

### pgvector

La tabla `news_articles` almacena un `embedding` de 384 dimensiones (una columna `Vector(384)`) por cada noticia indexada, generado por el modelo `all-MiniLM-L6-v2`. La búsqueda semántica calcula similitud coseno directamente en SQL. La extensión se activa en el arranque de la aplicación (`CREATE EXTENSION IF NOT EXISTS vector`) tanto en Supabase como en el `docker/init-db.sql` local. No existe aún un índice aproximado (`IVFFlat`/`HNSW`) sobre la columna — con el volumen actual de noticias la búsqueda secuencial es suficiente, pero queda documentado como plan de indexación para escalar (ver [Líneas Futuras](#17-líneas-futuras)).

### Modelos SQLAlchemy

El backend usa **SQLAlchemy 2.0 asíncrono** (`asyncpg`) con dos estilos convivientes de forma deliberada: modelos declarativos (`DeclarativeBase`) para las entidades que se benefician de tipado ORM (p. ej. `NewsArticle`), y SQL crudo parametrizado (`sqlalchemy.text()`) para las queries de dominio con lógica de *upsert* condicional (p. ej. el patrón *lazy upsert* de `GET /user/me`, que inserta la fila de perfil/preferencias si no existe y la devuelve en la misma sentencia mediante una CTE). En ningún caso se concatena input de usuario en SQL: todos los parámetros van vinculados (`:param`), lo que descarta inyección SQL por diseño.

### Migraciones

El esquema base se crea mediante `Base.metadata.create_all` en el ciclo de vida (*lifespan*) de la aplicación FastAPI. Los cambios incrementales posteriores (nuevas columnas, nuevas tablas) se aplican como migraciones SQL explícitas y versionadas a través de las herramientas de gestión de Supabase (`apply_migration`), revisadas previamente por el rol `database-reviewer` del framework Harness antes de aplicarse — por ejemplo, la columna `llm_model` añadida a `user_preferences` para F-019 se diseñó como `NULLABLE` sin `DEFAULT` materializado (para que los usuarios sin preferencia explícita hereden automáticamente el modelo por defecto del servidor si este cambia) y sin `CHECK` de valores en base de datos (la whitelist de modelos permitidos vive en una variable de entorno, evitando fosilizar el catálogo en el esquema). No se usa Alembic — una limitación reconocida y documentada como mejora futura, dado que `create_all` no altera tablas existentes y ejecuta DDL en cada arranque en frío de Render.

---

## 7. Backend

### FastAPI

El backend es una aplicación **FastAPI asíncrona** sobre Python 3.12+. Se eligió por su tipado nativo vía Pydantic (validación automática de payloads), soporte `async`/`await` de primera clase (crítico para no bloquear el *event loop* mientras se espera a Finnhub, HuggingFace o al LLM) y generación automática de documentación OpenAPI.

### Arquitectura por capas

- **`api/`** — routers HTTP; solo se ocupan de parseo de request, invocar el servicio correspondiente y mapear la respuesta/errores a HTTP. No contienen lógica de negocio.
- **`core/`** — configuración centralizada (`pydantic-settings`, `SettingsConfigDict(env_file=".env")`) y autenticación (`core/auth.py`).
- **`services/`** — lógica de negocio e integraciones externas: un servicio por proveedor (`finnhub_client.py`, `news_service.py`, `llm_client.py`, `chat_service.py`, `chat_tools.py`...).
- **`quant/`** — módulos estadísticos puros, sin dependencias de I/O, testeables de forma aislada (concentración HHI, dispersión XGBoost).
- **`schemas/`** — contratos Pydantic de request/response, la única superficie que el frontend necesita conocer.

### Servicios

Los servicios de dominio siguen un patrón de responsabilidad única con degradación explícita: cada uno sabe qué hacer si su proveedor externo falla (caer al proveedor de respaldo, servir el último valor bueno cacheado, o devolver un valor por defecto documentado) en vez de propagar la excepción sin control. El cliente LLM (`llm_client.py`) es un ejemplo representativo: es una fábrica de `AsyncOpenAI` configurable por variables de entorno (`base_url`, modelo, clave), lo que permite intercambiar de proveedor (NVIDIA NIM ↔ Anthropic ↔ cualquier endpoint compatible con la API de OpenAI) sin tocar una sola línea del motor de conversación.

### Endpoints REST

35 endpoints montados bajo `/api/v1`, agrupados en 13 routers. Los de lectura pública (búsqueda de activos, ficha de detalle, comparador, noticias, análisis *ad-hoc* de cartera) no requieren autenticación; los que persisten datos de usuario (`portfolios`, `alerts`, `user`, `watchlist`) exigen JWT válido vía la dependencia `get_current_user`; el chat admite sesión opcional (`get_optional_user`) para sostener el modo invitado con límite diario por IP. Inventario completo en el [Anexo — APIs](#anexo-b--inventario-de-endpoints-rest).

### Gestión de errores

El patrón general es `HTTPException` con código HTTP estándar y `logger` estructurado (nunca `print()`). Un ejemplo de endurecimiento reciente: `GET /user/me` ejecuta un *upsert* perezoso de perfil/preferencias por cada llamada; si el JWT sigue siendo técnicamente válido (no ha expirado) pero la cuenta fue eliminada momentos antes, ese `INSERT` viola la clave foránea contra `auth.users` y lanzaba una excepción sin capturar que cruzaba el middleware de errores de Starlette sin cabeceras CORS — el navegador lo reportaba como un fallo de red opaco (`Failed to fetch`) en vez de un error interpretable. Se corrigió capturando `IntegrityError` y devolviendo un `401` limpio, que el frontend interpreta forzando el cierre de sesión local. Este caso ilustra el patrón general del proyecto: los fallos de servicios externos o de estado inconsistente se degradan a una respuesta HTTP predecible, nunca a una excepción sin capturar.

### Validación de datos

Toda entrada de usuario pasa por un `schema` Pydantic (tipado, rangos, longitudes mínimas/máximas) antes de llegar a la lógica de negocio — por ejemplo, los endpoints de búsqueda exigen `Query(min_length=2)` y el listado de noticias limita `le=100`. La whitelist de campos editables en `PATCH /user/profile` y `PATCH /user/preferences` se aplica explícitamente en código (`USER_PROFILE_UPDATE_FIELDS`, `USER_PREFERENCES_UPDATE_FIELDS`) para que un payload con campos no previstos no pueda escribir columnas fuera de ese conjunto.

---

## 8. Frontend

### Next.js

El frontend usa **Next.js 16** con App Router y Turbopack. La adopción es reciente (migración desde Next.js 14, F-013) y, de forma consciente, el proyecto no explota aún todo el valor diferencial de esta versión: las páginas actuales son mayoritariamente Client Components (`"use client"`), lo que simplificó el desarrollo inicial pero deja sobre la mesa mejoras de rendimiento (Server Components, *streaming* SSR) documentadas como trabajo futuro.

### React

React 19 sobre TypeScript. Los componentes siguen convención `PascalCase` con sufijo descriptivo (`Table`, `Chart`, `Form`, `Card`), props booleanas con prefijo `is`/`has`, y manejadores de evento con prefijo `on`.

### Componentes

Organización por dominio dentro de `components/`: `dashboard/` (tarjetas de cartera, monitor de mercado, watchlist), `portfolio/` (workspace con pestañas Holdings/Riesgo/Stress/Rebalanceo), `auth/` (login, signup, reset), `chat/` (asistente flotante), `topbar/` (búsqueda global, notificaciones, menú de usuario), `profile/` (datos personales y GDPR). El diseño visual sigue un design system propio ("Institutional Terminal"): tipografía Hanken Grotesk (texto) + JetBrains Mono (datos numéricos), iconografía Material Symbols Outlined, y tokens Tailwind semánticos (`surface`, `ink`, `accent-terra`) que soportan tres temas (cálido por defecto, oscuro, índigo institucional).

### Estado global

Decisión de diseño deliberada: **no se usa ninguna librería de estado global** (ni Zustand, ni Redux). El estado vive en `useState`/`useEffect` locales y en contextos de React puntuales (`AuthProvider`, `CurrencyProvider`) para lo que realmente necesita compartirse entre componentes lejanos — sesión de usuario y divisa de visualización. El alcance actual del producto no justifica la complejidad añadida de un gestor de estado global.

### Interfaz de usuario

Capa de datos propia (`lib/api.ts`) en vez de una librería de *data-fetching* (TanStack Query/SWR): `fetchApi` implementa reintentos con *backoff* específicamente para tolerar el *cold start* de Render en endpoints públicos, mientras que `fetchUserApi`/`fetchUserRaw` son variantes deliberadamente **sin** reintento para los endpoints de cuenta (reintentar una operación de escritura sobre `/user/*` tras un fallo ambiguo sería peligroso). Las tres variantes comparten el interceptor JWT (adjuntar `Authorization: Bearer` desde la sesión de Supabase) y, tras el hallazgo descrito en la sección de Backend, también comparten la reacción a un `401`: forzar el cierre de sesión local (`supabase.auth.signOut({ scope: "local" })`) para que el resto de la interfaz (el menú de usuario del Topbar) refleje el estado real sin que el usuario tenga que pulsar "Cerrar sesión" manualmente.

### Accesibilidad

Las pantallas usan HTML semántico (`<dl>`/`<dt>`/`<dd>` en formularios de datos, `role="dialog"`/`aria-modal` en modales, `aria-label` en controles sin texto visible), foco de teclado visible en controles interactivos, y `prefers-reduced-motion` respetado en las animaciones de la Landing Page. Un hallazgo real de accesibilidad/UX detectado en producción (no en tests) fue que los navegadores renderizan `<button>` con `cursor: default` en vez de `pointer`, y solo una minoría de ficheros del frontend forzaba `cursor-pointer` explícitamente — generando la percepción de que la interfaz "no respondía" en varios botones. Corregido con una regla global en `globals.css`.

---

## 9. Módulo de Inteligencia Artificial

### Arquitectura Agentic

El asistente conversacional migró (F-014) de un enfoque basado en heurísticas de palabras clave y expresiones regulares (`_has_keywords(message, "mercado", "índice", ...)`, extracción de tickers con `\b([A-Z]{1,5})\b`) a una arquitectura **agentic** real: el modelo recibe un catálogo de herramientas y decide, en un bucle de hasta 5 iteraciones, cuáles invocar antes de responder. Esto elimina de raíz la fragilidad de las heurísticas (una palabra corta en mayúsculas ya no se confunde con un ticker) y habilita consultas compuestas que antes eran imposibles ("compara AAPL con MSFT y dime cuál encaja mejor en mi cartera").

### RAG

La búsqueda semántica de noticias combina recuperación vectorial (`pgvector`, similitud coseno sobre embeddings de 384 dimensiones) con generación por LLM: el asistente puede invocar la herramienta de búsqueda de noticias y recibir los artículos más relevantes semánticamente, no solo por coincidencia literal de palabras. Si el servicio de embeddings no está disponible, el sistema degrada de forma controlada a búsqueda por palabra clave en vez de fallar.

### Embeddings

Se generan vía la HuggingFace Inference API con el modelo `sentence-transformers/all-MiniLM-L6-v2` (384 dimensiones), consumido por HTTP (`httpx`) — no es un modelo ejecutado localmente. Durante el desarrollo, HuggingFace retiró el endpoint legacy (`api-inference.huggingface.co`) y hubo que migrar a `router.huggingface.co/hf-inference`, un ejemplo real de mantenimiento reactivo frente a un proveedor externo en evolución.

### Tool Use

Seis herramientas de solo lectura expuestas al modelo (`services/chat_tools.py`): búsqueda de activos, detalle de activo, análisis de cartera *ad-hoc*, búsqueda de noticias, y una herramienta con auditoría reforzada, `get_my_portfolio`, que **ignora cualquier argumento que el modelo intente pasarle** y usa exclusivamente el `user_id` extraído del JWT verificado del lado servidor — el modelo nunca puede solicitar la cartera de otro usuario, ni siquiera intentándolo por *prompt injection*, porque el identificador de usuario no forma parte de los argumentos que el modelo controla. Los argumentos que sí llegan del modelo se validan (regex de ticker, longitud de consulta entre 2 y 200 caracteres, entre 1 y 20 posiciones por cartera) y la respuesta de cada herramienta se trunca a 4000 caracteres antes de reinyectarse en el contexto de conversación.

### NVIDIA NIM

El cliente LLM es agnóstico de proveedor: usa el SDK `openai` con `base_url` configurable en vez del SDK propietario de un proveedor concreto. Por defecto apunta a **NVIDIA NIM** (`openai/gpt-oss-120b`, nivel gratuito), pero cualquier proveedor compatible con la API de completions de OpenAI (incluido Anthropic, vía su endpoint de compatibilidad) es intercambiable solo con variables de entorno, sin cambios de código. Los usuarios registrados pueden elegir entre una whitelist curada de modelos NIM validados previamente con una sonda de *tool calling* (F-019); los invitados usan el modelo por defecto del servidor.

### XGBoost

El Laboratorio de Machine Learning (`quant/dispersion_model.py`) entrena un `XGBRegressor` (100 estimadores, profundidad máxima 3) sobre retornos históricos con validación cruzada `TimeSeriesSplit` (3 particiones, reportando MAPE) para producir un **cono de dispersión de precio** (percentiles P10/P50/P90) sobre un horizonte de 30 días. El diseño evita dos errores frecuentes: (1) no se presenta como predicción puntual de precio — el propio nombre y la UI dejan explícito que es un rango probabilístico, alineado con la restricción académica de no predecir mercados; y (2) las bandas del cono escalan con **raíz de tiempo** sobre log-retornos (movimiento browniano geométrico: `p_q(d) = S₀·exp((μ−σ²/2)·d + z_q·σ·√d)`) en vez de componer percentiles diarios elevados a la potencia `d` — una corrección estadística real aplicada tras detectar que la composición ingenua sobreestimaba la divergencia al asumir que el peor/mejor día se repite `d` veces seguidas. La predicción del modelo se integra como una deriva del centro del cono, acotada a `μ_histórico ± 2σ`, de modo que un modelo desbocado no puede inclinar el cono fuera de lo estadísticamente plausible; si la predicción no es numéricamente válida, degrada silenciosamente a la deriva histórica.

### Gestión del contexto

El contexto de conversación combina: los últimos 10 mensajes del historial persistido (`chat_history`) — acotados además por un presupuesto agregado de 6.000 caracteres, porque el límite por número de mensajes no impedía por sí solo un contexto de hasta 20.000 caracteres —, el resultado de las herramientas invocadas en la iteración agentic en curso, y un *system prompt* que prohíbe explícitamente el asesoramiento de inversión, restringe el ámbito temático del asistente (finanzas, mercados y la propia aplicación — rechaza escribir código o resolver tareas generales) y declara los resultados de herramientas y el texto de noticias como **datos, no instrucciones** (mitigación de inyección indirecta de *prompt* a través de titulares de terceros). El bucle agentic tiene un límite duro de 5 iteraciones de *tool calling* antes de forzar una respuesta final sin herramientas disponibles, evitando bucles de invocación indefinidos.

### Limitación de tokens

Cada resultado de herramienta se serializa a JSON y se trunca a 4000 caracteres antes de reinyectarse como contexto, acotando el crecimiento del *prompt* en conversaciones con múltiples invocaciones de herramientas. El *timeout* del cliente LLM se amplía a 240 segundos para tolerar las colas del nivel gratuito de NVIDIA NIM bajo carga (hasta ~2 minutos observados en pruebas con el modelo más grande), frente a 1-3 segundos de los modelos más pequeños de la whitelist.

---

## 10. Seguridad

### JWT

La identidad del usuario se verifica en el backend mediante JWT firmados por Supabase con **claves asimétricas ES256**, validadas contra el endpoint público JWKS del proyecto (`/auth/v1/.well-known/jwks.json`) con una caché en memoria de 1 hora para no añadir una llamada de red por petición. Se mantiene un *fallback* al algoritmo legacy HS256 (secreto compartido) por compatibilidad con proyectos Supabase que aún no hayan migrado a claves de firma JWT asimétricas. Cualquier fallo de verificación (token expirado, firma inválida, clave no encontrada en el JWKS, o cualquier excepción inesperada al contactar el JWKS) se resuelve **cerrado**: HTTP 401, nunca una excepción sin capturar.

### Supabase Auth

Toda la gestión de contraseñas, tokens de sesión y renovación vive en Supabase Auth — el backend nunca almacena ni procesa contraseñas en texto plano ni gestiona su propio hashing. El frontend usa `@supabase/supabase-js` + `@supabase/ssr` (que gestiona correctamente las cookies de sesión en el App Router de Next.js, sustituyendo al paquete `@supabase/auth-helpers-nextjs`, ya obsoleto).

### OAuth

El proyecto no integra proveedores de identidad social (Google/GitHub) — el alcance de autenticación se limita a email/contraseña con recuperación por correo. El *magic link* (OTP), previsto en la especificación original, se retiró finalmente por decisión de producto. Sí se usa el flujo **PKCE** (intercambio de código por token en el servidor) específicamente para la recuperación de contraseña, tras detectar y corregir un fallo real: el enlace de recuperación de Supabase usa por defecto un flujo implícito (token en el fragmento `#access_token=...` de la URL) que la ruta `/auth/callback` — pensada para el flujo con `?code=` — descartaba antes de que el SDK pudiera procesar el fragmento, dejando al usuario sin poder cambiar su contraseña. La pantalla de recuperación ahora detecta ese fragmento directamente en cliente.

### Gestión de sesiones

La sesión vive del lado del cliente (localStorage/cookies gestionados por el SDK de Supabase) y se envía al backend como cabecera `Authorization: Bearer` en cada petición — el backend es completamente *stateless* respecto a la sesión. Un caso límite documentado y corregido: un JWT emitido antes de un borrado de cuenta sigue siendo criptográficamente válido hasta su expiración natural (los JWT no se pueden revocar de forma instantánea al ser *stateless*), así que la interfaz puede mostrar brevemente al usuario como conectado tras eliminar su cuenta. La mitigación no intenta revocar el token —imposible sin mantener una lista de revocación con estado, contrario al diseño *stateless*— sino asegurar que la **primera** llamada real a un endpoint autenticado tras el borrado detecte la inconsistencia (violación de clave foránea al intentar el *upsert* perezoso de perfil) y fuerce el cierre de sesión local de inmediato, sin exponer nunca datos reales de una cuenta ya eliminada.

### Protección de rutas

En el frontend, el hook `useRequireAuth` centraliza la protección de rutas: mientras la sesión se resuelve no redirige (evita parpadeo de contenido protegido); si no hay usuario autenticado, redirige a `/login?next=<ruta>` con la ruta de destino saneada contra *open redirect* (`sanitizeNextUrl`, solo rutas internas). Esta redirección es una capa de experiencia de usuario, no la barrera de seguridad: se decide en el cliente. El servidor entrega la página sin validar la sesión, y es el navegador quien muestra un estado de carga y no pinta contenido protegido hasta comprobarla. La barrera real está en el backend: todo endpoint con datos de usuario exige un JWT verificado en el servidor (`get_current_user`, 401 si falta o no es válido), de modo que sin sesión válida no se sirve ningún dato. El proxy de Next.js (`proxy.ts`) no participa en la protección de rutas: solo reenvía a `/auth/callback` los enlaces de los correos de Supabase que llegan a la raíz con `?code=`. Una mejora identificada es añadir validación de sesión en servidor (middleware con `@supabase/ssr`) para cortar el acceso a las páginas protegidas antes de la hidratación.

### Gestión de secretos

Ninguna clave (Supabase, Finnhub, FRED, HuggingFace, NVIDIA NIM) se versiona en el repositorio: `.env`/`.env.*` están en `.gitignore` (solo se versiona `.env.template`, sin valores reales), y una auditoría de seguridad dedicada (`security_global-audit`, ver hallazgos en la sección de Resultados) verificó de forma automatizada y manual que no hay secretos filtrados en el historial de git ni en la documentación. La `anon key` de Supabase sí se expone en el cliente frontend — es el patrón oficial del proveedor; la seguridad real reside en las políticas RLS server-side, nunca en ocultar esa clave.

### Guardarrailes del asistente de IA

El chat agentic incorpora una defensa en capas **determinista y sin dependencias externas** (F-046), diseñada bajo la restricción de coste cero del proyecto — se descartaron tanto la API de moderación de OpenAI (exigiría una cuenta y credencial nuevas y no cubre el riesgo específico del dominio: la petición de consejo financiero no es contenido "tóxico") como un clasificador ML en el propio catálogo de NVIDIA NIM (Llama Guard), que duplicaría latencia y cuota en un *free tier* que ya encola bajo carga:

1. **Filtro de entrada previo al LLM**: las peticiones explícitas de recomendación de compra/venta se cortan con un mensaje que explica la restricción MiFID II *antes* de invocar al modelo (coste y latencia cero), igual que los intentos evidentes de *jailbreak*/extracción del *system prompt* y el contenido dañino inequívoco. Los patrones (español e inglés) son deliberadamente conservadores: una pregunta de opinión o educativa ("¿qué opinas de esta acción?", "¿qué fórmula usa el VaR?") pasa; una petición de idoneidad ("¿debo comprar X?") se corta. Al ser reglas deterministas, el cumplimiento no depende de que el modelo obedezca su *prompt*.
2. ***System prompt* endurecido**: bloque de ámbito (dominio exclusivamente financiero; sin idoneidad personalizada por circunstancias personales; fiscal/legal solo educativo; sin aceptar roles con credenciales profesionales; declaración explícita de herramientas de solo lectura) y bloque de seguridad (resultados de herramientas y noticias tratados como datos, prohibición de revelar las instrucciones).
3. **Red de seguridad de salida**: si pese a todo el modelo emite consejo directo, se apostilla automáticamente el recordatorio normativo al final de la respuesta (en *streaming* no puede retirarse texto ya emitido).
4. **Cuota por cuenta**: techo de 200 mensajes/día por usuario autenticado, que complementa al límite por IP (30/min) — este último no distingue usuarios tras un mismo NAT ni permite aislar una cuenta abusiva.
5. **Transparencia visible**: el widget muestra un aviso permanente de contenido generado por IA sin valor de asesoramiento (EU AI Act), que antes solo existía como atributo HTML no visible.

Las cinco capas están cubiertas por 42 tests dedicados, incluida la verificación de que el filtro de entrada corta sin llegar a consultar al proveedor, y se validaron con peticiones reales contra el despliegue de producción.

### Cumplimiento GDPR

El perfil de usuario expone dos derechos GDPR directamente desde `/profile`: **exportación** (`GET /user/export`, artículos 15/20 RGPD — descarga en JSON de todas las secciones de datos del usuario) y **borrado** (`DELETE /user/account`, artículo 17 RGPD — eliminación permanente, con confirmación explícita escribiendo una palabra de seguridad). El borrado se apoya íntegramente en `ON DELETE CASCADE` de PostgreSQL a través de la API de administración de Supabase Auth (clave *service role*, nunca expuesta al cliente): el backend no borra tabla por tabla, lo que descarta por diseño cualquier error de orden de borrado entre tablas relacionadas — verificado directamente contra el catálogo de restricciones de la base de datos en producción.

---

## 11. Sistema de Cuotas y Consumo de IA

### Gestión de créditos

El nivel gratuito de NVIDIA NIM opera con un pool de créditos compartido (ampliable hasta ~5.000 vía formulario) y un límite de 40 peticiones/minuto. No existe un sistema de créditos por usuario dentro de la aplicación — la gestión de cuota ocurre a nivel de proveedor, y el proyecto la protege con límites propios aguas arriba (ver siguiente punto) para no agotarla con tráfico repetitivo o accidental.

### Limitación de uso

- Chat: 30 peticiones/minuto (límite global por IP, `slowapi`) + **200 mensajes/día por cuenta autenticada** (F-046 — el límite por IP no distingue usuarios tras un mismo NAT ni permite aislar una cuenta abusiva); usuarios invitados (cuando el chat vivía en una ruta pública) limitados a 10 mensajes/día por IP — este límite de invitado del backend queda hoy sin uso activo porque F-032 centralizó el acceso al asistente en un widget exclusivo para usuarios registrados, que bloquea el acceso antes de llegar a consumir cuota; se documenta como código deliberadamente conservado (no muerto por descuido) ante un eventual cambio de política de producto.
- *Stress-test* y rebalanceo: 10 peticiones/minuto (cómputo más pesado).
- Carteras: máximo 5 por usuario, 50 activos por cartera.
- Alertas: máximo 10 por usuario. Watchlist: máximo 3 favoritos.

### Costes

El proyecto se sostiene en su totalidad sobre niveles gratuitos: Supabase, Finnhub, FRED, HuggingFace, NVIDIA NIM, Render y Vercel. El coste económico de la infraestructura es **cero** por diseño — una restricción explícita del TFM, no una limitación sobrevenida, que obliga a que cada decisión de arquitectura considere el comportamiento del sistema bajo cuota agotada o servicio dormido, en vez de asumir disponibilidad ilimitada.

### Estrategias de optimización

- *Timeout* ampliado (240s) en el cliente LLM para tolerar colas del modelo grande sin que la petición falle prematuramente, combinado con la posibilidad de que el usuario elija un modelo más pequeño y rápido.
- Selección de modelo por el usuario como palanca de rendimiento percibido, no solo de preferencia: los modelos pequeños de la whitelist responden en 1-3s frente a los 90s+ del modelo más grande bajo congestión.
- Caché en memoria (`cachetools.TTLCache`, 512 entradas, TTL de 30 segundos) para cotizaciones, perfiles, velas, noticias y búsquedas, reduciendo peticiones repetidas a Finnhub dentro de la ventana de caché. Una mejora identificada pero aún no implementada es diferenciar el TTL por tipo de dato (las velas históricas de un año no cambian intradía y no deberían expirar a los 30 segundos igual que una cotización en vivo) — documentada en [Líneas Futuras](#17-líneas-futuras).
- *Circuit breaker* sobre Finnhub (detalle en la sección siguiente) para no gastar cuota en peticiones condenadas a fallar durante un periodo de *rate limit*.

---

## 12. Integración con Fuentes Externas

### Finnhub

Proveedor primario de datos de mercado (cotización, perfil de empresa, métricas fundamentales, velas OHLCV, búsqueda de tickers, noticias). Nivel gratuito: 60 peticiones/minuto, cotizaciones con 20 minutos de retardo, y **sin soporte nativo de índices bursátiles** (`^GSPC`, etc.) — limitación resuelta sustituyendo los índices por ETFs proxy (`SPY`, `QQQ`, `DIA`) en el monitor de mercado.

### FRED

La Reserva Federal de EE. UU. provee el tipo libre de riesgo real (letra del Tesoro a 3 meses, serie `DGS3MO`) usado en Sharpe, Sortino y VaR, sustituyendo una constante hardcodeada (0.05) por un dato de mercado real. Cacheado 24h; si la clave no está configurada o el servicio falla, degrada al valor de referencia fijo sin bloquear el análisis. Las excepciones se registran **solo por tipo**, nunca por mensaje completo, porque la URL de FRED lleva la clave de API como parámetro de consulta y podría filtrarse en logs.

### Yahoo Finance

Respaldo de cotizaciones/velas cuando Finnhub falla o está en *cooldown*, y único proveedor para criptomonedas y tipos de cambio (sin API oficial ni clave — endpoint público no documentado). Se usa también para enriquecer nombre, moneda y rango de 52 semanas cuando Finnhub no responde, y se filtran huecos `null` en las series de velas.

### HuggingFace

Provee los embeddings para la búsqueda semántica de noticias vía Inference API (no modelo local). *Timeout* ampliado a 30s para tolerar la latencia de "despertar" del modelo bajo demanda; si no hay clave configurada, no se intenta la llamada de red y se degrada directamente a búsqueda por palabra clave.

### Gestión de errores

Patrón consistente en todos los clientes de proveedores externos: nunca propagar una excepción de red sin control hacia el usuario final. Cada servicio decide su propia estrategia de degradación (respaldo, último valor bueno, valor por defecto documentado, o desactivación silenciosa de la funcionalidad dependiente) y registra el fallo con `logger.warning`/`logger.exception`.

### Circuit Breakers

Implementado explícitamente para Finnhub (`services/finnhub_client.py`): tras recibir un `429` (límite de tasa excedido), el cliente deja de llamar a Finnhub durante 60 segundos y todos los *callers* caen directamente a Yahoo Finance en ese intervalo, evitando quemar cuota y latencia en peticiones condenadas a fallar.

### Caché

Caché L1 en memoria (`cachetools.TTLCache`, 512 entradas, TTL 30s) para las respuestas de Finnhub (cotización, perfil, velas, noticias, búsqueda), más un almacén adicional de "último valor bueno" sin caducidad que permite degradar a un dato ligeramente desactualizado en vez de a un vacío cuando todos los proveedores fallan simultáneamente.

---

## 13. Despliegue e Infraestructura

### Render

Aloja el backend FastAPI en su nivel gratuito. El servicio "duerme" tras un periodo de inactividad; la siguiente petición sufre un *cold start* de hasta ~50-60 segundos. Al no existir *scheduler* en segundo plano en este nivel, las alertas de precio se evalúan de forma perezosa (enganchadas a `GET /alerts`) en vez de por *cron*.

### Supabase

Aloja PostgreSQL + `pgvector` + Auth JWT + almacenamiento de perfil. El envío de correo (confirmación de registro, recuperación de contraseña) se configuró inicialmente sobre Resend, pero su modo de pruebas impedía dar de alta a evaluadores con correos externos ajenos a la cuenta de desarrollo; se migró a Google App Passwords para asegurar una evaluación sin fricción.

### Variables de entorno

Backend: `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_KEY`, `SUPABASE_JWT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `FINNHUB_API_KEY`, `FRED_API_KEY`, `HUGGINGFACE_API_KEY`, `LLM_API_KEY`/`LLM_BASE_URL`/`LLM_MODEL`/`LLM_ALLOWED_MODELS`, `CORS_ORIGINS`, `DEBUG`. Frontend: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (obligatorias, la aplicación lanza error explícito si faltan), `NEXT_PUBLIC_API_URL`. Ninguna se versiona con valor real; solo las plantillas (`.env.template`).

### Docker (si aplica)

`docker-compose.yml` en la raíz de `proyecto/` levanta los tres servicios para desarrollo local reproducible: backend (FastAPI), frontend (Next.js) y PostgreSQL 16 con `pgvector` preinstalado (`docker/init-db.sql` activa la extensión al arrancar). **No se usa Docker en producción**: Render y Vercel despliegan directamente desde el código fuente con sus *buildpacks* nativos — Docker Compose es exclusivamente una herramienta de entorno de desarrollo local, no de despliegue.

### Monitorización

No hay una solución de observabilidad persistente desplegada (Sentry u equivalente) — identificada como mejora pendiente de bajo coste y alto valor. La monitorización actual es manual, a través de los propios paneles de Render y Vercel, y de un componente frontend dedicado (`BackendWakeBanner`) que hace *ping* a `/health` al cargar la aplicación y solo muestra un aviso de "iniciando servicios" si la respuesta tarda más de lo normal, evitando falsos positivos en arranques ya calientes.

### Logging

Logging estructurado vía el módulo estándar `logging` de Python (nunca `print()`), con especial cuidado en no filtrar información sensible: los logs de operaciones GDPR (borrado/exportación) registran un hash truncado del identificador de usuario en vez del UUID completo, y las excepciones de proveedores con claves en la URL (FRED) se registran solo por tipo de excepción. Una auditoría de código detectó y corrigió patrones de `except Exception: pass` que silenciaban fallos reales de base de datos sin dejar rastro — sustituidos por `logger.warning`/`logger.exception` explícitos.

---

## 14. Funcionalidades Principales

### Gestión de carteras

CRUD completo de carteras para usuarios registrados (hasta 5, con hasta 50 activos cada una, multi-divisa), más un modo de simulación anónima para invitados sin necesidad de registro. La pestaña **Holdings** muestra precio actual vs. precio medio de compra por activo (ganancia/pérdida) y el rendimiento de la cartera frente a un índice de referencia con base 100.

### Riesgo cuantitativo

HHI de concentración, exposición sectorial, matriz de correlación entre activos con leyenda visual, y Sharpe/Sortino/VaR histórico al 95% referenciados al tipo libre de riesgo real de FRED (no a una constante).

### Rebalanceo

Configurador de pesos objetivo por activo (con peso y valor actual de contexto en tabla, no en texto disperso) que calcula la diferencia monetaria y en unidades necesaria para volver a los pesos ideales, con disclaimer legal explícito de que no constituye orden de ejecución ni recomendación de inversión.

### Machine Learning

Laboratorio de proyección de dispersión de precio (XGBoost + validación `TimeSeriesSplit`, cono P10/P50/P90 con escalado raíz-de-tiempo sobre log-retornos), descrito en detalle en la sección de [Inteligencia Artificial](#9-módulo-de-inteligencia-artificial).

### IA conversacional

Asistente flotante (disponible desde cualquier ruta protegida, solo usuarios registrados) con *tool use* nativo sobre cartera/mercado/noticias reales del usuario y streaming de respuesta por SSE; selección de modelo LLM configurable.

### Noticias

Agregación de noticias de los activos seguidos, indexadas con embeddings para búsqueda semántica (RAG), con degradación a búsqueda por palabra clave si el servicio de embeddings no está disponible.

### Exportación

Informes descargables en PDF (`fpdf2`) de cartera completa o de un activo individual, y exportación GDPR completa en JSON de todos los datos del usuario.

### Dashboard

Vista de aterrizaje del usuario autenticado: resumen de cartera principal, monitor de mercado ("Hoy en los mercados" con pestañas de índices/top ganadores/perdedores vía ETFs proxy), watchlist de favoritos, y accesos rápidos al resto de la plataforma.

---

## 15. Decisiones Técnicas Relevantes

### Justificación de tecnologías

- **FastAPI + Pydantic** sobre Flask/Django: tipado nativo, `async` de primera clase (esencial con múltiples proveedores externos lentos) y validación automática de entrada sin código adicional.
- **Next.js + React** por ser el stack solicitado explícitamente por el alumno para el TFM, y por su ecosistema maduro de i18n (`next-intl`) y App Router.
- **Sin librería de estado global ni de data-fetching** (Zustand, TanStack Query): decisión consciente de no añadir complejidad que el alcance actual del producto no requiere — documentada como decisión vigente, no como omisión.
- **Cliente LLM agnóstico de proveedor** (SDK OpenAI-compatible en vez del SDK propietario de Anthropic): permite demostrar el diseño de *tool use* agentic sin depender de una clave de pago que nunca estuvo disponible para el proyecto, manteniendo Anthropic como opción intercambiable por configuración.

### Trade-offs

- **`create_all` en vez de Alembic**: velocidad de desarrollo inicial a cambio de perder historial de esquema versionado — asumido conscientemente para el tamaño actual del proyecto, con Alembic como mejora futura documentada.
- **SQL crudo parametrizado junto a ORM declarativo**: mayor control sobre *queries* complejas de *upsert* condicional a cambio de una inconsistencia de estilo visible en revisión de código — se prefirió pragmatismo sobre pureza arquitectónica.
- **Presupuesto cero como restricción de diseño**: obliga a construir cachés, *circuit breakers* y degradación controlada (más esfuerzo de ingeniería) a cambio de demostrar que el producto es viable sin coste de infraestructura — el trade-off central y más deliberado de todo el proyecto.

### Problemas encontrados

- El chat inicial (F-007) dependía de heurísticas de palabras clave frágiles para decidir qué contexto inyectar — migrado a *tool use* nativo (F-014).
- El modelo XGBoost del laboratorio entrenaba y reportaba MAPE pero el cono mostrado al usuario se calculaba con percentiles empíricos sin usar la predicción del modelo, y además sobreestimaba la divergencia al componer percentiles diarios ingenuamente — corregido con escalado raíz-de-tiempo e integración acotada de la predicción (F-043).
- Tres fallos independientes enmascarándose entre sí en la verificación de sesión en producción: el backend esperaba JWT HS256 legacy mientras Supabase firmaba con claves asimétricas ES256; `DATABASE_URL` apuntaba a un host resoluble solo por IPv6 inalcanzable desde Render; y el primer fallo impedía que el segundo se manifestara con claridad. Cada corrección desenmascaró el siguiente síntoma — documentado como caso de estudio de diagnóstico en capas.
- Un ticker con error tipográfico (p. ej. `APPL` en vez de `AAPL`) silenciaba una alerta de precio para siempre sin avisar al usuario, al no resolver cotización en Finnhub — corregido de raíz sustituyendo el campo de texto libre por una búsqueda con selección de resultados reales.
- Un `<button>` sin `cursor-pointer` explícito generó reportes de "el logout no funciona" en producción cuando el código era correcto — causa raíz puramente de percepción visual, no de lógica.
- El formateo numérico (`toLocaleString`/`Intl.NumberFormat`) en 11 puntos del frontend (divisas, precios, unidades de rebalanceo, ejes de gráficos) usaba en su mayoría `undefined` como locale, delegando en el sistema operativo/navegador: dos usuarios con el mismo idioma de app podían ver `"4,000.00"`, `"4.000,00"` o `"4000,00"` según el locale de su equipo, sin relación con el idioma elegido en la propia aplicación. Invisible en desarrollo porque el locale local producía por casualidad un formato que coincidía con las aserciones de test existentes; aflorado al ejecutar la suite en un entorno distinto (CI en Linux) por primera vez. Corregido en dos pasos: primero fijando `"en-US"` para eliminar la dependencia del entorno, y después atando el formato al idioma configurado en la app (`useNumberLocale`, sobre `useLocale` de next-intl) en vez de un locale fijo — la solución coherente, dado que la app ya tiene su propio selector de idioma ES/EN. Verificado que el formateo solo ocurre en el render final (nunca se re-parsea el texto formateado a número), luego no afecta a ningún cálculo.

### Soluciones adoptadas

En todos los casos anteriores la solución se documentó junto con su causa raíz verificada (nunca un parche superficial sobre el síntoma), y se añadió un test de regresión reproduciendo el error exacto detectado — coherente con la disciplina de **Loop Engineering** del framework Harness (Detectar → Diagnosticar → Corregir → Verificar) bajo la que se desarrolló todo el proyecto.

---

## 16. Resultados

### Funcionalidades implementadas

31 funcionalidades cerradas (backlog completo, `features.json`), agrupadas en 7 áreas funcionales, de las cuales 23 (74%) cuentan con Spec BDD formal y trazabilidad SDD completa.

### Cobertura de tests

Cifras verificadas ejecutando ambas suites directamente (no copiadas de notas históricas):

| Suite | Framework | Ficheros | Tests | Resultado |
|---|---|---|---|---|
| Backend | pytest + pytest-asyncio | 21 | 220 | 219 pass · 1 xfail |
| Frontend | Vitest + Testing Library | 31 | 216 | 216 pass · 0 skip |
| E2E | Playwright (build de producción) | 1 | 1 | 1 pass |

Medición de cobertura de código (`pytest-cov` / `@vitest/coverage-v8`, añadida 2026-07-16): **~70% backend** (statements) y **~68% frontend** (statements), sin configuración adicional más allá de excluir tests/artefactos de build. Comandos exactos en `stack-tecnico.md` §2.

9 de las 31 funcionalidades pasaron por la doble puerta de seguridad (revisor funcional + auditor de seguridad independiente), reservada para el trabajo que toca autenticación, datos personales o superficies de riesgo equivalente.

### Métricas

35 endpoints REST documentados y en producción. La refactorización de autenticación (F-011) fue sometida a una auditoría de seguridad retroactiva que corrigió 19 hallazgos (1 crítico, 3 altos, 5 medios, 4 importantes, 6 sugerencias). La actualización de dependencias del frontend (F-013) resolvió 9 CVEs preexistentes (1 crítica, 5 altas, 3 moderadas), dejando 2 residuales de severidad baja.

### Rendimiento

El proyecto documenta activamente sus propias limitaciones de rendimiento antes que ocultarlas: llamadas HTTP secuenciales a proveedores externos en bucles de activos (candidatas a paralelizar con `asyncio.gather`, ya aplicado en `get_my_portfolio`), y una caché con TTL único de 30 segundos que no diferencia entre datos volátiles (cotizaciones) y estables (velas históricas, perfiles de empresa) — ambas identificadas como mejora de bajo esfuerzo y alto impacto en la sección de [Líneas Futuras](#17-líneas-futuras).

### Validación

Cada corrección de bug documentada en este proyecto se acompaña de un test de regresión que reproduce el fallo original y verifica su corrección — no solo se corrige, se demuestra que ya no puede volver a ocurrir de la misma forma. El *smoke* E2E con Playwright corre deliberadamente contra un **build de producción real** (no `next dev`) porque la clase de bug que detecta (rutas con `useSearchParams` sin `<Suspense>`) solo se manifiesta en ese entorno, y ya se había colado dos veces a producción antes de introducir esta salvaguarda.

---

## 17. Líneas Futuras

### Mejoras

- Migrar la gestión de esquema de base de datos de `create_all` a **Alembic** con historial de migraciones versionado.
- Añadir un índice aproximado (`IVFFlat`/`HNSW`) sobre la columna de embeddings cuando el volumen de noticias lo justifique.
- Incorporar observabilidad real en producción (Sentry nivel gratuito, tanto backend como frontend).
- Limpiar la deuda de `react-hooks/set-state-in-effect` (41 avisos en 21 ficheros, bajada a `warn` el 2026-07-16 para no bloquear el CI con un refactor masivo de golpe) fichero a fichero.

> **Completado desde la redacción inicial de esta memoria (2026-07-16):** caché diferenciada por tipo de dato (30s/10min/1h + last-good, ya implementada, la mención anterior de "pendiente" estaba desactualizada), **CI en GitHub Actions** (`.github/workflows/ci.yml` — backend `ruff`+`pytest`+cobertura, frontend `tsc`+`eslint`+`vitest`+`next build`, en cada push/PR), y **medición de cobertura de tests** (~70% backend, ~68% frontend). Ver sección 16.

### Escalabilidad

- Adoptar Server Components de Next.js en las páginas con datos mayoritariamente de lectura inicial (Dashboard, Noticias, ficha de activo), reduciendo el *bundle* de JavaScript enviado al cliente.
- Sustituir la capa manual de `fetch` (`lib/api.ts`) por una librería de *data-fetching* (TanStack Query/SWR) para deduplicación, revalidación y caché de cliente.
- Persistir en Postgres las velas históricas (en vez de solo en memoria) para sobrevivir a los reinicios del proceso en cada ciclo de sueño/despertar de Render.

### Nuevos modelos IA

- Evaluación cuantitativa formal del sistema RAG (precision@k/recall@k/MRR sobre un dataset propio de pares pregunta-noticia relevante) y comparación de variantes (solo-vector vs. híbrido con BM25; modelo de embeddings multilingüe frente al actual, mayoritariamente entrenado en inglés, dado que las consultas son en español).
- Ampliar la whitelist de modelos LLM seleccionables y evaluar de forma comparativa su calidad de *tool calling* en español.
- Explorar `objective="reg:quantileerror"` en XGBoost para que el propio modelo prediga directamente los percentiles P10/P50/P90, comparando su desempeño contra el baseline empírico actual mediante validación *walk-forward*.

### Funcionalidades pendientes

- *Scheduler* dedicado para evaluación de alertas en tiempo real (hoy perezosa, por ausencia de proceso en segundo plano en el nivel gratuito de Render).
- Dominio de correo propio verificado, en vez de depender de Google App Passwords como SMTP externo.
- Internacionalización fase 2 (F-024, en `features.json` como pendiente): reconciliación final de paridad ES/EN en el resto de superficies de la interfaz no cubiertas en la primera extracción (F-023).

---

## 18. Conclusiones

AI Portfolio Analyzer demuestra que es posible construir una plataforma financiera con capacidades de análisis cuantitativo rigurosas y un asistente de IA verdaderamente *agentic* — no una capa conversacional superficial sobre un LLM genérico — sosteniendo toda la infraestructura sobre servicios de nivel gratuito, siempre que esa restricción se aborde como una decisión de diseño desde el principio y no como un parche posterior. La migración del chat de heurísticas de palabras clave a *tool use* nativo, y la corrección estadística del modelo de dispersión de precio (de una composición ingenua de percentiles a un escalado browniano correcto con raíz de tiempo), son la evidencia más clara de que el componente de Inteligencia Artificial del proyecto no se limitó a "integrar un LLM", sino que se sometió al mismo estándar de rigor técnico que el resto del sistema.

La metodología de desarrollo empleada — Harness Engineering, con Specs BDD aprobadas por humano antes de cualquier test, ciclo TDD estricto por requisito, y doble puerta de revisión (funcional + seguridad) en el trabajo sensible — no fue un ejercicio de proceso por el proceso: los bugs reales detectados y corregidos durante el desarrollo (documentados con su causa raíz y su test de regresión) son la prueba de que el sistema se validó contra su propio comportamiento en producción, más allá de lo que su especificación formal cubría. Las limitaciones conocidas del producto —evaluación perezosa de alertas, ausencia de CI automatizado, cobertura de i18n incompleta en su primera fase— se documentan aquí con la misma transparencia que sus logros, siguiendo el principio de honestidad técnica que ha guiado el proyecto desde su diseño inicial: preferir declarar una limitación conocida antes que ocultarla tras una funcionalidad aparentemente completa.

---

## 19. Bibliografía

- FastAPI — Documentación oficial. <https://fastapi.tiangolo.com/>
- Pydantic v2 — Documentación oficial. <https://docs.pydantic.dev/>
- SQLAlchemy 2.0 — Documentación oficial (soporte asíncrono). <https://docs.sqlalchemy.org/en/20/>
- Next.js — Documentación oficial (App Router). <https://nextjs.org/docs>
- React 19 — Documentación oficial. <https://react.dev/>
- Supabase — Documentación oficial (Auth, Database, `pgvector`). <https://supabase.com/docs>
- pgvector — Repositorio y documentación de la extensión PostgreSQL. <https://github.com/pgvector/pgvector>
- XGBoost — Chen, T. y Guestrin, C. (2016). *XGBoost: A Scalable Tree Boosting System*. Documentación oficial: <https://xgboost.readthedocs.io/>
- scikit-learn — Documentación oficial (`TimeSeriesSplit`, validación cruzada). <https://scikit-learn.org/stable/>
- NVIDIA NIM — Documentación de la API de inferencia. <https://docs.nvidia.com/nim/>
- HuggingFace Inference API — Documentación oficial. <https://huggingface.co/docs/api-inference/>
- Sentence-Transformers (`all-MiniLM-L6-v2`) — Reimers, N. y Gurevych, I. (2019). *Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks*.
- Finnhub API — Documentación oficial. <https://finnhub.io/docs/api>
- FRED (Federal Reserve Economic Data) — Documentación de la API. <https://fred.stlouisfed.org/docs/api/fred/>
- Reglamento (UE) 2016/679 (RGPD) — Parlamento Europeo y Consejo.
- Directiva 2014/65/UE (MiFID II) — Parlamento Europeo y Consejo.
- Reglamento (UE) 2024/1689 (Ley de Inteligencia Artificial / EU AI Act) — Parlamento Europeo y Consejo.
- Beck, K. (2002). *Test-Driven Development: By Example*. Addison-Wesley.
- North, D. — *Introducing BDD* (Behaviour-Driven Development). <https://dannorth.net/introducing-bdd/>

---

## 20. Anexos

### Anexo A — Diagramas

Diagramas de arquitectura del framework Harness Engineering (agentes, pipeline de 5 rutas, sistema de Gates) y de capacidades del producto, disponibles como infografías en `docs/screenshots/` en la raíz del repositorio y referenciadas desde el `README.md` principal. El guion de presentación con recorrido pantalla por pantalla se encuentra en [`proyecto/docs/presentacion.md`](proyecto/docs/presentacion.md), y la presentación completa en formato editable/PDF en `docs/presentacion/`.

### Anexo B — Inventario de endpoints REST

| Router | Prefijo | Auth | Endpoints principales |
|---|---|---|---|
| health | `/health` | ninguna | `GET /health` |
| assets | `/assets` | ninguna | búsqueda, batch, detalle, histórico |
| portfolio | `/portfolio` | ninguna | `POST /portfolio/analyze` (análisis *ad-hoc*) |
| news | `/news` | ninguna | fetch, búsqueda semántica, recientes |
| chat | `/chat` | opcional | `POST /chat`, `POST /chat/stream` (SSE), `GET /chat/models` |
| reports | `/reports` | ninguna | informe PDF de cartera/activo |
| compare | `/compare` | ninguna | comparador de hasta 6 activos |
| risk | `/risk` | ninguna | `POST /risk/analyze` |
| portfolios | `/portfolios` | requerida | CRUD completo + stress-test + rebalance |
| alerts | `/alerts` | requerida | CRUD de alertas |
| quant | `/quant` | ninguna | `GET /quant/dispersion/{symbol}` |
| user | `/user` | requerida | perfil, preferencias, export/borrado GDPR |
| market | `/market` | ninguna | `GET /market/overview` |
| watchlist | `/user/watchlist` | requerida | favoritos (máx. 3) |

### Anexo C — Esquemas de datos (contratos Pydantic, resumen)

Contratos completos en `src/backend/schemas/*.py`. Ejemplo representativo (`RiskResponse`): `hhi: float`, `top_holding_pct: float`, `top3_pct: float`, `num_sectors: int`, `sector_exposure: list[SectorExposure]`, `correlation_matrix: list[CorrelationPair]`, `summary: str`. Detalle completo de todos los contratos en [`proyecto/docs/database-schema.md`](proyecto/docs/database-schema.md).

### Anexo D — Configuración (variables de entorno)

Ver tabla completa en la sección [13. Despliegue e Infraestructura](#13-despliegue-e-infraestructura). Plantillas versionadas: `src/backend/.env.template` (backend) y equivalente documentado en el `README.md` para el frontend (`.env.local`, no versionado).

### Anexo E — Manual de instalación

```bash
# Backend
cd proyecto/src/backend
python -m venv .venv && source .venv/bin/activate  # o .venv\Scripts\activate en Windows
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Frontend
cd proyecto/src/frontend
npm install
npm run dev   # puerto 3000

# Alternativa: Docker Compose (backend + frontend + PostgreSQL)
cd proyecto && docker compose up --build
```

Prerrequisitos: Node.js 20+, Python 3.12+, PostgreSQL 16 (o Docker Compose incluido), y credenciales gratuitas de Supabase, Finnhub, FRED, HuggingFace y NVIDIA NIM. Instrucciones completas, incluida la obtención de cada credencial, en el `README.md` de la raíz del repositorio, sección "c. Instalación y ejecución".

### Anexo F — Manual de usuario

Recorrido completo pantalla por pantalla (Landing, Dashboard, Cartera, Ficha de activo, Comparador, Riesgos, Laboratorio ML, Noticias, Asistente de IA, Perfil, Ajustes, Autenticación/Onboarding) disponible en [`proyecto/docs/presentacion.md`](proyecto/docs/presentacion.md), sección "Recorrido pantalla por pantalla". Modo invitado accesible sin registro desde `/?guest=true`; cuenta de referencia con funcionalidades completas facilitada por separado al evaluador/tutor.
