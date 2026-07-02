# Registro de decisiones técnicas

**Protocolo:**
- Borradores iniciales en `pending-learnings.md` (captura inmediata).
- El agente propone promoción a este fichero al cerrar sesión o tras un GATE.
- El humano revisa y aprueba antes de añadir.
- Decisiones no se borran: se marcan `[REVISADA]`.

---

## Plantilla de entrada

```
### [FECHA] Título corto de la decisión

**Estado:** Activa | Revisada | Obsoleta
**Contexto:** Qué situación llevó a tomar esta decisión.
**Decisión:** Qué se decidió exactamente.
**Alternativas consideradas:** Qué otras opciones se evaluaron y por qué se descartaron.
**Consecuencias:** Qué implica a futuro.
**Revisión:** Bajo qué condiciones debería revisarse.
```

---

## Decisiones registradas

### 2026-07-02 F-014: cliente LLM agnóstico de proveedor — NVIDIA NIM gratuito por defecto

**Estado:** Activa
**Contexto:** El chat usaba el SDK `anthropic` con `ANTHROPIC_API_KEY` de pago que nunca se llegó a proveer — el chat no funcionaba en ningún entorno. El humano propuso usar los modelos gratuitos de NVIDIA (build.nvidia.com). Además, el chat orquestaba el contexto con heurísticas de keywords/regex, no con capacidades agentic reales.
**Decisión:** Cliente LLM único vía SDK `openai` con `base_url` configurable (`LLM_API_KEY`/`LLM_BASE_URL`/`LLM_MODEL`). Default: NVIDIA NIM `https://integrate.api.nvidia.com/v1` + `openai/gpt-oss-120b` (free tier: 1.000 créditos ampliables, 40 req/min). Chat migrado a tool use nativo (6 tools de solo lectura) + streaming SSE (`POST /chat/stream`; `POST /chat` conservado como fallback no-streaming). SDK `anthropic` retirado de requirements.
**Alternativas consideradas:** (a) Mantener Anthropic — descartado: requiere API key de pago nunca provista. (b) SDK dual anthropic+openai — descartado: Anthropic expone endpoint de compatibilidad OpenAI, así que un solo SDK cubre ambos cambiando env vars. (c) Ollama local — descartado: Render free tier no puede hospedar el modelo.
**Consecuencias:** El chat funciona gratis (crear key en build.nvidia.com y ponerla en `LLM_API_KEY` local y Render). La cuota free tier es compartida y finita — suficiente para TFM, no para producto. Los prompts viajan a NVIDIA DGX Cloud (documentar en privacidad de la memoria). Cambiar de proveedor = cambiar 2-3 env vars, sin código.
**Revisión:** Si NVIDIA cambia condiciones del free tier, o si se consigue presupuesto para un proveedor de pago.

### 2026-06-25 Deploy backend en Render (free tier)

**Estado:** Activa
**Contexto:** El MVP necesitaba un hosting para el backend FastAPI con PostgreSQL. Se evaluaron Railway, Fly.io y Render.
**Decisión:** Render Web Service (plan free). Usar `rootDir = proyecto` para aislar código de agente. Auto-deploy desde GitHub.
**Alternativas consideradas:** Railway (similar, menos tiempo de inactividad gratis), Fly.io (más configuración).
**Consecuencias:** El backend se duerme tras 15 min de inactividad (free tier). Primer request tras sueño tarda ~30s en responder.
**Revisión:** Si el proyecto escala, migrar a plan $7/mes para eliminar sleep.

### 2026-06-25 Deploy frontend en Vercel (free tier)

**Estado:** Activa
**Contexto:** Next.js 14 frontend necesita hosting con soporte SSR y build-time env vars.
**Decisión:** Vercel (plan free). Proyecto `tfmbigschool/tfm-frontend`. Auto-deploy desde GitHub.
**Alternativas consideradas:** Render static site, Cloudflare Pages.
**Consecuencias:** Build minutes limitados a 6000/mes. `NEXT_PUBLIC_*` vars se inlinean en build time.
**Revisión:** Si se exceden build minutes, migrar a plan Pro ($20/mes).

### 2026-06-25 CORS_ORIGINS para producción

