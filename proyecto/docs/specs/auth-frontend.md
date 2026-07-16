# Spec: Frontend de autenticación Supabase (F-012)

> Feature: `auth-frontend` · `features.json` id F-012
> Plantilla: `.harness/templates/proyecto/spec-bdd.md.template`
> Estado: integrada → GATE 1
> Autor: spec-architect · Fecha: 2026-06-30 (2ª pasada, integra `progress/design_frontend_auth.md` y `progress/db_auth.md`)

---

## Contexto

El backend de autenticación (F-011) está operativo y auditado: `core/auth.py` verifica JWTs HS256 emitidos por Supabase mediante `get_current_user` y `get_optional_user`, y las tablas `user_profiles`, `user_preferences`, `portfolios`, `portfolio_assets`, `analysis_history` y `alerts` tienen RLS activa con políticas `auth.uid() = user_id`. Sin embargo, el frontend no tiene **ninguna pieza** de autenticación: no existe cliente Supabase, no hay páginas `/login` ni `/signup`, el botón "Iniciar sesión" del Topbar es un `<button>` decorativo sin `onClick`, no hay hook de sesión, y `lib/api.ts` no adjunta `Authorization: Bearer` en sus requests. Esto deja inalcanzable todo el backend protegido: un usuario no puede registrarse, iniciar sesión ni persistir carteras, y la auditoría del producto (Fix V-22, §12) marca esta brecha como **bloqueante** para los flujos §5.1 (registro), §5.2 (login) y §5.3 (gestión de cartera).

Esta feature cubre íntegramente la sección **A.2 Frontend** del checklist Fase A del documento de requisitos v1.6, más los dos endpoints GDPR pendientes de A.1 backend (`DELETE /api/user/account` y `GET /api/user/export`), incluidos por decisión humana cerrada en `progress/pre_action_auth_frontend.md` (TFM debe ser aplicación real).

---

## Requerimientos

- **R-001:** Cliente Supabase frontend operativo — singleton browser client con `createBrowserClient`, parametrizado por `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`, fallando ruidosamente en build/runtime si faltan.
- **R-002:** Contexto/hook de sesión React (`useAuth()`) que expone `user`, `session`, `isLoading`, `signInWithPassword`, `signUp`, `signOut`, y se mantiene sincronizado vía `onAuthStateChange`. *(`signInWithOtp` formó parte del contrato hasta el 2026-07-16, retirado con magic link.)*
- **R-003:** Página `/signup` con email + contraseña (≥8 caracteres, ≥1 mayúscula, ≥1 número), checkbox de aceptación de Política de Privacidad **obligatorio y no pre-marcado**, checkbox opcional de comunicaciones, y redirección a una pantalla de "verifica tu email" tras éxito.
- **R-004:** Página `/login` con autenticación por email + contraseña, mensajes de error claros, redirección a la página de origen tras éxito (parámetro `?next=`), y enlace a `/signup`. *(El método magic link, previsto originalmente, se retiró por decisión humana el 2026-07-16 — ver R-004.2/R-004.6.)*
- **R-005:** Topbar reactivo a sesión — extracción del Topbar inline en `app/layout.tsx` a `components/Topbar.tsx` (`"use client"`); muestra "Iniciar sesión" → `/login` para Guest; muestra avatar + menú con "Perfil" y "Cerrar sesión" para usuario autenticado; reacciona en tiempo real a cambios de sesión.
- **R-006:** Interceptor JWT en `lib/api.ts` que adjunta `Authorization: Bearer <access_token>` cuando hay sesión válida, usando `supabase.auth.getSession()` antes de cada request para garantizar token vigente (refresh automático gestionado por la SDK), y omite el header para Guests.
- **R-007:** Onboarding `/onboarding` de 3 pasos post-registro (paso 1: divisa base; paso 2: perfil de riesgo; paso 3: importar cartera o saltar) con navegación "Anterior" / "Siguiente" / "Saltar paso" en cada paso y "Saltar todo" disponible desde el primer paso; persistencia en `user_profiles` y `user_preferences` vía endpoints `PATCH /api/user/profile` y `PATCH /api/user/preferences`. La bandera `user_preferences.onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE` (columna nueva añadida en esta feature) controla si el sistema fuerza la redirección a `/onboarding` o no.
- **R-008:** Página `/profile` con datos básicos del usuario (email, fecha de registro, divisa, perfil de riesgo) cargados vía `GET /api/user/me`, edición inline de divisa y perfil de riesgo vía `PATCH /api/user/profile`, y botón "Cerrar sesión" que limpia la sesión y redirige a `/`.
- **R-009:** CTA contextuales (§2.4) y rutas protegidas — Guest que pulsa "Guardar cartera", "Exportar PDF", o accede a `/lab` u otras secciones auth-only ve un modal in-page (`RequireAuthModal`) o redirección dura a `/login?next=` apuntando a la acción interrumpida; usuario autenticado completa la acción sin fricción.
- **R-010a:** `DELETE /api/user/account` (GDPR derecho al olvido) — el backend verifica `jwt.sub == user_id`, invoca `supabase.auth.admin.delete_user(uid)` con `SUPABASE_SERVICE_ROLE_KEY` (variable nueva en `.env` backend, NUNCA `NEXT_PUBLIC_*`), y deja que `ON DELETE CASCADE` borre `user_profiles`, `user_preferences`, `portfolios`, `portfolio_assets`, `analysis_history`, `alerts` y `chat_history`. Devuelve HTTP 204.
- **R-010b:** `GET /api/user/export` (GDPR portabilidad) — devuelve JSON estructurado con `profile`, `preferences`, `portfolios` (con `assets` anidados), `analysis_history`, `alerts`, `chat_history`, más subset público de `auth.users` (id, email, created_at), `exported_at` y `version: "1.0"`. Implementación: 6 queries paralelas `WHERE user_id = $1` con `asyncio.gather`. Sin paginación ni streaming en MVP (~300 KB worst-case). `Content-Disposition: attachment; filename="portfolio-export-{date}.json"`.
- **R-011:** Endpoints user CRUD — `GET /api/user/me` (devuelve `{profile, preferences}` con lazy upsert `ON CONFLICT DO NOTHING` para usuarios sin fila aún), `PATCH /api/user/profile` (whitelist `{display_name, currency, risk_profile}`), `PATCH /api/user/preferences` (whitelist `{theme, language, default_portfolio_id, onboarding_completed}`). Todos bajo `get_current_user`. Modelos SQLAlchemy `UserProfile` y `UserPreferences` se crean en esta feature (hoy solo existe `models/news.py`). Repite lección F-011 SEC-01: whitelist obligatoria, sin `text()` con interpolación.

---

## Escenario: R-001 — Cliente Supabase operativo

### R-001.1 — Inicialización con variables de entorno presentes

**Dado** que `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` están definidas en el entorno de ejecución
**Cuando** cualquier componente cliente importa el cliente Supabase desde `lib/supabase.ts`
**Entonces** obtiene una instancia inicializada (no `null`, no excepción), reutilizada en sucesivas importaciones (singleton, no se crean clientes duplicados).

### R-001.2 — Falta de variables de entorno

