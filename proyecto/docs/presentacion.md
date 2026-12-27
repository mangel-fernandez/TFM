# Guion de presentación — AI Portfolio Analyzer (TFM)

> Documento de preparación para la defensa/presentación del proyecto. Organizado como un posible guion de diapositivas: cada `##`/`###` es una diapositiva o bloque de diapositivas, con el contenido ya redactado y notas de qué mostrar en pantalla. No sustituye al README (fuente de verdad completa) — es una selección y reordenación pensada para exponer, no para leer de arriba a abajo.

---

## Índice

1. [Contexto y objetivo](#1-contexto-y-objetivo)
2. [Parte 1 — Metodología: Harness Engineering (SDD + TDD)](#2-parte-1--metodología-harness-engineering-sdd--tdd)
3. [Parte 2 — El producto: AI Portfolio Analyzer](#3-parte-2--el-producto-ai-portfolio-analyzer)
4. [Recorrido pantalla por pantalla](#4-recorrido-pantalla-por-pantalla)
5. [Calidad de ingeniería en cifras](#5-calidad-de-ingeniería-en-cifras)
6. [APIs gratuitas y limitaciones asumidas](#6-apis-gratuitas-y-limitaciones-asumidas)
7. [Cierre: lecciones aprendidas y trabajo futuro](#7-cierre-lecciones-aprendidas-y-trabajo-futuro)

---

## 1. Contexto y objetivo

**Problema.** Los inversores particulares y estudiantes de finanzas no tienen acceso fácil a herramientas que consoliden en un solo sitio datos de mercado, noticias y análisis de cartera con interfaz conversacional. Las soluciones existentes son caras, complejas, o no permiten preguntar en lenguaje natural.

**Qué se ha construido.** Una plataforma web de análisis financiero multi-activo (acciones, ETFs, criptomonedas) que actúa como **copiloto de análisis** — explica métricas, tendencias y riesgos, sin recomendar compra/venta ni operar de forma automatizada. Dos entregables conviven en el mismo repositorio:

1. **Un framework de orquestación de agentes de IA reutilizable** (Harness Engineering + SDD + TDD), agnóstico al proyecto.
2. **El producto construido con ese framework**: AI Portfolio Analyzer.

> *Nota de presentación:* esta doble naturaleza es el hilo conductor de toda la charla — primero "cómo se construyó" (proceso), después "qué se construyó" (producto).

---

## 2. Parte 1 — Metodología: Harness Engineering (SDD + TDD)

### 2.1 El problema que resuelve

Un agente de IA sin restricciones estructurales tiende a: escribir código y test desde la misma suposición errónea, debilitar un test que falla en vez de corregir el código, expandir el alcance sin avisar, perder contexto entre sesiones y repetir el mismo intento fallido indefinidamente. Harness Engineering responde a cada riesgo con una **regla estructural**, no con la esperanza de que "el modelo se comporte":

| Riesgo | Contramedida |
|---|---|
| Código y test comparten la misma suposición | **SDD**: Spec BDD aprobada por humano antes de cualquier test |
| Test hecho a medida del código | **TDD estricto**: Spec → rojo → verde, un requisito (`R-nnn`) cada vez |
| El agente "hace trampa" | Dominios de escritura exclusivos por rol + doble puerta de revisión (funcional + seguridad) |
| Expansión de alcance silenciosa | El developer debe **parar** y escalar antes de tocar nada fuera del `R-nnn` asignado |
| Reintentos infinitos | Regla de **2 strikes**: 2 ciclos sin progreso → se detiene y escala al humano |
| Pérdida de contexto | Estado persistente versionado en git (`workspace_state.md`, `features.json`, `progress/`) |

### 2.2 Roles: Orquestador + 12 subagentes

Cada rol tiene un dominio de escritura exclusivo y un ámbito de solo-lectura. Solo el Orquestador invoca subagentes — ninguno se invoca a sí mismo.

`orchestrator` (dirige, nunca escribe código) → `tech-analyst` (stack) → `spec-architect` (Specs BDD, único escritor de `docs/`) → `architect`/`frontend-designer`/`database-reviewer` (diseño) → `qa-engineer` (test en rojo) → `developer` (código en verde) → `code-auditor` (refactor) → `reviewer` + `security-auditor` (doble puerta, aislados entre sí) → `docs-writer` / `tester`.

### 2.3 El sistema de Gates (humano-en-el-bucle)

| Gate | Verifica | Artefacto |
|---|---|---|
| **GATE 0** | Stack propuesto y comandos verificados de verdad | `stack-tecnico.md` |
| **GATE 1** | Spec BDD y escenarios `R-nnn`, límites de alcance | `docs/specs/{nombre}.md` |
| **GATE 1.5** (≥5 R-nnn) | Mapeo test↔R-nnn antes de escribir ningún test | `progress/plan_{nombre}.md` |
| **GATE 2** | Trazabilidad completa + PASS reviewer + PASS security (si aplica) | Código + tests + informes |

Regla crítica: un veredicto **INDEFINIDO vuelve siempre a `spec-architect`, nunca a `developer`** — nunca se "adivina" la intención de una Spec ambigua.

### 2.4 Flujo SDD → TDD

```
classify_task → pre_action_protocol (STOP si LARGE)
  → spec-architect redacta Spec (R-001, R-002…) → GATE 1
  → por cada R-nnn: qa-engineer escribe test en rojo → developer código en verde
  → verify_traceability: todo R-nnn tiene test, todo test tiene assert
  → code-auditor refactoriza → reviewer PASS → security-auditor (si aplica) → GATE 2 → docs-writer
```

**Modo "Unified TDD"**: atajo opcional donde el Orquestador delega el ciclo completo de un `R-nnn` (test + código) exclusivamente a `developer.md`, sin relajar el orden Spec→rojo→verde — solo unifica quién lo ejecuta.

### 2.5 Loop Engineering

Ciclo cerrado por cada fix: **DETECTAR → DIAGNOSTICAR → CORREGIR → VERIFICAR**. Tras 2 ciclos completos sin progreso sobre la misma causa raíz, el Orquestador **para** y escala al humano en vez de seguir intentando a ciegas.

> *Nota de presentación:* aquí encaja mostrar 1-2 ejemplos reales de la [sección de hallazgos técnicos](#5-calidad-de-ingeniería-en-cifras) como evidencia de que el ciclo se aplicó de verdad, no solo en la teoría.

---

## 3. Parte 2 — El producto: AI Portfolio Analyzer

### 3.1 Propuesta de valor

Construir y simular carteras de inversión, calcular métricas de riesgo estadísticamente correctas (Sharpe, Sortino, VaR, HHI, correlaciones), ejecutar pruebas de estrés, proyectar rangos de precio con Machine Learning, comparar activos y consultarlo todo mediante un asistente de IA conversacional con acceso a herramientas sobre los datos reales de la cartera del usuario.

### 3.2 Restricción de diseño deliberada: presupuesto cero

Todo servicio externo se sostiene en su **nivel gratuito** — no una limitación sobrevenida, sino una decisión de diseño para demostrar que se puede construir una plataforma financiera robusta sin presupuesto de infraestructura. Esto obliga a gestionar activamente cuotas, cold starts y colas de espera (detalle en la [sección 6](#6-apis-gratuitas-y-limitaciones-asumidas)).

### 3.3 Modelo de acceso: dos niveles

| | Invitado (`/?guest=true`) | Registrado |
|---|---|---|
| Simulación de cartera y análisis de riesgo/rendimiento | ✅ | ✅ |
| Dashboard, comparador, noticias, laboratorio ML | ✅ | ✅ |
| Guardar carteras en la nube, multi-cartera | ❌ | ✅ |
| Asistente de IA conversacional | ❌ (CTA de registro) | ✅ |
| Rebalanceo algebraico, alertas de precio | ❌ | ✅ |
| Exportar/borrar datos (GDPR) | — | ✅ |

> *Nota de presentación:* buen momento para aclarar en vivo la diferencia — abrir la app sin sesión y mostrar el CTA de registro en el asistente flotante.

---

## 4. Recorrido pantalla por pantalla

> Cada bloque = una pantalla real de la aplicación. Pensado para alternar diapositiva de texto + captura/demo en vivo de esa pantalla.

### 4.1 Landing (visitantes no registrados) — `/`

**"La Vanguardia Analítica empieza aquí."** Página cinematográfica con fondo animado de una cinta brillante en el color de acento, generado en el navegador sin recursos externos, y tres tarjetas de valor: *Monitor de Tensión* (VaR paramétrico y volatilidad correlacionada), *Inteligencia XGBoost* (algoritmos cuantitativos sobre datos macroeconómicos) y *Multi-divisa Nativa* (patrimonio holístico con proxy FX). Su función es convertir: visitante → invitado (botón "Comenzar Gratis") o registrado.

### 4.2 Dashboard / Inicio — `/` (autenticado)

Vista de aterrizaje del usuario ya identificado: **resumen de la cartera principal**, **"Hoy en los mercados"** (monitor con pestañas de índices/top ganadores/perdedores vía ETFs proxy), **"Mis carteras"** (hasta 3 tarjetas con valor total, cambio 24h y risk score), **"Mis favoritos"** (watchlist), y accesos rápidos a Cartera, Noticias, Comparador, Buscar activos, Riesgos y Laboratorio ML.

### 4.3 Cartera — `/portfolio`

**Radar de Mercado de la cartera** — "Centro de administración de activos". Dos modos:

- **Simulación anónima** (invitado): construir una cartera de prueba sin guardar nada, con métricas de cartera en vivo.
- **Workspace CRUD** (registrado): crear/editar/eliminar carteras reales, multi-divisa, con 4 pestañas internas:

| Pestaña | Qué resuelve |
|---|---|
| **Holdings** | Precio actual vs. precio medio de compra por activo (ganancia/pérdida) + rendimiento de la cartera vs. índice de referencia (base 100). Ayuda a identificar ganadores/perdedores reales y evitar el efecto anclaje. |
| **Riesgo** | HHI de concentración, exposición sectorial, matriz de correlación con leyenda visual. Responde "¿por qué importa tu perfil de riesgo?" con enfoque MiFID II. |
| **Stress Test** | Configurador de escenarios de shock — cuantifica el impacto en dinero real de un colapso sistémico y evalúa la ruptura de correlaciones bajo estrés. |
| **Rebalanceo** | Configurador de pesos objetivo por activo (con peso y valor actual de contexto) → calcula la diferencia monetaria y en unidades para volver a los pesos ideales, minimizando coste de transacción e impacto fiscal. |

> *Nota de presentación:* esta es probablemente la pantalla más rica del producto — candidata a demo en vivo completa (crear cartera → ver holdings → analizar riesgo → simular estrés → rebalancear).

### 4.4 Ficha de activo — `/asset/[ticker]`

Terminal de un único activo: precio, capitalización, PER, volumen, divisa, rango 52 semanas, sector e industria, gráfico de evolución de precio y noticias relacionadas. Acciones: crear alerta de precio, descargar informe PDF.

### 4.5 Comparador — `/compare`

Enfrenta hasta 6 activos en un "Cuadrilátero Financiero": todas las curvas se alinean a un **punto base 0%** al inicio del histórico para auditar visualmente qué activo acumula más ganancia porcentual en el mismo tramo temporal — estandarización, identificación de líderes/rezagados y evaluación de sincronía (correlación directa), con perspectiva de transparencia MiFID II.

### 4.6 Riesgos — `/risk`

Construye una cartera teórica o replica la real para un "escaneo algorítmico de rayos X": concentración HHI, correlación histórica entre activos y riesgo de hundimiento por exposición excesiva a un único sector.

### 4.7 Laboratorio de Modelos — `/lab`

Proyecciones probabilísticas Machine Learning: XGBoost sobre los micro-movimientos históricos del activo traza un **cono de dispersión** (P10 peor escenario / P90 mejor escenario) sobre el horizonte futuro — define límites de riesgo/beneficio y combate la falsa certeza de una única predicción puntual.

### 4.8 Noticias — `/news`

**Radar de Mercado** con análisis de sentimiento por IA — agregación de noticias de los activos seguidos con búsqueda semántica (RAG sobre embeddings sobre `pgvector`), con fallback a búsqueda por palabra clave si el servicio de embeddings no está disponible.

### 4.9 Asistente de IA (widget flotante global)

Chat con **tool use** nativo (búsqueda de activos, detalle, análisis de cartera, noticias) y streaming de respuesta, disponible desde cualquier ruta protegida. **Solo para usuarios registrados**; selección de modelo LLM entre una whitelist curada (modelos NVIDIA NIM).

### 4.10 Mi perfil — `/profile`

Datos personales, divisa, perfil de riesgo, cambio de contraseña, y el bloque **"Mis datos (GDPR)"**: descargar copia completa en JSON (arts. 15/20 RGPD) o eliminar la cuenta de forma permanente (art. 17 RGPD), con confirmación explícita.

### 4.11 Ajustes — `/settings`

Tema visual (cálido/oscuro/índigo institucional), idioma (ES/EN), divisa de visualización, motor de inferencia cuantitativa (selección de modelo LLM) y gestión de cuenta.

### 4.12 Autenticación y onboarding — `/login` `/signup` `/onboarding` `/reset-password`

Registro, login y recuperación de contraseña vía PKCE server-side. Onboarding de 3 pasos tras el registro: divisa preferida → tolerancia al riesgo → importación opcional de cartera existente.

---

## 5. Calidad de ingeniería en cifras

| Métrica | Valor |
|---|---|
| Funcionalidades cerradas (`features.json`) | 30 |
| Con Spec BDD (trazabilidad SDD) | 23/30 (77%) |
| Tests automatizados | 384 (166 backend · 218 frontend · E2E Playwright) |
| Endpoints REST | 35 |
| Con doble puerta de seguridad (reviewer + security-auditor) | 9 |

**Evidencia de rigor — bugs reales detectados y corregidos** (no solo features "que funcionan a la primera"):

- Un widget de IA con `pointer-events` mal gestionado bloqueaba silenciosamente el Topbar completo (logout, buscador) — invisible para tests unitarios, solo detectable en producción real.
- Tres bugs independientes apilados en la verificación de sesión (algoritmo JWT, conectividad IPv6, enmascaramiento entre ambos) — caso de estudio de diagnóstico en capas.
- Un ticker con typo silenciaba una alerta de precio para siempre sin avisar al usuario — corregido de raíz sustituyendo el campo libre por búsqueda con selección real.

> Detalle completo, feature a feature: [`proyecto/docs/analisis-funcional.md`](analisis-funcional.md).
> *Nota de presentación:* estas cifras funcionan bien como diapositiva de cierre de la Parte 1 (demuestran que SDD+TDD no es solo papel) o como apoyo a la pregunta típica de tribunal "¿cómo se garantiza la calidad?".

---

## 6. APIs gratuitas y limitaciones asumidas

| Servicio | Uso | Limitación gestionada activamente |
|---|---|---|
| Finnhub | Cotizaciones, fundamentales, noticias | *Circuit breaker* tras 429 + caché + ETFs proxy para índices (no soportados en free tier) |
| Yahoo Finance | Respaldo + único proveedor cripto/FX | Sin clave, endpoint no oficial |
| FRED | Tipo libre de riesgo real para Sharpe/Sortino/VaR | Caché 24h, fallback a 5% si falla |
| HuggingFace | Embeddings para RAG de noticias | Degrada a búsqueda por palabra clave sin bloquear |
| NVIDIA NIM | LLM del chat | Timeout 240s + selección de modelo para evitar colas del modelo grande |
| Supabase | BD + Auth JWT + `pgvector` | SMTP configurado externamente (inicialmente Resend, migrado a Google para registro abierto) |
| Render / Vercel | Hosting backend/frontend | Cold start gestionado con banner dedicado (`BackendWakeBanner`) |

Detalle completo con cifras exactas de cada límite: [`README.md`](../../README.md) sección h.

---

## 7. Cierre: lecciones aprendidas y trabajo futuro

**Lecciones del proceso (Harness Engineering):**
- Separar "cómo se construye" de "qué se construye" permitió reutilizar el mismo framework sin acoplarlo al dominio financiero.
- La doble puerta (reviewer + security-auditor) y la regla de 2-strikes evitaron que errores de auth/seguridad llegaran a producción sin detectarse, y evitaron loops de "arreglo tras arreglo" sin diagnóstico real.

**Limitaciones conocidas del producto (transparencia deliberada):**
- El chat de IA y el rebalanceo son solo para usuarios registrados.
- Iteración del proveedor de correo: Inicialmente se configuró Resend como SMTP, pero su modo de pruebas impedía dar de alta a evaluadores con correos externos. Se migró a Google App Passwords para tener registro abierto.
- Las alertas de precio se evalúan de forma perezosa (al abrir la app), no en tiempo real, por ausencia de scheduler en el free tier de Render.

**Posible trabajo futuro:** implementación de dominio propio verificado (marca blanca de email), scheduler dedicado para alertas en tiempo real, ampliación de la whitelist de modelos LLM.
