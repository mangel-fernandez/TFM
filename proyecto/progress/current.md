# Sesión actual — AI Portfolio Analyzer

> Bitácora **viva** de la sesión en curso. Actualizar en tiempo real, no al cerrar.
> Plantilla: `.harness/templates/proyecto/progress-current.md.template`
>
> Estado formal del pipeline: `.harness/workspace_state.md`
> Backlog de features: `features.json`

- **Feature en curso:** _ninguna_
- **feature_id (harness):** _ninguno_
- **Inicio sesión:** 2026-07-09
- **Agente activo:** orchestrator

## Plan

Sin feature activa. F-023 full-i18n-extraction cerrada por confirmación humana (ver `progress/history.md` 2026-07-09). Revisar `features.json` para próxima prioridad cuando el humano la indique.

## Bitácora

| Hora | Agente | Acción |
|---|---|---|
| 2026-07-09 | orchestrator | Detectado drift: `current.md`/`workspace_state.md` no reflejaban F-017..F-022 (ya done) ni el trabajo de F-023 (10 commits ya en `master`). Archivado en `progress/history.md`. |
| 2026-07-09 | orchestrator | Humano confirma F-023 terminada, con aviso de que nuevas features de UI deberán seguir incluyendo i18n. `features.json` F-023 → done. Regla añadida en `rules/proyecto.md`. |
| 2026-07-09 | orchestrator | Humano confirma `LLM_API_KEY`/`LLM_MODEL` ya configuradas en Render — chat agentic (F-014) operativo en producción. `workspace_state.md` §4 actualizado a RESUELTO. |
| 2026-07-09 | orchestrator | **Análisis integral harness+proyecto y lote de optimizaciones aplicado por orden humana** (CI/CD descartado por el humano: deploys manuales por límites Render free). Cambios clave: F-020 duplicada eliminada de features.json + check de IDs únicos en verify; **verify.ps1/.sh paso 5 reparado — llevaba sin ejecutar ninguna suite** (regex roto + sintaxis bash en PS 5.1); F-024 i18n-phase-2 y F-025 e2e-smoke registradas; `pool_pre_ping` en engine; `core/net.py` (IP real tras proxy para rate limiting); flag `db_auto_create`; HSTS; logging en main.py; borrados api/search.py y 3 scripts sueltos; requirements.lock.txt; cookie locale persistente 1 año; stack-tecnico.md realineado (auth ES256/JWKS, sin Zustand/React Query, embeddings HF API, §4/§7/§9). |
| 2026-07-09 | orchestrator | **Suite FE reparada (74 rojos → verde)**: la sesión i18n/F-023 (fuera de pipeline) dejó la suite rota — 3ª vez que ocurre este patrón. Fixes: mock global de next-intl en vitest.setup.ts (resuelve contra es.json real); mocks next/navigation en tests de LangSelector; literales realineados (Dashboard→Mi Panel, pesos objetivo, botón Calcular rebalanceo); R-018 sin userMe (el componente usa useLocale); **chat.test.tsx portado de la página /chat eliminada al FloatingAssistant** (4 tests R-008). Resultado: **BE 134 pass + 1 xfail; FE 178 pass + 2 skip; tsc limpio; ruff limpio; verify.ps1 completo en verde por primera vez.** |

| 2026-07-09 | orchestrator | **Lote commiteado y desplegado**: 5 commits (`9147897`..`bfd6822`) pusheados a `master`. El humano habilitó Auto-Deploy "On Commit" en Render → **verificado en vivo**: deploy automático en ~4m40s (marcador HSTS presente en prod). Smoke: 5 endpoints públicos → 200, `/portfolios` sin token → 401. Pendiente crónico de Render auto-deploy RESUELTO en `workspace_state.md` §4. |
| 2026-07-09 | orchestrator | **Bug reportado por el humano: "cerrar sesión no funciona" en producción (Vercel)**, luego ampliado a "+Nueva cartera, editar, borrar, añadir activo" también fallaban. Diagnóstico: NO es un bug de lógica — `handleLogout`/CRUD de portfolio están bien escritos y probados. Causa raíz real: los navegadores renderizan `<button>` con `cursor: default`, no `pointer` (a diferencia de `<a>`); solo 5/60 ficheros del frontend usaban `cursor-pointer` explícito. Fix de una línea en `app/globals.css` (`button:not(:disabled) { cursor: pointer }`) cubre los ~55 botones afectados de golpe, sin tocar lógica. Commit `11f30b8`. 178 tests FE siguen pasando. |
| 2026-07-09 | orchestrator | **Hallazgo crítico durante el diagnóstico: Vercel llevaba desde 2026-07-04 sin desplegar** (último `dpl_` documentado fue F-015/F-016/F-019). Todo lo posterior — F-017, F-018, F-020, F-021, **F-022 portfolio-workspace completo** (CRUD que el humano estaba probando), F-023 y este fix — nunca había llegado a producción. **Desplegado manualmente** vía `npx vercel --prod` desde la raíz del repo (procedimiento de `decisions-log.md` 2026-07-02, CLI ya autenticado y `.vercel/project.json` ya enlazado). Deploy `dpl_9VRBz7w6v41zTmrM7UFCQDY7waPw` READY → alias `tfm-frontend-plum.vercel.app`. Smoke: `/`, `/portfolio`, `/settings` → 200; HTML de `/portfolio` confirma la UI F-022 ("Nueva cartera") ya servida. |