**Dado** que `NEXT_PUBLIC_SUPABASE_URL` o `NEXT_PUBLIC_SUPABASE_ANON_KEY` no están definidas
**Cuando** se intenta inicializar el cliente Supabase
**Entonces** se lanza un error explícito que nombra la variable faltante, observable en consola del servidor de desarrollo y en la build de producción (no se permite arrancar con cliente "vacío").

### R-001.3 — Sólo la clave anónima nunca expone privilegios

**Dado** el cliente Supabase del frontend
**Cuando** se inspecciona la configuración con la que se inicializa
**Entonces** sólo se usa la `anon key` pública (nunca `service_role`), y todas las operaciones futuras dependen de RLS para autorización de datos.

---

## Escenario: R-002 — Hook/contexto de sesión

### R-002.1 — Estado inicial sin sesión

**Dado** un usuario Guest que carga la aplicación por primera vez
**Cuando** un componente cliente lee `useAuth()`
**Entonces** obtiene `{ user: null, session: null, isLoading: false }` tras la hidratación inicial, y `isLoading` es `true` sólo mientras se resuelve la sesión persistida (si la hay).

### R-002.2 — Login refleja sesión inmediatamente

**Dado** un Guest con `useAuth()` consumido en el árbol
**Cuando** se invoca `signInWithPassword({ email, password })` y la respuesta de Supabase es exitosa
**Entonces** dentro del mismo ciclo de actualización, todos los consumidores de `useAuth()` reciben el nuevo `user` y `session` sin necesidad de recargar la página.

### R-002.3 — Logout limpia sesión globalmente

**Dado** un usuario autenticado consumido por múltiples componentes
**Cuando** se invoca `signOut()`
**Entonces** todos los consumidores de `useAuth()` reciben `user: null` y `session: null` sincronizadamente, y la persistencia local de Supabase queda vacía.

### R-002.4 — Suscripción a `onAuthStateChange` se limpia al desmontar

**Dado** el provider de `AuthContext` montado al inicio de la app
**Cuando** se desmonta (por ejemplo, en tests)
**Entonces** la suscripción a `onAuthStateChange` se cancela y no se producen actualizaciones de estado en componentes desmontados.

### R-002.5 — Errores de auth se propagan al llamador

**Dado** un Guest invocando `signInWithPassword({ email, password })`
**Cuando** Supabase responde con error (credenciales inválidas, email no verificado, red caída)
**Entonces** la promesa retornada por `signInWithPassword` rechaza o resuelve con un objeto de error explícito que el componente llamador puede mostrar al usuario; el estado de sesión global no cambia.

---

## Escenario: R-003 — Página `/signup`

### R-003.1 — Registro exitoso happy path

**Dado** un Guest en `/signup` con un email no registrado
**Cuando** introduce email válido, contraseña que cumple las reglas (≥8 caracteres, ≥1 mayúscula, ≥1 número), marca el checkbox de Política de Privacidad y pulsa "Crear cuenta"
**Entonces** se invoca `supabase.auth.signUp` con `email`, `password` y metadata mínima (`accepted_marketing` booleano), y al recibir éxito el usuario es redirigido a una vista de confirmación que indica "Revisa tu email para verificar la cuenta".

### R-003.2 — Validación cliente de contraseña

**Dado** un Guest en `/signup` rellenando el formulario
**Cuando** introduce una contraseña que no cumple alguna de las reglas (longitud, mayúscula, dígito)
**Entonces** se muestra un mensaje de validación específico junto al campo antes de enviar al servidor; el botón de envío permanece deshabilitado mientras no se cumplan todas las reglas.

### R-003.3 — Consentimiento GDPR obligatorio

**Dado** un Guest en `/signup` con email y contraseña válidos
**Cuando** intenta enviar el formulario sin marcar el checkbox de Política de Privacidad
**Entonces** el envío se bloquea con un mensaje que exige aceptar la política para continuar; el checkbox **no está pre-marcado** al cargar la página.

### R-003.4 — Email ya registrado

**Dado** un Guest en `/signup` introduciendo un email que ya existe en Supabase Auth
**Cuando** intenta crear la cuenta
**Entonces** se muestra un mensaje neutro ("Este email ya está registrado. ¿Quieres iniciar sesión?") con enlace directo a `/login`; no se revela información sensible sobre la cuenta existente.

### R-003.5 — Email inválido

**Dado** un Guest en `/signup`
**Cuando** introduce un email con formato inválido y pulsa enviar
**Entonces** se muestra error de formato antes de la llamada de red.

### R-003.6 — Política de privacidad enlazada

**Dado** un Guest en `/signup`
**Cuando** observa el texto del checkbox de privacidad
**Entonces** el texto contiene un enlace navegable a la página/sección de Política de Privacidad (puede ser un placeholder `/privacy` para el MVP) y al disclaimer obligatorio (§3.5: "Esta aplicación... no constituye asesoramiento financiero").

---

## Escenario: R-004 — Página `/login`

### R-004.1 — Login email+password happy path

**Dado** un usuario registrado con email verificado en `/login`
**Cuando** introduce email + contraseña correctas y pulsa "Iniciar sesión"
**Entonces** la sesión se establece, `useAuth()` refleja el nuevo usuario, y se redirige a la ruta indicada por el parámetro `?next=` o, en su ausencia, a `/`.

### R-004.2 — Magic link happy path `[RETIRADO 2026-07-16]`

> Retirado por decisión humana: la aplicación no ofrece magic link. El rediseño
> Stitch de LoginCard (2026-07-02) eliminó la pestaña; la discrepancia quedó
> documentada el 2026-07-04 y se resolvió el 2026-07-16 retirando el requisito
> (en lugar de restaurar la UI). `MagicLinkForm.tsx`, `signInWithOtp` en
> `AuthProvider` y los tests asociados fueron eliminados. La recuperación de
> acceso se cubre con el flujo de "Olvidé mi contraseña" (`resetPasswordForEmail`).

### R-004.3 — Credenciales inválidas

**Dado** un usuario en `/login` introduciendo email correcto + contraseña incorrecta
**Cuando** envía el formulario
**Entonces** se muestra un mensaje neutro ("Email o contraseña incorrectos") sin distinguir cuál de los dos falla; la sesión no cambia.

### R-004.4 — Email no verificado

**Dado** un usuario que se registró pero no ha verificado su email
**Cuando** intenta iniciar sesión con email + contraseña correctas
**Entonces** se muestra un mensaje específico ("Verifica tu email antes de iniciar sesión") con opción de reenviar email de verificación.

### R-004.5 — Redirección al destino interrumpido

**Dado** un Guest redirigido a `/login?next=%2Fportfolio%2Fnew` desde un CTA contextual
**Cuando** completa el login con éxito
**Entonces** es redirigido a `/portfolio/new` y no a la raíz; el parámetro `next` se sanea en cliente para prevenir open-redirect (sólo se permiten rutas internas que empiecen por `/`).

### R-004.6 — Magic link de cuenta inexistente `[RETIRADO 2026-07-16]`

> Retirado junto con R-004.2 (magic link descartado). La propiedad de no
> enumeración de usuarios se mantiene en los flujos vigentes: login con
> credenciales inválidas (R-004.3) y recuperación de contraseña usan mensajes
> neutros que no revelan si la cuenta existe.

### R-004.7 — Error de red durante el login

**Dado** un usuario en `/login` con la red caída
**Cuando** envía el formulario
**Entonces** se muestra un mensaje "No se pudo conectar, inténtalo de nuevo"; el botón vuelve a estar habilitado tras el fallo.

