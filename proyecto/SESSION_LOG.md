# Session Log — AI Portfolio Analyzer

> Actualizado: 2026-07-02
> Nota: no confiar en este fichero para secretos reales — solo referencias
> de dónde obtenerlos. Los valores reales viven en `.env` (local, gitignored)
> y en los paneles de Render/Vercel/Supabase (producción).

---

## 1. Repository

- GitHub: `https://github.com/mangel-fernandez/TFM`
- Branch: `master`
- Project root del repo Git: raíz del monorepo
- Root real de la app: `proyecto/` (backend en `proyecto/src/backend`, frontend en `proyecto/src/frontend`)

## 2. Servicios & URLs de producción

| Service    | URL                                                 | Dashboard                                                        |
| ---------- | ---------------------------------------------------- | ------------------------------------------------------------------ |
| Frontend   | https://tfm-frontend-plum.vercel.app                 | https://vercel.com/tfmbigschool/tfm-frontend                       |
| Backend    | https://tfm-backend-jeyv.onrender.com                | https://dashboard.render.com/web/srv-d8ur04flk1mc7388ev20          |
| API Health | https://tfm-backend-jeyv.onrender.com/api/v1/health  | `{"status":"ok","service":"AI Portfolio Analyzer"}`                |
| Supabase   | https://vlbvygcamdqnxyvizuyk.supabase.co             | https://supabase.com/dashboard/project/vlbvygcamdqnxyvizuyk        |

**Nota Render free tier:** el backend "duerme" tras ~15 min sin tráfico. El primer request tras dormir tarda 30-60s (cold start) — es normal, no es un fallo.

## 3. Estado del auto-deploy (IMPORTANTE, leer antes de cualquier despliegue)

| Servicio | Auto-deploy en `git push` a `master` | Verificado |
| -------- | ------------------------------------- | ---------- |
| Render (backend) | ✅ Funciona | Confirmado 2026-07-02 (rutas nuevas F-011 respondían tras push sin intervención manual) |
| Vercel (frontend) | ❌ **NO dispara** | Confirmado 2026-07-02 — tras `git push`, el listado de Deployments no mostraba ningún build nuevo. Causa exacta sin diagnosticar (¿integración Git desconectada? ¿webhook roto?). Revisar Settings → Git en el dashboard. |

### Procedimiento de deploy manual del frontend (mientras el auto-deploy siga roto)

```bash
# 1. Instalar CLI (una vez, vía npx no requiere instalación global)
cd <raíz del repo>   # NO dentro de proyecto/src/frontend — ver nota abajo
npx vercel login     # abre navegador, login interactivo (no automatizable)

# 2. Enlazar el proyecto en la RAÍZ del repo (si no existe ya .vercel/project.json ahí)
#    El mismo projectId/orgId que proyecto/src/frontend/.vercel/project.json:
#    {"projectId":"prj_6guhT3gxovAzRewl2cJ4uB4CbPf5","orgId":"team_x5NfxjGR0rFDjJcnfe4lno8x","projectName":"tfm-frontend"}

# 3. Deploy a producción
npx vercel --prod
```

**⚠️ Bug de ruta duplicada:** si ejecutas `vercel --prod` estando dentro de `proyecto/src/frontend` (en vez de la raíz del repo), el CLI añade el "Root Directory" configurado en el dashboard (`proyecto/src/frontend`) sobre el cwd actual, produciendo un path inexistente tipo `.../frontend/proyecto/src/frontend`. Siempre ejecutar desde la raíz del repo.

**Root Directory en Vercel:** `Settings → Build and Deployment → Root Directory` = `proyecto/src/frontend`. Sin esto configurado, el build falla o usa la carpeta equivocada (el repo es un monorepo, el frontend está anidado).

## 4. Variables de entorno — dónde obtenerlas