| 2026-07-09 | orchestrator | **El humano corrigió el diagnóstico**: el bug real no era el cursor sino un "pointer-events trap" — el wrapper `fixed z-50` de `FloatingAssistant` quedaba siempre montado (solo oculto con opacity-0/scale-50), y su hitbox invisible capturaba clics del Topbar (z-30) inferior: logout, buscador, accesos rápidos. El humano ya lo había diagnosticado, corregido (`ec48f07`: pointer-events-none en el wrapper + pointer-events-auto en FAB/ventana) y documentado en `docs/f-032_global_ai_widget.spec.md` (retrospectiva) y redesplegado manualmente a Vercel — todo **fuera de esta sesión**. Verificado por el orchestrator: (1) el bundle servido en producción contiene el patrón corregido; (2) barrido de otros overlays (GlobalSearch, NotificationsPanel, RequireAuthModal, AddAssetModal) sin el mismo riesgo — todos usan montaje condicional; (3) mi fix de cursor-pointer (11f30b8) seguía siendo válido como mejora aparte, no como causa raíz. |
| 2026-07-09 | orchestrator | **F-032 registrada retroactivamente en `features.json`** (mismo patrón que F-011: implementada sin pipeline harness). Spec reubicado de `docs/f-032_global_ai_widget.spec.md` a `docs/specs/global-ai-widget.md` (convención del proyecto) vía `git mv`; corregida una imprecisión del documento (decía "sin Jest configurado" — el proyecto usa Vitest con 178 tests; el problema real es que ningún test jsdom puede detectar bugs de layout/pointer-events, solo un E2E real — reforzado el enlace con F-025). `security_applies: false` (widget de UI puro, reutiliza backend ya auditado en F-014). |

| 2026-07-09 | orchestrator | **Revisión de código a petición del humano** ("revisar código del proyecto, dime en detalle si es necesario implementar algo"). Backend: ownership/IDOR correcto en todo el CRUD (portfolios/assets/alerts/watchlist), validación de argumentos del modelo sólida en `chat_tools.py`. Hallazgo mayor: **las alertas de precio nunca se disparaban** — CRUD completo pero sin ningún evaluador que comparase precio actual vs `threshold`; `triggered_at` nunca se rellenaba, `NotificationsPanel` "Alertas" siempre vacía (gap arrastrado desde F-011, pasó desapercibido incluso en la auditoría retroactiva y en los Gates de F-017). 4 bugs menores concretos: limiter de `portfolios.py` sin el fix `client_ip` (se me pasó al arreglar `chat.py`), llamada muerta a Finnhub en `wealth_service.stress_test`, `AddAssetModal.tsx` sin guarda de respuestas fuera de orden (a diferencia de `GlobalSearch.tsx`), falta `rollback()` en `watchlist.py` tras `IntegrityError`. |
| 2026-07-09 | orchestrator | **Aplicados los 4 fixes concretos** (commit `7e26b2f`): `client_ip` en `portfolios.py`, código muerto eliminado en `wealth_service.py`, `seqRef` añadido en `AddAssetModal.tsx`, `rollback()` en `watchlist.py`. 134 BE + 1 xfail, 178 FE + 2 skip, tsc/ruff limpios. |
| 2026-07-09 | orchestrator | **F-033 lazy-alert-evaluation implementada** (el humano eligió evaluación perezosa frente a cron externo, tras explicarle el trade-off). `alerts_service.evaluate_alerts()`: SELECT de alertas activas no disparadas → `_get_quote` por símbolo (cacheado, return_exceptions=True) → compara price_above/price_below/abs(change_pct)≥threshold → UPDATE triggered_at+is_active por cada disparo. Enganchado en `GET /alerts` (`api/alerts.py`), sin scheduler en segundo plano (Render free duerme sin tráfico). 6 tests nuevos en `test_alerts.py`. **Limitación documentada**: no es tiempo real (solo se evalúa cuando el usuario ya consulta `/alerts`) y **no existe todavía UI para crear alertas** — la evaluación queda inerte hasta que se añada ese formulario. Registrada como F-033 en `features.json` (sdd:false, security_applies:false). 140 tests BE + 1 xfail. |

## Próximo paso

Esperar siguiente instrucción del humano. Pendiente de decisión: ¿se construye la UI para crear alertas (necesaria para que F-033 sirva de algo)? Backlog abierto sin feature activa: F-024 (i18n fase 2), F-025 (e2e-smoke).

## Bloqueos

Ninguno de código. Pendiente operativo restante: Supabase Email Templates (ver `workspace_state.md` §4). `LLM_API_KEY`/`LLM_MODEL` en Render y auto-deploy Render/Vercel ya resueltos (2026-07-09). F-033 queda funcionalmente inerte sin UI de creación de alertas — ver nota arriba.