---

## Escenario: R-005 — Topbar reactivo a sesión

### R-005.1 — Extracción a client component

**Dado** el `RootLayout` actual con el Topbar definido inline como Server Component
**Cuando** se completa la refactorización
**Entonces** el Topbar vive en `components/Topbar.tsx` con `"use client"`, se importa desde `app/layout.tsx`, y `RootLayout` sigue siendo Server Component (los proveedores cliente — Auth, React Query, etc. — se envuelven en `components/Providers.tsx` y se insertan en el árbol sin convertir el layout raíz).

### R-005.2 — Vista Guest

**Dado** un usuario sin sesión
**Cuando** carga cualquier página
**Entonces** el Topbar muestra un enlace "Iniciar sesión" navegable a `/login` (no un `<button>` sin handler); ningún avatar ni menú de usuario es visible.

### R-005.3 — Vista autenticada

**Dado** un usuario con sesión activa
**Cuando** carga cualquier página
**Entonces** el Topbar muestra un avatar (iniciales del email si no hay `display_name`) y un menú desplegable con dos opciones mínimas: "Perfil" → `/profile`, "Cerrar sesión" → ejecuta `signOut()` y redirige a `/`.

### R-005.4 — Transición de Guest a autenticado en caliente

**Dado** un usuario Guest mirando el Topbar
**Cuando** completa el login en una pestaña paralela
**Entonces** el Topbar de la pestaña original refleja el cambio sin recarga manual (gracias a `onAuthStateChange` + storage events de Supabase).

### R-005.5 — Logout desde el menú

**Dado** un usuario autenticado con el menú desplegable abierto
**Cuando** pulsa "Cerrar sesión"
**Entonces** la sesión se cierra, el Topbar vuelve a la vista Guest dentro de un ciclo de render, y se redirige a `/`.

---

## Escenario: R-006 — Interceptor JWT en `lib/api.ts`

### R-006.1 — Request autenticado con token vigente

**Dado** un usuario autenticado con sesión válida
**Cuando** se invoca cualquier helper de `api` (por ejemplo `api.analyzePortfolio(...)`)
**Entonces** la request HTTP sale con header `Authorization: Bearer <access_token>`, donde `<access_token>` proviene de `supabase.auth.getSession()` evaluado justo antes del fetch.

### R-006.2 — Request de Guest no lleva header

**Dado** un Guest sin sesión
**Cuando** invoca un helper de `api` que apunta a un endpoint público (por ejemplo `api.assetDetail("AAPL")`)
**Entonces** la request sale sin header `Authorization`; el endpoint público responde 200 con datos.

### R-006.3 — Refresh transparente antes de expirar

**Dado** un usuario cuyo `access_token` está a punto de expirar
**Cuando** invoca un helper de `api`
**Entonces** Supabase refresca el token automáticamente (SDK), `getSession()` devuelve el token nuevo, y la request sale con el token vigente sin que el componente llamador lo perciba.

### R-006.4 — 401 desde el backend tras token expirado/invalidado

**Dado** un usuario cuyo token ha sido invalidado servidor-arriba (logout en otro dispositivo, revocación)
**Cuando** invoca un helper de `api` y el backend responde 401
**Entonces** el helper rechaza con un error tipado/identificable como "no autenticado", el frontend dispara `signOut()` para limpiar la sesión local y redirige a `/login?next=<ruta-actual>`.

### R-006.5 — Retry de red existente sigue funcionando

**Dado** el comportamiento actual de `fetchApi` (3 reintentos con backoff lineal ante `TypeError`)
**Cuando** se añade el interceptor JWT
**Entonces** la lógica de reintentos sigue activa para errores de red, y el token se vuelve a leer en cada intento (no se cachea el header durante reintentos largos).

---

## Escenario: R-007 — Onboarding 3 pasos

### R-007.1 — Entrada tras verificar email

**Dado** un usuario que acaba de verificar su email y aterriza autenticado
**Cuando** carga la app por primera vez tras la verificación
**Entonces** es redirigido a `/onboarding` paso 1 (divisa), salvo que `user_preferences.onboarding_completed = TRUE` (usuario que ya completó o saltó el onboarding).

### R-007.2 — Paso 1 divisa base

**Dado** un usuario en `/onboarding` paso 1
**Cuando** selecciona una divisa (EUR, USD, GBP, CHF, JPY) y pulsa "Siguiente"
**Entonces** se persiste en `user_profiles.currency` vía `PATCH /api/user/profile` y se navega al paso 2; si pulsa "Saltar paso", se navega al paso 2 sin persistir.

### R-007.3 — Paso 2 perfil de riesgo

**Dado** un usuario en `/onboarding` paso 2
**Cuando** selecciona un perfil (`conservative` / `moderate` / `aggressive`) y pulsa "Siguiente"
**Entonces** se persiste en `user_profiles.risk_profile` vía `PATCH /api/user/profile` y se navega al paso 3; "Anterior" vuelve al paso 1; "Saltar paso" continúa sin persistir.

### R-007.4 — Paso 3 importar cartera

**Dado** un usuario en `/onboarding` paso 3
**Cuando** elige importar (CSV/JSON/manual) y completa el flujo
**Entonces** se crea la cartera vía endpoint existente, se invoca `PATCH /api/user/preferences {onboarding_completed: true}` y se redirige a `/portfolio/<id>`; si pulsa "Saltar paso" o "Finalizar sin cartera", se invoca `PATCH /api/user/preferences {onboarding_completed: true}` y se redirige a `/` (dashboard).

### R-007.5 — "Saltar todo" desde paso 1

**Dado** un usuario en `/onboarding` paso 1 (sin haber tocado ningún campo)
**Cuando** pulsa "Saltar onboarding"
**Entonces** se invoca `PATCH /api/user/preferences {onboarding_completed: true}` (única persistencia: la bandera), se redirige a `/`, y en logins futuros R-007.1 detecta `onboarding_completed = TRUE` y NO fuerza redirección a `/onboarding`.

### R-007.5b — "Saltar todo" desde paso 2 o 3

**Dado** un usuario en `/onboarding` paso 2 o paso 3 (ya con datos parciales persistidos en pasos anteriores)
**Cuando** pulsa "Saltar onboarding"
**Entonces** los datos ya persistidos se mantienen (no se revierten); se invoca `PATCH /api/user/preferences {onboarding_completed: true}`; se redirige a `/`.

### R-007.5c — Saltar paso intermedio

**Dado** un usuario que completa paso 1 (divisa), pulsa "Saltar paso" en paso 2, completa paso 3
**Cuando** finaliza
**Entonces** `currency` queda persistido, `risk_profile` queda NULL, la cartera importada queda creada, `onboarding_completed = TRUE`; futuros logins NO fuerzan el onboarding aunque `risk_profile` esté NULL.

### R-007.6 — Onboarding no se muestra a usuario que ya lo completó

**Dado** un usuario con `user_preferences.onboarding_completed = TRUE`
**Cuando** navega manualmente a `/onboarding`
**Entonces** se le permite ver/editar los pasos voluntariamente, pero NO se le fuerza la redirección desde el dashboard.

### R-007.7 — Error de red en cualquier paso

