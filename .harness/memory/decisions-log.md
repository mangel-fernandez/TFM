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

### 2026-07-01 Vulnerabilidades pre-existentes del stack base aceptadas en F-012

**Estado:** Activa
**Contexto:** Al instalar `@supabase/supabase-js` y `@supabase/ssr` para F-012, `npm install` reportó 9 vulnerabilidades (1 crítica, 5 altas, 3 moderadas). Análisis: TODAS son pre-existentes del stack base (Next.js ≤14.2.35, Vitest <1.6.1, Vite, glob, postcss, esbuild). Ninguna de `@supabase/*`.
**Decisión:** Aceptar deuda pre-existente en F-012. Candidato F-013 para upgrade de dependencias (Next 15 + Vitest 3.x).
**Alternativas consideradas:** Upgrade en F-012 (descartado — cambio de stack fuera de scope auth).
**Consecuencias:** Security-auditor clasifica hallazgos de deps pre-existentes como "Importante" no "Bloqueante". Ejecutar `npm audit` siempre en mini-GATE 0 para distinguir delta vs. base.
**Revisión:** Al abrir F-013 (upgrade deps frontend).
