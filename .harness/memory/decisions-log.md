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