**Dado** un usuario en cualquier paso del onboarding
**Cuando** pulsa "Siguiente" y la persistencia falla por red
**Entonces** se muestra un toast/mensaje de error claro, el paso permanece, y "Saltar paso" sigue siendo una salida válida.

### R-007.8 — `onboarding_completed` es monotónicamente TRUE desde frontend

**Dado** un usuario con `onboarding_completed = TRUE`
**Cuando** se inspecciona la UI
**Entonces** no existe ningún control que permita ponerlo de nuevo a `FALSE`; la bandera solo viaja `FALSE → TRUE` desde el frontend.

---

## Escenario: R-008 — Página `/profile`

### R-008.1 — Visualización de datos básicos

**Dado** un usuario autenticado en `/profile`
**Cuando** la página carga
**Entonces** invoca `GET /api/user/me` (una sola request — evita 2 round-trips) y muestra email, fecha de registro, divisa base y perfil de riesgo provenientes de `user_profiles` / `auth.users` + `user_preferences`; campos vacíos muestran un placeholder ("No establecido"). Si el usuario aún no tiene fila en `user_profiles`/`user_preferences`, el backend hace lazy upsert (`ON CONFLICT DO NOTHING`) antes de devolver y los campos opcionales aparecen como `null` → placeholder.

### R-008.1b — Edición inline de divisa y perfil de riesgo

**Dado** un usuario autenticado en `/profile`
**Cuando** edita divisa o perfil de riesgo y confirma
**Entonces** se invoca `PATCH /api/user/profile` con whitelist `{display_name, currency, risk_profile}` (campos no whiteliasted son silenciosamente ignorados por el backend); en éxito se actualiza la UI optimistamente; en error de red se muestra toast y se revierte el valor.

### R-008.2 — Ruta protegida

**Dado** un Guest
**Cuando** navega directamente a `/profile`
**Entonces** es redirigido a `/login?next=%2Fprofile`.

### R-008.3 — Cerrar sesión desde el perfil

**Dado** un usuario autenticado en `/profile`
**Cuando** pulsa el botón "Cerrar sesión"
**Entonces** se invoca `signOut()`, la sesión se limpia, y es redirigido a `/`.

### R-008.4 — Acceso a derechos GDPR

**Dado** un usuario autenticado en `/profile`
**Cuando** mira la página
**Entonces** ve dos acciones visibles relacionadas con GDPR: "Exportar mis datos" (invoca `GET /api/user/export` y descarga el JSON) y "Eliminar mi cuenta" (abre confirmación destructiva que invoca `DELETE /api/user/account`). El detalle de comportamiento de estas acciones se especifica en R-010.

---

## Escenario: R-009 — CTA contextuales y rutas protegidas

### R-009.1 — Guest pulsa "Guardar cartera"

**Dado** un Guest viendo el análisis de una cartera de sesión
**Cuando** pulsa "Guardar cartera"
**Entonces** se abre un modal/redirección a `/login?next=<ruta-con-acción>` con un copy contextual ("Crea una cuenta gratuita para guardar tus carteras" — §2.4); tras login el sistema completa la acción interrumpida.

### R-009.2 — Guest intenta exportar PDF

**Dado** un Guest en una página con CTA "Exportar PDF"
**Cuando** pulsa el botón
**Entonces** se le muestra el CTA contextual de §2.4 ("El export PDF está disponible con cuenta gratuita") y se le redirige al login con `next`.

### R-009.3 — Guest navega directamente a ruta auth-only

**Dado** un Guest navegando a rutas marcadas como auth-only (por ejemplo `/profile`, `/onboarding`, `/portfolio/new`, `/lab`)
**Cuando** carga la ruta
**Entonces** es redirigido a `/login?next=<ruta-original>`; no se renderiza contenido protegido en ningún flash intermedio (la comprobación se hace antes del primer paint del contenido protegido — `isLoading` del hook tapa el flash).

### R-009.4 — Usuario autenticado completa la acción sin fricción

**Dado** un usuario autenticado pulsando "Guardar cartera"
**Cuando** confirma
**Entonces** la cartera se persiste vía endpoint existente sin pasar por login ni modales.

### R-009.5 — CTA sigue siendo no intrusivo

**Dado** un Guest que aterriza en cualquier página y no ejecuta ninguna acción auth-only
**Cuando** navega por la app
**Entonces** **no** aparece ningún pop-up de registro automático; la regla §2.4 "Nunca mostrar un modal de registro si el usuario no ha hecho nada que lo justifique" se respeta.

---

## Escenario: R-010a — `DELETE /api/user/account` (derecho al olvido)

### R-010a.0 — Prerequisito: `chat_history.user_id` tiene `ON DELETE CASCADE`

**Dado** el estado actual de la BD (la tabla `chat_history` se crea con SQL crudo desde `chat_service.py` y NO aparece en `docker/init-db.sql`; solo pgvector está allí)
**Cuando** el developer arranca la implementación de R-010a
**Entonces** **antes** de habilitar el endpoint debe ejecutar en Supabase (idempotente, re-ejecutable):

```sql
ALTER TABLE chat_history
  ADD CONSTRAINT chat_history_user_id_fk
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
```

Si la constraint ya existe con el mismo nombre, Postgres falla con `42710` — el developer lo trata como éxito (idempotencia). Sin esta constraint, el `DELETE` deja filas huérfanas de `chat_history`.

### R-010a.1 — Eliminación happy path

**Dado** un usuario autenticado con datos en todas las tablas (incluido `chat_history`)
**Cuando** llama a `DELETE /api/user/account` con su JWT
**Entonces** el backend (1) verifica `jwt.sub == user_id_a_borrar`, (2) invoca `supabase.auth.admin.delete_user(uid)` usando `SUPABASE_SERVICE_ROLE_KEY`, (3) deja que el `ON DELETE CASCADE` borre `user_profiles`, `user_preferences`, `portfolios`, `portfolio_assets`, `analysis_history`, `alerts` y `chat_history`. Devuelve HTTP 204.

### R-010a.2 — Verificación de CASCADE post-borrado

**Dado** un usuario eliminado en R-010a.1
**Cuando** se ejecuta una query (con `service_role`, sólo para test/QA) `SELECT COUNT(*) FROM chat_history WHERE user_id = <uid_borrado>`
**Entonces** devuelve `0`. Idem para `portfolios`, `alerts`, `analysis_history`, `user_profiles`, `user_preferences`.

### R-010a.3 — Eliminación es idempotente / segura ante doble click

**Dado** un usuario que invoca `DELETE /api/user/account` dos veces seguidas (segundo intento con un JWT que ya no es válido tras el borrado)
**Cuando** llega la segunda petición
**Entonces** el backend devuelve 401 (token de usuario inexistente) y no produce errores 500; el frontend interpreta 401 ejecutando `signOut()` local.

### R-010a.4 — Eliminación sin JWT

**Dado** un Guest
**Cuando** llama a `DELETE /api/user/account` sin token
**Entonces** recibe HTTP 401 "Token requerido"; el backend no actúa.

### R-010a.5 — Backend usa `SUPABASE_SERVICE_ROLE_KEY` sólo internamente