**Estado:** Activa
**Contexto:** Frontend en Vercel necesita acceso al backend en Render. CORS solo permitía localhost:3000.
**Decisión:** Configurar `CORS_ORIGINS` como env var en Render con `["http://localhost:3000","https://tfm-frontend-plum.vercel.app"]`.
**Alternativas consideradas:** Usar `allow_origins=["*"]` (inseguro), proxy inverso.
**Consecuencias:** Lista explícita de orígenes. Si cambia URL de frontend, hay que actualizar.
**Revisión:** Al añadir nuevos dominios.

### 2026-06-25 curl_cffi para yfinance en Render

**Estado:** Activa
**Contexto:** Yahoo Finance bloqueaba requests desde Render (503). yfinance 1.4.1 usa curl_cffi con Chrome TLS fingerprinting si está instalado.
**Decisión:** Añadir `curl_cffi>=0.7.0` a `requirements.txt` para que yfinance use el backend curl_cffi en lugar de requests.
**Alternativas consideradas:** User-Agent spoofing (no funciona con curl_cffi), proxy, caché local.
**Consecuencias:** curl_cffi requiere libcurl en el sistema. Render lo tiene disponible.
**Revisión:** Si yfinance cambia su backend HTTP.

### 2026-06-30 El audit retroactivo del harness detecta issues reales

**Estado:** Activa
**Contexto:** La refactorización v1.6 (6 fases: Finnhub, auth JWT+RLS, portfolio CRUD, chat+alertas, Stitch UI, XGBoost lab) se implementó sin pipeline harness (sin Spec BDD, sin TDD R-nnn, sin Gates). Al aplicar retroactivamente reviewer + security-auditor, se detectaron 1 Crítico (SQL injection latente) + 3 Altos (debug=True, exception leak, API key en logs) + 5 Medios.
**Decisión:** El pipeline harness (doble puerta reviewer + security-auditor) debe aplicarse siempre desde el inicio en features que toquen auth, tokens o datos de usuario. El audit retroactivo es viable pero más costoso (19 correcciones post-hoc vs. detección temprana).
**Alternativas consideradas:** No auditar (inaceptable con auth en juego), auditar solo security (insuficiente — el reviewer detectó dependencias faltantes y código muerto).
**Consecuencias:** Futuras features LARGE/DB-HEAVY siguen el pipeline completo desde classify_task. La doble puerta no es opcional cuando hay auth, BD con datos de usuario, o integración con servicios externos con credenciales.
**Revisión:** Si el harness evoluciona para hacer la doble puerta más ligera en features SMALL.

### 2026-06-30 SQL dinámico con f-strings: whitelist obligatoria

**Estado:** Activa
**Contexto:** `portfolio_crud_service.py` construía cláusulas SQL SET interpolando nombres de columna desde `model_dump()` con f-strings. Pydantic rechaza campos extra por defecto, pero el patrón es una "bomba de tiempo": si alguien añade `extra="allow"` al schema, se convierte en SQL injection explotable (CWE-89).
**Decisión:** Siempre usar whitelists explícitas de columnas permitidas (`PORTFOLIO_UPDATE_FIELDS`, `ASSET_UPDATE_FIELDS`) antes de interpolar en SQL. Alternativa preferida a largo plazo: usar SQLAlchemy ORM para updates parciales en vez de `text()`.
**Alternativas consideradas:** Confiar en Pydantic (descartado — defensa en profundidad), migrar a ORM completo (demasiado cambio para el MVP).
**Consecuencias:** Todo update parcial con `text()` debe tener whitelist. El developer debe verificar esto en cualquier nuevo endpoint que acepte campos dinámicos.
**Revisión:** Al migrar a SQLAlchemy ORM completo (la whitelist se vuelve innecesaria).

### 2026-07-02 Vercel: auto-deploy Git roto — deploy manual vía CLI hasta reconectar