| Variable | Dónde se usa | Dónde obtenerla |
| -------- | ------------ | ---------------- |
| `DATABASE_URL` / `DATABASE_URL_SYNC` | Backend (SQLAlchemy) | Supabase → Settings → Database → Connection string (usar el pooler si el host solo tiene IPv6 y el entorno no lo soporta) |
| `SUPABASE_URL` | Backend + Frontend | Supabase → Settings → API → Project URL |
| `SUPABASE_KEY` (= `NEXT_PUBLIC_SUPABASE_ANON_KEY` en frontend) | Backend + Frontend | Supabase → Settings → API → Project API keys → `anon` `public` — segura de exponer en cliente (RLS protege) |
| `SUPABASE_JWT_SECRET` | Backend (`core/auth.py`, verifica firma HS256 de tokens de sesión) | Supabase → Settings → API → **JWT Settings → "JWT Secret"** (cadena aleatoria plana, **NO** un JWT con puntos — error común, ver `decisions-log.md` 2026-07-02) |
| `SUPABASE_SERVICE_ROLE_KEY` | Backend (`api/user.py`, endpoints GDPR) | Supabase → Settings → API → Project API keys → `service_role` `secret` — **nunca** en frontend/Vercel |
| `FINNHUB_API_KEY` | Backend (market data) | https://finnhub.io dashboard (free tier: 60 req/min, sin índices `^`-prefijados — ver decisión ETF proxy) |
| `LLM_API_KEY` | Backend (chat agentic F-014) | https://build.nvidia.com — key gratuita (1.000 créditos, 40 req/min). **Vacía actualmente**, el chat no funciona sin ella. Sustituye a `ANTHROPIC_API_KEY` (retirada en F-014) |
| `LLM_BASE_URL` / `LLM_MODEL` | Backend (opcionales, con defaults) | Defaults: `https://integrate.api.nvidia.com/v1` + `openai/gpt-oss-120b`. Para usar Anthropic: su endpoint de compatibilidad OpenAI + modelo Claude |
| `CORS_ORIGINS` | Backend (Render) | `["http://localhost:3000","https://tfm-frontend-plum.vercel.app"]` |
| `NEXT_PUBLIC_API_URL` | Frontend | `https://tfm-backend-jeyv.onrender.com/api/v1` en prod, `http://localhost:8000/api/v1` en local |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Frontend (build-time, requerido desde F-012) | Mismos valores que `SUPABASE_URL`/`SUPABASE_KEY` del backend |