**Dado** la implementación de `DELETE /api/user/account`
**Cuando** se borra al usuario de `auth.users` (operación privilegiada que la `anon key` no puede ejecutar)
**Entonces** el backend usa la variable de entorno **nueva** `SUPABASE_SERVICE_ROLE_KEY` configurada en su `.env` (nunca expuesta al frontend, NUNCA con prefijo `NEXT_PUBLIC_`) y verifica primero que el `user_id` del JWT coincide con el sujeto a borrar (defensa en profundidad — un usuario sólo puede borrar su propia cuenta).

### R-010a.6 — Frontend cubre el derecho al olvido

**Dado** un usuario autenticado en `/profile` (R-008.4)
**Cuando** pulsa "Eliminar mi cuenta" → confirma en un modal destructivo de doble confirmación (escribir "ELIMINAR" en un input antes de habilitar el botón)
**Entonces** se invoca `DELETE /api/user/account`, se ejecuta `signOut()` local y se redirige a `/` con un mensaje "Tu cuenta y datos asociados han sido eliminados".

### R-010a.7 — Logging mínimo GDPR

**Dado** una eliminación exitosa
**Cuando** se completa
**Entonces** el backend escribe en logs un evento estructurado sin PII: `{event: "user_deleted", user_id_hash: sha256(uid)[:12], ts: ...}` para trazabilidad GDPR. El email y otros datos personales NO aparecen en logs.

---

## Escenario: R-010b — `GET /api/user/export` (portabilidad)

### R-010b.1 — Exportación happy path

**Dado** un usuario autenticado con dos carteras, cinco activos, dos alertas y tres entradas de historial y chat_history poblado
**Cuando** llama a `GET /api/user/export` con su JWT
**Entonces** recibe HTTP 200 con `Content-Type: application/json; charset=utf-8` y `Content-Disposition: attachment; filename="portfolio-export-<fecha>.json"`. El cuerpo JSON contiene en top-level: `profile`, `preferences`, `portfolios` (con `assets` anidados dentro de cada cartera), `analysis_history`, `alerts`, `chat_history`, `exported_at` (ISO-8601 UTC) y `version: "1.0"`. Todas las filas devueltas pertenecen al usuario; no incluye datos de otros usuarios.

### R-010b.2 — Exportación sin JWT

**Dado** un Guest
**Cuando** llama a `GET /api/user/export` sin token
**Entonces** recibe HTTP 401 "Token requerido"; no se devuelve ningún dato.

### R-010b.3 — Implementación con 6 queries paralelas

**Dado** la implementación de `GET /api/user/export`
**Cuando** se ejecuta
**Entonces** lanza 6 queries `SELECT ... WHERE user_id = $1` en paralelo con `asyncio.gather` (una por tabla — `user_profiles`, `user_preferences`, `portfolios` + assets vía `selectinload`, `analysis_history`, `alerts`, `chat_history`). NO usa N+1 sobre `portfolio_assets`.

### R-010b.4 — Exclusiones explícitas

**Dado** la respuesta del export
**Cuando** se inspecciona
**Entonces** NO incluye `news_articles`, `market_data_cache`, `price_history`, `news_embeddings` (datos públicos/caché no personales), NI campos sensibles de `auth.users` (`encrypted_password`, `recovery_token`, refresh tokens) — sólo `id`, `email`, `created_at` del usuario.

### R-010b.5 — Frontend dispara descarga

**Dado** un usuario autenticado en `/profile`
**Cuando** pulsa "Exportar mis datos"
**Entonces** se invoca `GET /api/user/export` con JWT; el componente recibe el blob, crea `URL.createObjectURL` y dispara descarga con nombre `portfolio-export-<fecha>.json`. Estados visuales: botón "Generando export…" + disabled durante la request; toast verde al completar.

### R-010b.6 — Tamaño sin paginación

**Dado** los límites MVP F-011 (≤5 carteras × 50 activos + 10 alertas + 90 días historial)
**Cuando** se mide el JSON resultante
**Entonces** es ≤ ~300 KB; NO se aplica paginación ni streaming en MVP. Si en el futuro se rompe el techo se migrará a NDJSON streaming (fuera de F-012).

---

## Escenario: R-011 — Endpoints user CRUD

### R-011.1 — `GET /api/user/me` happy path

**Dado** un usuario autenticado
**Cuando** llama a `GET /api/user/me` con JWT
**Entonces** recibe HTTP 200 con `{profile: {...}, preferences: {...}}`. Si la fila no existía en `user_profiles` o `user_preferences`, el backend ejecuta `INSERT ... ON CONFLICT DO NOTHING` antes de leer (lazy upsert con defaults) → no devuelve 404. Esto es crítico: hoy `auth.users` se crea en Supabase Auth pero NO hay trigger que cree las filas dependientes.

### R-011.2 — `GET /api/user/me` sin JWT

**Dado** un Guest
**Cuando** llama a `GET /api/user/me`
**Entonces** recibe HTTP 401.

### R-011.3 — `PATCH /api/user/profile` con whitelist

**Dado** un usuario autenticado
**Cuando** invoca `PATCH /api/user/profile` con body `{display_name: "Ada", currency: "EUR", risk_profile: "moderate", id: "ATTACK_UUID", created_at: "1970-01-01"}`
**Entonces** el backend aplica whitelist `USER_PROFILE_UPDATE_FIELDS = {"display_name", "currency", "risk_profile"}`. Los campos `id` y `created_at` se descartan silenciosamente (no se reflejan en la BD). La query SQL se construye con `update(...).values(**filtered_payload)` (parametrizada), no con `text()` con interpolación. Responde HTTP 200 con la fila actualizada.

### R-011.4 — `PATCH /api/user/preferences` con whitelist

**Dado** un usuario autenticado
**Cuando** invoca `PATCH /api/user/preferences` con body que incluye `default_portfolio_id`
**Entonces** el backend aplica whitelist `USER_PREFERENCES_UPDATE_FIELDS = {"theme", "language", "default_portfolio_id", "onboarding_completed"}`. Además valida que `default_portfolio_id` pertenece al usuario actual (`SELECT 1 FROM portfolios WHERE id = $1 AND user_id = $2`) — defensa en profundidad sobre RLS. Si no pertenece, responde HTTP 403.

### R-011.5 — Validación CHECK constraint en backend

**Dado** un usuario que envía `PATCH /api/user/profile {currency: "XYZ"}` (valor fuera de EUR/USD/GBP/CHF/JPY)
**Cuando** el backend intenta el UPDATE
**Entonces** la CHECK constraint de Postgres rechaza el UPDATE; el backend devuelve HTTP 422 con un mensaje claro. Mismo comportamiento para `risk_profile` fuera de `conservative/moderate/aggressive`.

### R-011.6 — Modelos SQLAlchemy creados en F-012

**Dado** el estado actual (`models/` contiene SOLO `news.py`)
**Cuando** se completa F-012
**Entonces** existen `models/user_profile.py` (UserProfile) y `models/user_preferences.py` (UserPreferences) con tipos, defaults, CHECKs y FKs alineados con el esquema canónico §4.1. Los modelos de Portfolio/Alert/AnalysisHistory NO se crean en esta feature (se mantiene SQL parametrizado para evitar inflar alcance — decisión documentada).

---

## Casos límite considerados