**Estado:** Activa
**Contexto:** El repo llevaba desde 2026-06-25 sin subir 3 features completas (F-011, F-012, F-013 — 164 ficheros). Al hacer `git push origin master`, Render sí redesplegó automáticamente (confirmado probando rutas nuevas de F-011: `/api/v1/portfolios` → 401, `/api/v1/quant/dispersion/AAPL` → 200), pero Vercel no generó ningún deployment nuevo — el listado de Deployments solo mostraba builds del 26/jun. La integración Git de Vercel (Settings → Git) no está disparando el webhook o está desconectada; nunca se verificó tras el setup inicial (quedó marcado como pendiente en `SESSION_LOG.md` §7).
**Decisión:** Desplegar manualmente con `npx vercel --prod` desde la **raíz del repo** (no desde `proyecto/src/frontend`) hasta que se diagnostique/reconecte la integración Git en el dashboard de Vercel. Requiere `.vercel/project.json` enlazado en la raíz del repo (mismo `projectId`/`orgId` que el de `proyecto/src/frontend/.vercel/project.json`, que está gitignorado igual que el nuevo).
**Alternativas consideradas:** Ejecutar el CLI desde dentro de `proyecto/src/frontend` (descartado — produce un bug de ruta duplicada: el CLI añade el "Root Directory" configurado en el dashboard, `proyecto/src/frontend`, sobre el cwd ya posicionado ahí, resultando en `.../frontend/proyecto/src/frontend` inexistente).
**Consecuencias:** Cada cambio de frontend requiere `cd` a la raíz del repo + `npx vercel --prod` manual hasta resolver la integración Git. Login CLI (`npx vercel login`) es interactivo (OAuth por navegador), no automatizable sin intervención del humano.
**Revisión:** Verificar Settings → Git en el dashboard de Vercel (repo conectado, rama `master` como producción). Si sigue roto tras reconectar, desconectar y reconectar el GitHub App de Vercel.

### 2026-07-02 Vercel Root Directory: monorepo con frontend anidado

**Estado:** Activa
**Contexto:** El repo tiene el frontend en `proyecto/src/frontend/`, no en la raíz. El proyecto Vercel `tfmbigschool/tfm-frontend` no tenía el campo "Root Directory" configurado explícitamente (o apuntaba mal), por lo que los builds fallaban o usaban una raíz incorrecta.
**Decisión:** Configurar **Settings → Build and Deployment → Root Directory** = `proyecto/src/frontend` en el dashboard de Vercel. El `.next/`, `.harness/`, `proyecto/src/backend/`, etc. se clonan transitoriamente en la máquina de build (Vercel necesita el repo completo para posicionarse), pero **no** forman parte del artefacto desplegado — solo el output compilado de `next build` dentro del Root Directory se publica.
**Alternativas consideradas:** Ninguna — es la única forma soportada por Vercel para monorepos sin usar `vercel.json` con `builds` custom (más complejo, innecesario aquí).
**Consecuencias:** Cualquier reconfiguración futura del proyecto Vercel (nuevo proyecto, migración) debe recordar este Root Directory. Sin él, el build falla con "no such file" o construye la carpeta equivocada.
**Revisión:** Si se reestructura el monorepo (ej. mover frontend a la raíz).

### 2026-07-02 SUPABASE_JWT_SECRET mal configurado en `.env` local (posible en Render también)

**Estado:** Activa — **requiere verificación humana, no confirmada como resuelta**
**Contexto:** Al preparar las variables de Render, se detectó que `SUPABASE_JWT_SECRET` en el `.env` local del backend contenía en realidad el **`service_role` API key** de Supabase (un JWT completo con `"role":"service_role"` al decodificar el payload), no el secreto HMAC crudo que exige `core/auth.py:37-46` para verificar la firma de los tokens de sesión de usuario (`jwt.decode(token, secret, algorithms=["HS256"])`). Con ese valor, cualquier login real fallaría con 401 porque la verificación de firma nunca coincide. Además `SUPABASE_SERVICE_ROLE_KEY` estaba vacía en local (la necesita `api/user.py` para los endpoints GDPR).
**Decisión:** El valor correcto de `SUPABASE_JWT_SECRET` se obtiene de Supabase Dashboard → Settings → API → sección "JWT Settings" → campo **"JWT Secret"** (cadena aleatoria plana, NO un JWT con puntos). `SUPABASE_SERVICE_ROLE_KEY` se obtiene de la misma página → "Project API keys" → `service_role`. Se le indicó al usuario dónde encontrar ambos; confirmó haber actualizado las variables en Render, pero **no se ha verificado con un login real** que el secreto correcto esté en uso (no es verificable sin credenciales reales del usuario).
**Alternativas consideradas:** Ninguna — es un valor que solo el proyecto Supabase del usuario puede proporcionar.
**Consecuencias:** Si el login en producción (`https://tfm-frontend-plum.vercel.app/login`) falla con 401 tras un signInWithPassword aparentemente exitoso, revisar primero `SUPABASE_JWT_SECRET` en Render antes que el código de `core/auth.py`.
**Revisión:** En cuanto el usuario complete un signup/login real en producción y confirme si los endpoints autenticados (`/api/v1/portfolios`, `/api/v1/user/me`) devuelven 200 en vez de 401.