**Checklist de estado (2026-07-02, sin verificación remota posible sin credenciales del usuario):**
- [x] Render: `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_KEY`, `CORS_ORIGINS`, `NEXT_PUBLIC_API_URL` (confirmados en sesión previa)
- [ ] Render: `SUPABASE_JWT_SECRET` — usuario confirma haberlo actualizado, **no verificado con login real**
- [ ] Render: `SUPABASE_SERVICE_ROLE_KEY` — mismo estado
- [ ] Render: `LLM_API_KEY` — pendiente, crearla gratis en build.nvidia.com (F-014; sin ella el chat responde "no configurado")
- [x] Vercel: `NEXT_PUBLIC_API_URL` (confirmado sesión previa)
- [x] Vercel: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` — usuario confirma añadidas (2026-07-02), build de producción las usa correctamente (verificado: ya no aparece el error "NEXT_PUBLIC_SUPABASE_URL is required" que aparecía antes)

## 5. Features implementadas (ver `features.json` para detalle completo)

F-001 a F-014, todas `done`. Resumen de las más recientes:
- **F-011** (v1.6 refactor): migración Finnhub, auth Supabase JWT+RLS backend, portfolio CRUD, wealth management (stress-test/rebalance), chat RAG+alertas, diseño Stitch, XGBoost dispersion lab
- **F-012** (auth-frontend): login/signup/onboarding/profile, AuthProvider+useAuth, interceptor JWT, CTAs contextuales, GDPR export/delete
- **F-013** (upgrade-deps): Next 14→16.2.9, React 18→19.2.7, Vitest 1→4.1.9, eslint 8→10.6.0. CVEs 9→2
- **F-014** (agentic-chat): chat con tool use nativo (6 tools de solo lectura) + streaming SSE (`POST /chat/stream`), proveedor LLM agnóstico (SDK openai; default NVIDIA NIM `gpt-oss-120b` gratis). SDK anthropic retirado; heurísticas de keywords eliminadas

## 6. Issues & Fixes (histórico, más reciente primero)

| # | Fecha | Issue | Síntoma | Causa raíz | Fix |
|---|-------|-------|---------|------------|-----|
| 8 | 2026-07-02 | Chat colgado con gpt-oss-120b | Timeouts >90s en NVIDIA NIM (verificado con curl/httpx: no es la clave, ni cabeceras, ni rate limit propio) | Congestión del pool free-tier compartido del modelo 120b — encola en vez de devolver 429 | `LLM_MODEL=openai/gpt-oss-20b` (responde 1-3s, mismo tool calling). Cambiar solo la env var; alternativa: `meta/llama-3.3-70b-instruct` |
| 7 | 2026-07-02 | Clave NVIDIA rechazada (403) | `PermissionDeniedError: Authorization failed` | Se copió la versión **enmascarada** (`nvapi-...XXX`) del listado de claves — la clave completa solo se muestra al generarla | Generar clave nueva en build.nvidia.com y copiarla del diálogo de creación |
| 6 | 2026-07-02 | Vercel Git auto-deploy no dispara | `git push` no genera deployment nuevo | Sin diagnosticar — integración Git posiblemente desconectada | Deploy manual vía `npx vercel --prod` (ver §3) |
| 5 | 2026-07-02 | Build Vercel falla en `/login` | `useSearchParams() should be wrapped in a suspense boundary` | Next.js 16 exige `<Suspense>` para prerender estático con `useSearchParams()` en client components | Extraído a componente interno + `<Suspense>` en `app/login/page.tsx` |
| 4 | 2026-07-02 | Índices de mercado vacíos en Dashboard | Sección "Mercado" sin datos | Finnhub free tier rechaza `^GSPC`/`^IXIC`/`^DJI` (`"Market data subscription required for CFD indices"`) | Sustituidos por ETFs equivalentes `SPY`/`QQQ`/`DIA` en `page.tsx`, `news/page.tsx`, `chat_service.py` |
| 3 | 2026-06-25 | Invalid `yf.set_session()` | Deploy `update_failed` en Render | Función no existe en yfinance 1.4.1 | Revertido — yfinance 1.4.1 usa `curl_cffi` nativamente |
| 2 | 2026-06-25 | yfinance bloqueado por Yahoo | `503 Servicio de datos no disponible` | IP range de Render bloqueado / sin TLS fingerprint | Añadido `curl_cffi` a `requirements.txt` |
| 1 | 2026-06-25 | CORS block | `Failed to fetch` en navegador | Backend CORS solo permitía `localhost:3000` | `CORS_ORIGINS` env var en Render |

## 7. Endpoints backend disponibles (`/api/v1`, ver `stack-tecnico.md` §7 para el inventario completo y actualizado)

Rutas nuevas desde F-011 no listadas en versiones anteriores de este doc: `/portfolios` (CRUD completo, auth requerida), `/alerts`, `/quant/dispersion/{symbol}`, `/user/*` (perfil, preferencias, GDPR export/delete). Desde F-014: `POST /chat/stream` (SSE — eventos `delta`/`tool`/`error`/`done`; mismos límites que `/chat`).

## 8. Rutas frontend

| Página | URL producción | Auth |
|--------|-----------------|------|
| Dashboard | https://tfm-frontend-plum.vercel.app | No |
| Login | https://tfm-frontend-plum.vercel.app/login | No |
| Signup | https://tfm-frontend-plum.vercel.app/signup | No |
| Onboarding | https://tfm-frontend-plum.vercel.app/onboarding | Sí (redirige a login) |
| Perfil | https://tfm-frontend-plum.vercel.app/profile | Sí (redirige a login) |
| Cartera | https://tfm-frontend-plum.vercel.app/portfolio | No (análisis ad-hoc) |
| Noticias | https://tfm-frontend-plum.vercel.app/news | No |
| Comparador | https://tfm-frontend-plum.vercel.app/compare | No |
| Asistente IA | https://tfm-frontend-plum.vercel.app/chat | Opcional (rate limit si no auth) |
| Riesgos | https://tfm-frontend-plum.vercel.app/risk | No |
| Quant lab | https://tfm-frontend-plum.vercel.app/lab | No |
| Ficha de activo | https://tfm-frontend-plum.vercel.app/asset/{ticker} | No |

## 9. Verificación pendiente (requiere acción humana, ningún agente puede hacerlo sin credenciales reales)

1. **Signup/login real en producción** — confirmar que `SUPABASE_JWT_SECRET` correcto en Render hace que `/api/v1/user/me` y `/api/v1/portfolios` devuelvan 200 tras login (no 401)
2. **Reconectar/diagnosticar Vercel Git auto-deploy** (Settings → Git)
3. **Proveer `ANTHROPIC_API_KEY`** en Render para que el chat funcione
4. **Configurar Supabase Email Templates** para el flujo de verificación de email del signup