- **Variables de entorno faltantes:** R-001.2 falla en build/runtime con error explícito; no se permite un cliente "stub" silencioso.
- **Refresh de token durante una request en curso:** R-006.3 — el SDK Supabase gestiona el refresh; el interceptor lee la sesión justo antes de cada fetch.
- **Sesión revocada en otro dispositivo:** R-006.4 — 401 dispara `signOut()` local + redirección a login con `next`.
- **Sincronización entre pestañas:** R-005.4 — `onAuthStateChange` + `localStorage` events de Supabase mantienen el Topbar sincronizado sin recarga.
- **Open-redirect en `?next=`:** R-004.5 — saneamiento cliente (sólo rutas internas que comienzan por `/`, sin `//` ni `http`).
- **Email ya registrado en signup:** R-003.4 — mensaje neutro, sin enumerar usuarios.
- ~~**Magic link a cuenta inexistente:** R-004.6~~ — retirado 2026-07-16 (magic link descartado); la no-enumeración se cubre en R-004.3.
- **Email no verificado intentando login:** R-004.4 — mensaje específico + reenvío.
- **Confirmación de email deshabilitada en Supabase Free sin SMTP:** se controla por configuración del proyecto Supabase (`Auth → Email → Confirm email`), no por código; en dev puede desactivarse, en prod se activa cuando hay SMTP propio. La Spec admite ambos estados sin cambio de comportamiento.
- **Onboarding interrumpido:** R-007.5/R-007.7 — "Saltar todo" siempre disponible; errores de red no bloquean.
- **Usuario sin `display_name`:** R-005.3 — avatar muestra iniciales del email.
- **Doble eliminación de cuenta (click duplicado):** R-010.4 — segundo intento devuelve 401 sin errores 500.
- **Renderizado de contenido protegido durante hidratación:** R-009.3 — el `isLoading: true` del hook bloquea el render protegido hasta saber si hay sesión (evita flash de datos privados).
- **Modal "Eliminar cuenta" cerrado accidentalmente:** R-010.7 — doble confirmación (escribir "ELIMINAR" o checkbox + botón) reduce errores.
- **Exportar JSON con conjunto de datos grande:** asumimos límite razonable de un usuario MVP (≤5 carteras × 50 activos + 10 alertas + 90 días historial); no se aplica paginación en MVP.

---

## Implicaciones de seguridad (Tanda B)

| R-nnn | Superficie | Comportamiento / restricción esperada |
|---|---|---|
| R-001 | Auth / config | Frontend usa exclusivamente `anon key` pública; nunca `service_role`. Variables `NEXT_PUBLIC_*` por diseño quedan en el bundle del cliente — la confidencialidad de los datos depende de RLS en Supabase, no de la clave. |
| R-002 | Sesiones | Token de sesión almacenado por la SDK Supabase (cookies SameSite=Lax + localStorage), nunca en variables globales del cliente accesibles fuera del provider. Suscripción a `onAuthStateChange` desmontable. |
| R-003 | Input + datos personales (GDPR) | Validación cliente **y** server-side de contraseña (Supabase aplica reglas server-side configurables). Checkbox de privacidad obligatorio no pre-marcado. Confirmación de email obligatoria antes de poder ejecutar acciones autenticadas (cuando esté habilitada en Supabase). Rate limiting de signup (Supabase incluye protección anti-abuso por defecto en email; documentar la limitación). |
| R-004 | Auth | Mensajes de error neutros para no enumerar usuarios (R-004.3). Saneamiento del parámetro `?next=` para evitar open-redirect (R-004.5). *(La fila mencionaba magic link, retirado 2026-07-16.)* |
| R-005 | Sesión / UI | Estado de sesión se lee de la SDK, no se reconstruye desde el DOM. No se renderizan datos del usuario antes de que el hook resuelva (R-005.4). |
| R-006 | Tokens en tránsito | Header `Authorization: Bearer` sólo cuando hay sesión válida; token leído justo antes de cada fetch (R-006.1). 401 dispara cierre de sesión local + redirección a login (R-006.4). No se loguea el token en consola ni en errores capturados. CORS del backend ya restringe orígenes (§3.3.4) — no se usa `*` en producción. |
| R-007 | Datos personales | Persistencia mediante endpoints protegidos por `get_current_user`; ningún campo del onboarding va por canales públicos. "Saltar" es seguro: no escribe valores parciales. |
| R-008 | Datos personales | Ruta protegida server-side y cliente (R-008.2). Datos mostrados provienen del backend del usuario actual (RLS aplica). Acciones GDPR (R-010) accesibles desde aquí. |
| R-009 | Autorización en UI | El frontend asume que el backend es la única autoridad: los CTA/redirecciones son UX; un Guest que llame por curl al endpoint protegido recibe 401 (verificado en F-011). No se confía en flags de cliente para autorización. |
| R-010a | Datos personales + acción destructiva | `DELETE /api/user/account` requiere JWT vigente; el backend cruza `user_id` del JWT con el sujeto a borrar (R-010a.5). Operación de `auth.users` se ejecuta con `SUPABASE_SERVICE_ROLE_KEY` **sólo desde backend** (clave nunca al cliente, NUNCA `NEXT_PUBLIC_*`). Confirmación doble en UI (R-010a.6) para reducir borrados accidentales. Logging estructurado SIN PII (R-010a.7). Prerequisito: `chat_history.user_id` con `ON DELETE CASCADE` (R-010a.0). |
| R-010b | Datos personales | `GET /api/user/export` devuelve sólo datos del propio usuario; RLS + filtro `WHERE user_id` actúan como doble defensa. Excluye explícitamente campos sensibles de `auth.users` (passwords, tokens) y datos públicos (news, market_data). |
| R-011 | Input + autorización | Whitelist obligatoria `USER_PROFILE_UPDATE_FIELDS` y `USER_PREFERENCES_UPDATE_FIELDS` en cada PATCH (refuerza lección F-011 SEC-01 ya en `decisions-log.md`). Construcción SQL parametrizada con `update(...).values(**filtered)` — NO `text()` con interpolación. `default_portfolio_id` valida ownership antes de aceptar. CHECK constraints en BD como última línea de defensa. |

**Notas de seguridad transversales:**
- CSP / cookies SameSite: el backend ya aplica cabeceras de §3.3.3 + CORS de §3.3.4; el frontend no modifica esto.
- Rate limiting anti-abuso de signup: confiamos en el rate limiting nativo de Supabase Auth en MVP; si se observan abusos, se añadirá rate limit explícito en backend en una feature posterior.
- Auditoría: `DELETE /api/user/account` loguea evento estructurado sin PII (R-010a.7) para trazabilidad GDPR.
- **Variable de entorno nueva** `SUPABASE_SERVICE_ROLE_KEY` en `.env` backend: code-auditor de Fase B debe verificar que NO aparece en ningún bundle del frontend (grep en `.next/` build output, prohibición de prefijo `NEXT_PUBLIC_`).
- Whitelist en PATCHes (R-011.3/R-011.4): es la mitigación primaria contra mass-assignment; ningún campo fuera de la whitelist puede modificarse aunque el cliente lo envíe.
- Export GDPR (R-010b.4): NUNCA exportar `encrypted_password`, `recovery_token`, refresh tokens ni equivalentes — sólo subset público de `auth.users` (id, email, created_at).
- Índices FK explícitos a verificar (Postgres no autocreates): `analysis_history(user_id)`, `alerts(user_id)`, `portfolio_assets(portfolio_id)`. Crítico para el rendimiento del export R-010b y para evitar table scans bajo concurrencia.

