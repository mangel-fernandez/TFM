# AI Portfolio Analyzer — Análisis funcional detallado

> Inventario completo de las 30 funcionalidades cerradas del backlog (`proyecto/features.json`), agrupadas por área de producto, con su nivel de trazabilidad SDD, cobertura de tests y hallazgos técnicos relevantes detectados durante el desarrollo.

## Resumen

| Métrica | Valor |
|---|---|
| Funcionalidades cerradas | 30 |
| Con Spec BDD (SDD) | 23/30 |
| Tests automatizados | 384 |
| Endpoints REST | 35 |
| Con doble puerta de seguridad (reviewer + security-auditor) | 9 |
| Áreas funcionales | 7 |

---

## Índice

- [A. Mercado y activos](#a-mercado-y-activos)
- [B. Gestión de carteras y riesgo](#b-gestión-de-carteras-y-riesgo)
- [C. Asistente de IA conversacional](#c-asistente-de-ia-conversacional)
- [D. Alertas y notificaciones](#d-alertas-y-notificaciones)
- [E. Cuenta, autenticación y cumplimiento](#e-cuenta-autenticación-y-cumplimiento)
- [F. Informes](#f-informes)
- [G. Plataforma, i18n y calidad de ingeniería](#g-plataforma-i18n-y-calidad-de-ingeniería)
- [Hallazgos técnicos durante el desarrollo](#hallazgos-técnicos-durante-el-desarrollo)
- [Calidad y cobertura (verificado en esta sesión)](#calidad-y-cobertura-verificado-en-esta-sesión)

---

## A. Mercado y activos

Búsqueda, ficha de detalle, comparador, noticias y monitor de mercado — la capa de datos que alimenta a todas las demás áreas.

### F-002 — Búsqueda de activos `Cerrada` `SDD`
Búsqueda universal de acciones, ETFs y criptomonedas por ticker o nombre, con resultados normalizados independientemente del proveedor de datos.
Backend + Frontend · depende de F-001

### F-003 — Ficha de activo `Cerrada` `SDD`
Página de detalle con métricas clave, gráfico histórico de precio y noticias relacionadas del mismo activo.
Backend + Frontend · Charts · depende de F-002

### F-006 — Noticias financieras `Cerrada` `SDD`
Agregación de noticias de los activos seguidos, indexadas con embeddings en `pgvector` para permitir búsqueda semántica (RAG), no solo por palabra clave.
Backend · RAG · pgvector · depende de F-002

### F-009 — Comparador de activos `Cerrada` `SDD`
Comparativa lado a lado de dos o más activos, con rendimiento normalizado (base 100) y gráficos superpuestos.
Backend + Frontend · depende de F-003

### F-020 — Normalización de símbolos (Finnhub → yfinance) `Cerrada` `SDD`
Corrección de un gap de integración: Finnhub devuelve símbolos con sufijo de exchange (`QBTC.U.TO`) que Yahoo Finance no resuelve, provocando 404 en la ficha de detalle al llegar desde la búsqueda.
Backend · depende de F-002, F-016

### F-021 — Monitor de mercado + Watchlist `Cerrada` `SDD` `Security`
Sección de mercado del dashboard con 3 pestañas (índices populares / top ganadores / top perdedores) sobre 9 ETFs proxy, más una lista de favoritos persistida en BD (máx. 3) para usuarios registrados.
7 R-nnn · 26 tests · tabla nueva + RLS · depende de F-005, F-012

---

## B. Gestión de carteras y riesgo

El núcleo cuantitativo del producto: construcción de cartera, métricas de riesgo estadísticamente correctas y simulación de escenarios.

### F-004 — Análisis de cartera `Cerrada` `SDD`
Carga de cartera (CSV/JSON o simulación manual) y cálculo de métricas base: Sharpe, volatilidad, drawdown, concentración y diversificación.
Backend + Frontend · depende de F-003

### F-010 — Análisis de riesgos `Cerrada` `SDD`
Detección de concentración excesiva (HHI), correlación entre activos con heatmap visual, exposición sectorial y resumen del riesgo en lenguaje natural.
Backend · Risk · depende de F-004

### F-022 — Workspace de carteras `Cerrada` `SDD` `Security`
Refactorización completa de `/portfolio`: CRUD de carteras y activos para usuarios registrados, simulación anónima mejorada, criptomonedas en la composición, stress-testing y rebalanceo integrados como pestañas.
11 R-nnn · 41 tests · depende de F-011, F-012, F-002

### F-043 — Corrección estadística del modelo cuantitativo `Cerrada` `SDD` `Security`
Cono de dispersión ML recalculado con escalado raíz-de-t sobre log-retornos (GBM) en vez de composición ingenua de percentiles diarios; Sharpe referenciado al tipo libre de riesgo real de FRED; se añaden Sortino y VaR 95% histórico.
Backend · Quant / ML · depende de F-004, F-011

---

## C. Asistente de IA conversacional

Chat con acceso a herramientas (tool use) sobre los datos reales del usuario, evolucionado de heurísticas de palabras clave a un agente con streaming.

### F-007 — Chat asistido por IA (v1) `Cerrada` `SDD`
Primera versión del chat: responde preguntas sobre activos, cartera y noticias combinando RAG (búsqueda semántica) y LLM.
Backend + Frontend · LLM · RAG · depende de F-006, F-004

### F-014 — Chat agentic con tool use + streaming `Cerrada` `SDD` `Security`
Migración de heurísticas de keywords a tool use nativo (4 herramientas: buscar activos, detalle, analizar cartera, buscar noticias). Cliente LLM agnóstico de proveedor (SDK OpenAI-compatible, NVIDIA NIM gratuito por defecto), respuesta en streaming SSE.
8 R-nnn · 26 tests · depende de F-007, F-011

### F-019 — Selección de modelo LLM por usuario `Cerrada` `SDD` `Security`
Los usuarios registrados eligen entre una whitelist curada de modelos NIM (validados previamente con una sonda de tool calling); los invitados usan el modelo por defecto del servidor.
6 R-nnn · 17 tests · columna BD nueva · depende de F-012, F-014

### F-032 — Asistente flotante global `Cerrada` `SDD`
Sustituye la ruta aislada `/chat` por un widget flotante (FAB) disponible desde cualquier ruta protegida, que conserva el historial de conversación en memoria al navegar. Reutiliza íntegramente el backend de F-014. **Solo para usuarios registrados**: `FloatingAssistant.tsx` sustituye el campo de texto por un CTA de registro cuando no hay sesión (`components/chat/FloatingAssistant.tsx:207-219`).
Frontend · depende de F-014

> **Nota de consistencia backend↔frontend:** `api/chat.py` conserva un mecanismo de invitado (`GUEST_DAILY_LIMIT = 10` mensajes/día por IP, con `429` explícito al superarlo) heredado de cuando el chat vivía en la ruta `/chat`. Desde que F-032 centralizó el acceso en `FloatingAssistant`, ese límite de invitado del backend queda sin usar — el frontend bloquea el acceso antes de llegar a consumirlo. No es un bug (el chat premium-only es la política de producto vigente), pero es código backend actualmente muerto desde la perspectiva de la UI.

---

## D. Alertas y notificaciones

Panel de notificaciones, alertas de precio con evaluación perezosa (sin infraestructura de cron) y su UI de gestión.

### F-017 — Panel de notificaciones `Cerrada` `SDD`
Campana del Topbar activada: panel con 3 secciones (alertas disparadas, noticias de favoritos, movimientos destacados) y selector de idioma junto a ella.
8 R-nnn · 16 tests · depende de F-011, F-012, F-021

### F-033 — Evaluación perezosa de alertas `Cerrada`
El CRUD de alertas existía pero nada evaluaba el precio contra el umbral. Al no haber scheduler en segundo plano (Render free duerme sin tráfico), la evaluación se engancha a `GET /alerts` y reutiliza la caché de cotizaciones existente.
Backend · 6 tests · **limitación conocida:** no es tiempo real

### F-034 — UI para crear y gestionar alertas `Cerrada`
F-033 dejó la evaluación funcionando pero inerte (sin formulario para crear alertas). Se añade un botón en la ficha de activo y un modal de gestión completo (listar, crear con búsqueda por nombre, borrar) desde el panel de notificaciones.
Frontend · 14 tests · depende de F-033

---

## E. Cuenta, autenticación y cumplimiento

Identidad, sesión y las obligaciones normativas (GDPR, MiFID II, EU AI Act) que exige tratar datos financieros y personales reales.

### F-011 — Refactorización v1.6 — auth Supabase JWT + RLS `Cerrada` `SDD` `Security`
Base de identidad del proyecto: autenticación JWT contra Supabase con Row Level Security a nivel de fila. Implementada fuera del pipeline formal; sometida después a auditoría retroactiva completa.
Backend · Auth · 19 hallazgos corregidos en auditoría (1 crítico, 3 altos, 5 medios, 4 importantes, 6 sugerencias)

### F-012 — Frontend de autenticación `Cerrada` `SDD` `Security`
Cliente Supabase, páginas de login/signup, onboarding de 3 pasos, perfil de usuario, protección de rutas e interceptor JWT — cierra la brecha entre el backend de auth (F-011) y una UI que no existía. Incluye endpoints GDPR (exportar/borrar cuenta).
11 R-nnn · 122 tests · GDPR · depende de F-011

### F-015 — Datos personales en el perfil `Cerrada` `SDD` `Security`
Ampliación de `user_profiles` con nombre, apellidos y fecha de nacimiento; expuestos en el formulario de perfil y en la exportación GDPR.
Backend + Frontend · migración BD · depende de F-012

---

## F. Informes

Salida descargable del análisis realizado dentro de la plataforma.

### F-008 — Generación de informes `Cerrada` `SDD`
Informe descargable (PDF/Markdown) de cartera o activo, con métricas, gráficos y el análisis generado.
Backend · depende de F-004

---

## G. Plataforma, i18n y calidad de ingeniería

Cimientos del proyecto, internacionalización, deuda técnica saldada y la red de seguridad E2E — el trabajo que no se ve en pantalla pero sostiene todo lo anterior.

### F-001 — Base técnica del proyecto `Cerrada`
Monorepo, Docker Compose, esqueletos de FastAPI y Next.js, conexión a BD y scripts de verificación estructural.
Infra

### F-013 — Actualización de dependencias frontend `Cerrada` `Security`
Next.js 14→16, React 18→19, Vitest 1→4 — resolución de 9 CVEs preexistentes (1 crítica, 5 altas, 3 moderadas) sin cambiar comportamiento observable.
CVEs 9 → 2 residual · depende de F-012

### F-016 — Buscador global en Topbar `Cerrada` `SDD`
El input decorativo del Topbar se convierte en buscador funcional: dropdown con precio/variación, atajo `Ctrl+K` y búsquedas recientes.
6 R-nnn · 16 tests · depende de F-002

### F-018 — Internacionalización operativa (ES/EN) `Cerrada` `SDD`
Infraestructura i18n con `next-intl` basada en cookies y aplicación de la preferencia guardada del usuario en toda la interfaz.
Frontend · depende de F-012

### F-023 — Extracción completa de literales i18n `Cerrada`
Barrido manual de todos los componentes para extraer texto suelto a los diccionarios ES/EN — tarea operativa, 10 commits.
Frontend · depende de F-018

### F-024 — i18n fase 2 — reconciliación de paridad ES/EN `Cerrada`
Solo 14 de 57 componentes usaban `useTranslations`. Una implementación externa dejó `es.json` con 199 claves faltantes (la UI en español habría mostrado rutas de clave en producción); reconciliado a paridad 419/419.
Frontend · depende de F-023

### F-025 — Smoke E2E con Playwright `Cerrada`
Spec único (login → dashboard → portfolio) contra build de producción real, no `next dev`, para cazar bugs de tipo `useSearchParams` sin `<Suspense>` que ya se colaron dos veces a producción.
E2E · depende de F-012

### F-045 — Landing cinematográfica para invitados `Cerrada` `SDD`
Página raíz condicional: sirve una Landing Page con fondo animado generado en código (una cinta brillante dibujada con WebGL; hasta 2026-12 era un vídeo HLS externo) a visitantes no autenticados y el Dashboard a usuarios con sesión, sin necesidad de registrarse para simular una cartera.
Frontend · depende de F-012, F-032

---

## Hallazgos técnicos durante el desarrollo

Bugs de producción reales detectados y corregidos — evidencia de que el sistema se probó contra su propio comportamiento, no solo contra su especificación.

### Widget de IA capturaba clics del Topbar (F-032)
El wrapper `fixed z-50` del asistente flotante quedaba siempre montado en el DOM (oculto solo con `opacity-0`), y su hitbox invisible bloqueaba logout, buscador y accesos rápidos del Topbar inferior.

**Fix:** `pointer-events-none` en el wrapper + `pointer-events-auto` explícito en el FAB y la ventana. Detectado tras despliegue — esta clase de bug (hit-testing con transform) es invisible para Vitest/jsdom.

### Ticker con typo silenciaba una alerta para siempre (F-034)
Un ticker mal escrito (p. ej. `APPL`) no resolvía cotización en Finnhub, y `evaluate_alerts()` lo ignoraba sin ningún aviso al usuario, de forma indefinida.

**Fix de raíz:** el campo de ticker libre pasó a ser una búsqueda por nombre con selección de resultados reales — ya no es posible crear una alerta para un símbolo inexistente.

### Borrado de alertas parecía no funcionar (F-034)
`fetchApi()` llamaba `res.json()` incondicionalmente incluso ante una respuesta `204 No Content` — el borrado en backend siempre funcionó (confirmado con SELECT directo), pero el frontend lanzaba un error de parseo JSON.

**Fix:** el mismo guard `if (res.status === 204) return undefined` que ya usaba `fetchUserApi`. Test de regresión añadido reproduciendo el error exacto.

### "Cerrar sesión no funciona" — no era un bug de lógica
Reportado como fallo de logout y CRUD de cartera en producción (Vercel). El código de `handleLogout` y del CRUD estaba correcto y probado.

**Causa raíz real:** los navegadores renderizan `<button>` con `cursor: default`, no `pointer` — solo 5 de 60 ficheros del frontend usaban `cursor-pointer` explícito, generando la percepción de que nada respondía. Fix de una línea en `globals.css` cubrió los ~55 botones afectados.

### Tres bugs apilados en la verificación de sesión en producción
`/user/me` devolvía "Token inválido o expirado" de forma persistente. Diagnóstico reveló tres causas independientes enmascarándose entre sí: (1) Supabase firma con JWT signing keys ES256, no con el HS256 legacy que el backend esperaba; (2) `DATABASE_URL` apuntaba a un host solo-IPv6 inalcanzable desde Render; (3) el bug #1 impedía que el #2 se manifestara antes.

Cada corrección desenmascaró el siguiente bug — documentado íntegro en `decisions-log.md` como caso de estudio de diagnóstico en capas.

---

## Calidad y cobertura (verificado en esta sesión)

Cifras obtenidas ejecutando ambas suites directamente, no copiadas de notas históricas de features individuales.

| Suite | Framework | Ficheros | Tests | Resultado |
|---|---|---|---|---|
| Backend | pytest + pytest-asyncio | 19 | 166 | 165 pass · 1 xfail |
| Frontend | Vitest + Testing Library | 31 | 218 | 216 pass · 2 skip |
| E2E | Playwright (build producción) | 1 | 1 | 1 pass |

---

*Fuente: `proyecto/features.json` + ejecución directa de test suites.*