### 2026-07-02 Finnhub free tier no soporta índices bursátiles nativos

**Estado:** Activa
**Contexto:** El Dashboard, el chat (contexto de mercado) y la importación de noticias usaban `^GSPC`/`^IXIC`/`^DJI` para mostrar S&P 500/NASDAQ/Dow Jones. Finnhub free tier responde `{"error":"Market data subscription required for CFD indices."}` para cualquier símbolo con `^` — los índices nativos requieren plan de pago.
**Decisión:** Sustituir por los ETFs que replican cada índice y sí están disponibles en el plan gratuito: `SPY` (S&P 500), `QQQ` (NASDAQ), `DIA` (Dow Jones). Mismas etiquetas visibles ("S&P 500", "NASDAQ", "Dow Jones"), ticker interno distinto.
**Alternativas consideradas:** Contratar plan de pago Finnhub (fuera de presupuesto TFM), usar otra API solo para índices (complejidad innecesaria para 3 valores).
**Consecuencias:** Cualquier código nuevo que necesite "el índice X" debe usar el ETF proxy, no el ticker `^`-prefijado. Los precios de ETF y el índice real difieren levemente (tracking error), aceptable para un dashboard informativo.
**Revisión:** Si se cambia de proveedor de datos de mercado a uno que sí incluya índices en el free tier.

### 2026-07-02 Next.js 16: useSearchParams() exige Suspense boundary

**Estado:** Activa
**Contexto:** `app/login/page.tsx` usaba `useSearchParams()` directamente en el componente de página (client component). Funcionaba en local con `next dev`/`next build` normal, pero **el build de producción en Vercel falló** en el paso de prerender estático: "useSearchParams() should be wrapped in a suspense boundary". Es un requisito de Next.js para el App Router al generar contenido estático — sin el boundary, el bailout a client-side rendering no está declarado explícitamente.
**Decisión:** Extraer la lógica a un componente interno (`LoginPageContent`) y envolver el export default en `<Suspense fallback={null}>`. Patrón estándar recomendado por Next.js.
**Alternativas consideradas:** Forzar la página a dinámica con `export const dynamic = "force-dynamic"` (descartado — pierde el prerender estático sin necesidad, esta página no depende de datos server-side).
**Consecuencias:** Cualquier página cliente futura que use `useSearchParams()` debe envolverse en `<Suspense>` o el build de producción fallará (aunque `next dev` no lo detecte).
**Revisión:** Ninguna — es un requisito permanente de Next.js App Router.

### 2026-07-01 Vulnerabilidades pre-existentes del stack base aceptadas en F-012

**Estado:** Activa
**Contexto:** Al instalar `@supabase/supabase-js` y `@supabase/ssr` para F-012, `npm install` reportó 9 vulnerabilidades (1 crítica, 5 altas, 3 moderadas). Análisis: TODAS son pre-existentes del stack base (Next.js ≤14.2.35, Vitest <1.6.1, Vite, glob, postcss, esbuild). Ninguna de `@supabase/*`.
**Decisión:** Aceptar deuda pre-existente en F-012. Candidato F-013 para upgrade de dependencias (Next 15 + Vitest 3.x).
**Alternativas consideradas:** Upgrade en F-012 (descartado — cambio de stack fuera de scope auth).
**Consecuencias:** Security-auditor clasifica hallazgos de deps pre-existentes como "Importante" no "Bloqueante". Ejecutar `npm audit` siempre en mini-GATE 0 para distinguir delta vs. base.
**Revisión:** Al abrir F-013 (upgrade deps frontend).