---

## Notas de diseño

> **Fuente primaria:** AI_Portfolio_Analyzer_v1_6.md §3.2 (flujo de autenticación) — no reinventar arquitectura. Esta Spec sólo añade la capa frontend que faltaba sobre ese flujo.

**Flujo (resumen visual coherente con §3.2):**

```
[Browser]                    [Supabase Auth]                 [FastAPI Backend]
    │                              │                                │
    │ signUp / signInWithPassword  │                                │
    │ ────────────────────────────▶│                                │
    │ ◀──── JWT + Refresh ─────────│                                │
    │                              │                                │
    │ Bearer <JWT>  (R-006)        │                                │
    │ ─────────────────────────────────────────────────────────────▶│
    │                              │   decode HS256 con              │
    │                              │   SUPABASE_JWT_SECRET (local)   │
    │                              │   ── verify_signature ─▶        │
    │                              │                                ▼
    │                              │              SELECT ... con RLS (auth.uid())
    │ ◀──── datos del usuario ─────────────────────────────────────  │
```

**Decisiones técnicas ya cerradas (resumen — detalle en secciones "Diseño frontend" y "Diseño BD" más abajo):**
- `lib/supabase.ts` usa `createBrowserClient` de `@supabase/ssr` (ya fijado en `stack-tecnico.md §1.1`).
- Estado global de auth: **Context API** (`AuthProvider` + `useAuth`); fuente única = SDK Supabase. NO Zustand para auth (Zustand/React Query siguen vigentes para el resto de la app).
- `RootLayout` permanece Server Component; los providers cliente se aíslan en `components/Providers.tsx` y el Topbar se extrae a `components/Topbar.tsx` (`"use client"`).
- Endpoints user CRUD: se crean `GET /api/user/me`, `PATCH /api/user/profile`, `PATCH /api/user/preferences` (R-011), más `DELETE /api/user/account` (R-010a) y `GET /api/user/export` (R-010b).
- Bandera "onboarding visto": **Opción A** — columna nueva `onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE` en `user_preferences`. Opción B (derivar) descartada porque `currency` es `NOT NULL DEFAULT 'EUR'` y nunca es NULL → derivación rota.
- `DELETE /api/user/account` requiere variable de entorno **nueva** `SUPABASE_SERVICE_ROLE_KEY` en backend (`.env`); NUNCA con prefijo `NEXT_PUBLIC_*`.
- Prerequisito CASCADE para `chat_history` (R-010a.0): ejecutar `ALTER TABLE chat_history ADD CONSTRAINT ... FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE` antes de habilitar el endpoint de borrado.

## Diseño frontend

> **Fuente completa:** `proyecto/progress/design_frontend_auth.md` (frontend-designer, 2026-06-30). Esta sección resume lo esencial para que un agente que lea SOLO la Spec pueda implementar sin abrir el documento de diseño.

### Páginas y rutas (resumen)

| Ruta | Componente página | Auth | Server/Client | R-nnn principales |
|---|---|---|---|---|
| `/login` | `app/login/page.tsx` → `<LoginPage>` | No | Client | R-004 |
| `/signup` | `app/signup/page.tsx` → `<SignupPage>` | No | Client | R-003 |
| `/auth/verify` | `app/auth/verify/page.tsx` → `<VerifyEmailScreen>` | No (post-signup) | Client | R-003.1, R-004.4 |
| `/onboarding` | `app/onboarding/page.tsx` → `<OnboardingWizard>` | Sí | Client | R-007 |
| `/profile` | `app/profile/page.tsx` → `<ProfileView>` | Sí | Client | R-008, R-010a/b |
| `app/layout.tsx` | `RootLayout` (sin cambio: SIGUE Server) envuelve `{children}` en `<Providers>` (client) y monta `<Topbar>` extraído | — | Server | R-005.1 |

### Árbol de componentes principal (abreviado)

```
Providers ("use client")            ← components/Providers.tsx
└── AuthProvider (Context)          ← lib/auth/AuthProvider.tsx
    └── {children}

Topbar ("use client")                ← components/Topbar.tsx (extraído del inline actual)
├── SearchInput / NotificationButton / SettingsButton (existentes)
└── AuthAction (lee useAuth())
    ├── LoginLink           ← si user === null
    └── UserMenu (Avatar + DropdownMenu: ProfileLink, LogoutButton)

LoginPage → LoginCard
└── LoginForm (email + password + submit + ErrorAlert + ResendVerifyLink condicional)
    (MethodTabs y MagicLinkForm retirados 2026-07-16 con magic link)

SignupPage → SignupCard → SignupForm
├── EmailInput
├── PasswordInput + PasswordRulesHint (✓/✗ en tiempo real)
├── PrivacyCheckbox (obligatorio, NO pre-marcado) + PrivacyLink
├── MarketingCheckbox (opcional, NO pre-marcado)
├── DisclaimerNotice (§3.5)
└── SubmitButton

OnboardingWizard ("use client", useRequireAuth())
├── ProgressIndicator (1·2·3, "Paso N de 3 — opcional")
├── SkipAllButton (visible siempre)
├── OnboardingStepCurrency | OnboardingStepRisk | OnboardingStepImportPortfolio
└── OnboardingNav (BackButton, SkipStepButton, NextButton/Finalizar)

ProfileView ("use client", useRequireAuth())
├── ProfileHeader (Avatar + email)
├── ProfileDataGrid (Email, Registrado el, Divisa editable, Perfil de riesgo editable)
├── GdprActions: ExportDataButton + DeleteAccountButton → DeleteAccountModal (input "ELIMINAR")
└── LogoutButton
```

### Hooks y helpers nuevos

- `lib/supabase.ts` — singleton `createBrowserClient`, fail-loud en build/runtime si faltan env vars.
- `lib/auth/AuthProvider.tsx` + `lib/auth/useAuth.ts` — Context API con `user`, `session`, `isLoading`, `signInWithPassword`, `signUp`, `signOut`. *(`signInWithOtp` eliminado el 2026-07-16 junto con magic link.)*
- `lib/auth/useRequireAuth.ts` — bloquea render con `FullPageSpinner` síncrono mientras `isLoading: true` (evita flash R-009.3); redirect a `/login?next=` si `!user`.
- `lib/auth-redirect.ts` — `sanitizeNextUrl(raw): string` (sólo rutas internas que empiezan por `/`, sin `//` ni `http`).
- `lib/api.ts` (edición) — interceptor JWT que lee `supabase.auth.getSession()` justo antes de cada fetch (incluido en cada retry); handler de 401 que dispara `signOut()` + redirect.

### Patrón CTA contextual vs ruta protegida (R-009)

- **CTA in-page** (Guest pulsa "Guardar cartera", "Exportar PDF", "Crear alerta") → `RequireAuthModal` con copy contextual + botones "Iniciar sesión" / "Crear cuenta". Menos disruptivo, preserva contexto.
- **Acceso directo a ruta protegida** (Guest teclea `/profile`, `/onboarding`, `/portfolio/new`, `/lab`) → redirección dura a `/login?next=<ruta>`. Más clara cuando no hay contexto que preservar.

### Estados visuales clave

- `Topbar > AuthAction` skeleton 80×32px mientras `isLoading` (evita layout shift).
- `useRequireAuth` muestra `FullPageSpinner` síncrono (no dinámico) — import estático en cada página protegida.
- Errores de formulario: inline. Errores de acciones globales (export, delete, onboarding save): toast. Si no existe sistema de toasts, el developer crea uno mínimo (`components/ui/Toast.tsx`) — NO se introduce librería externa (fuera de stack-tecnico).
- `DeleteAccountModal > ConfirmButton` disabled hasta que el input === "ELIMINAR". En error NO cierra el modal (permite reintento).

### Coherencia design system Stitch

Tokens: `surface`, `paper-base`, `surface-container-low`, `ink-primary`, `accent-terra` (CTAs principales), `error`/`error-container` (errores form), `outline-variant` (inputs). Tipografía: `font-headline-md` títulos, `font-body-md` copy, `font-label-caps` labels, `font-data-sm` JetBrains Mono para email en avatar tooltip y timestamps. Botones: `btn-primary` (terracota) submits, `btn-secondary` "Saltar paso", `btn-destructive` (border + texto error, sin fondo terracota) en "Eliminar cuenta".

### Riesgos / mitigaciones (resumen)

| Riesgo | Mitigación |
|---|---|
| Flash de contenido protegido | `FullPageSpinner` síncrono en `useRequireAuth` (import estático) |
| Abandono onboarding | "Saltar todo" desde paso 1 (R-007.5) + copy "Paso N de 3 — opcional" |
| Server→Client del layout | `RootLayout` sigue Server; sólo `Topbar` y `Providers` son client |
| Toast inexistente | Componente mínimo propio si no existe; alternativa: errores inline siempre |
| Divergencia validación password cliente vs Supabase | Documentar en README las reglas a fijar en Supabase Dashboard > Auth > Policies |

## Diseño BD

> **Fuente completa:** `proyecto/progress/db_auth.md` (database-reviewer, 2026-06-30). Esta sección resume las decisiones cerradas.

### Cambios de esquema

| Cambio | Detalle | Migración |
|---|---|---|
| **Nueva columna** `user_preferences.onboarding_completed` | `BOOLEAN NOT NULL DEFAULT FALSE`. Sustituye derivación por `currency+risk_profile` (rota porque `currency` es `NOT NULL DEFAULT 'EUR'`). | `ALTER TABLE user_preferences ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE;` aplicado directamente en Supabase (sin Alembic — no se introduce en F-012). Metadata-only en PG ≥ 11, instantáneo. |
| **Nueva FK CASCADE** `chat_history.user_id` | La tabla `chat_history` se crea con SQL crudo en `chat_service.py` y NO está en `docker/init-db.sql`. Sin esta constraint, R-010a deja huérfanos. | `ALTER TABLE chat_history ADD CONSTRAINT chat_history_user_id_fk FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;` (idempotente; si ya existe, Postgres falla con `42710` y se trata como éxito). Prerequisito de R-010a (ver R-010a.0). |
| **Modelos SQLAlchemy nuevos** | `models/user_profile.py` (UserProfile) + `models/user_preferences.py` (UserPreferences). Hoy `models/` SÓLO contiene `news.py`; el resto usa `text()` crudo. | Sin migración BD (modelos OR-mapean tablas existentes). Modelos de Portfolio/Alert/AnalysisHistory NO se crean en F-012 (decisión: mantener SQL parametrizado para evitar inflar alcance; R-011.6). |
| **Índices FK explícitos a verificar** | `analysis_history(user_id)`, `alerts(user_id)`, `portfolio_assets(portfolio_id)`. Postgres NO autocreates en FKs. Crítico para performance de `GET /api/user/export`. | `CREATE INDEX IF NOT EXISTS ...` en Supabase si no existen. |

### Endpoints user CRUD (resumen)

| Endpoint | Método | Auth | Comportamiento clave | Whitelist |
|---|---|---|---|---|
| `/api/user/me` | GET | `get_current_user` | Lazy upsert `ON CONFLICT DO NOTHING` en `user_profiles`+`user_preferences` antes de leer; devuelve `{profile, preferences}` | — |
| `/api/user/profile` | PATCH | `get_current_user` | Update parcial con `update(...).values(**filtered)` (parametrizado, NO `text()`) | `{display_name, currency, risk_profile}` |
| `/api/user/preferences` | PATCH | `get_current_user` | Update parcial; valida ownership de `default_portfolio_id` antes de aceptar | `{theme, language, default_portfolio_id, onboarding_completed}` |
| `/api/user/account` | DELETE | `get_current_user` | Verifica `jwt.sub == user_id` → `supabase.auth.admin.delete_user(uid)` con `SUPABASE_SERVICE_ROLE_KEY` → confiar en CASCADE → 204 | — |
| `/api/user/export` | GET | `get_current_user` | 6 queries `WHERE user_id = $1` con `asyncio.gather`, `selectinload(Portfolio.assets)` evita N+1, ~300 KB worst-case → JSONResponse plano | — |

### Variable de entorno nueva

`SUPABASE_SERVICE_ROLE_KEY` en `.env` backend. **NUNCA** `NEXT_PUBLIC_*`. Code-auditor de Fase B verifica que no se filtra al bundle frontend.

### Hallazgos no bloqueantes (deferidos)

- Trigger `AFTER INSERT ON auth.users` para crear filas en `user_profiles`/`user_preferences` (Vía B en `db_auth.md` §2.4). MVP usa lazy upsert (Vía A); trigger queda como mejora futura.
- Migrar Portfolio/Alert/AnalysisHistory a ORM. Hoy `text()` parametrizado funciona y el alcance se mantiene reducido. Promover en feature posterior.
- Auditoría detallada de borrados (retención de logs, trail GDPR). MVP loguea evento básico sin PII (R-010a.7).

## Fuera de alcance

- **OAuth Google / GitHub:** explícitamente fuera del MVP por §3.1 (post-MVP).
- **Tier de pago / Premium:** no existe en MVP (§2.1).
- **Magic link (`signInWithOtp`):** retirado por decisión humana el 2026-07-16 (R-004.2/R-004.6). La recuperación de acceso se cubre con el flujo "Olvidé mi contraseña".
- **Recuperación de contraseña ("Olvidé mi contraseña"):** ~~queda como mejora cercana~~ — implementada posteriormente (flujo `resetPasswordForEmail` + `/reset-password` con detección del fragmento implícito, hotfix 2026-07-13).
- **Cambio de email / cambio de contraseña desde `/profile`:** no se incluye en MVP; será feature posterior.
- **2FA / MFA:** fuera de MVP.
- **Edición avanzada de perfil (avatar custom, biografía):** fuera de MVP.
- **Alertas avanzadas y módulo Tax-Loss Harvesting:** fuera de F-012 (corresponden a Fase B/C).
- **Auditoría detallada de eliminación GDPR (trail de borrados, periodo de retención de logs):** N/A en MVP — sólo log básico.
- **Rate limiting explícito de signup en backend:** no se implementa en F-012; se confía en la protección nativa de Supabase Auth. Si se observa abuso, se abrirá una feature de mitigación.
- **Internationalización del onboarding y páginas de auth:** MVP en español únicamente (coherente con el resto de la UI).
- **Soft delete vs hard delete en `DELETE /api/user/account`:** GDPR exige borrado real → hard delete (CASCADE). No se contempla soft delete.
