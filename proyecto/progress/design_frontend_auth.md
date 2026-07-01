## Diseño frontend — auth-frontend (F-012)

> Autor: frontend-designer · Fecha: 2026-06-30
> Fuente Spec: `proyecto/docs/specs/auth-frontend.md` (R-001 a R-010, 57 sub-escenarios)
> Stack: Next.js 14 App Router + React 18 + TS 5.x + Tailwind v3 (tokens Stitch) + `@supabase/supabase-js` + `@supabase/ssr` + Zustand + React Query (existentes en `stack-tecnico.md §1.1`).
> Principio rector: **menos es más** — auth NO usa Zustand ni React Query; la fuente única de verdad es la SDK Supabase expuesta vía Context. Zustand/React Query siguen para el resto de la app.

---

### 1. Páginas/rutas

| Ruta | Componente página | Layout | ¿Requiere auth? | Server/Client | R-nnn |
|---|---|---|---|---|---|
| `/login` | `app/login/page.tsx` → renderiza `<LoginPage />` | RootLayout (Sidebar+Topbar+Footer) | No (Guest) | Client (`"use client"`) — formularios reactivos | R-004 |
| `/signup` | `app/signup/page.tsx` → renderiza `<SignupPage />` | RootLayout | No (Guest) | Client | R-003 |
| `/auth/verify` | `app/auth/verify/page.tsx` → renderiza `<VerifyEmailScreen />` | RootLayout | No (post-signup, semi-Guest) | Client (botón "Reenviar") | R-003.1, R-004.4 |
| `/onboarding` | `app/onboarding/page.tsx` → renderiza `<OnboardingWizard />` | RootLayout | **Sí** | Client (state local + navegación entre pasos) | R-007 |
| `/profile` | `app/profile/page.tsx` → renderiza `<ProfileView />` | RootLayout | **Sí** | Client (lee `useAuth()`, ejecuta acciones GDPR) | R-008, R-010.7 |
| `/` y resto (`/portfolio`, `/news`, `/compare`, `/chat`, `/risk`, `/lab`, `/asset/[ticker]`) | Sin cambio funcional | RootLayout | Algunas Sí (ver R-009.3) | Sin cambio | R-005, R-009 |
| `app/layout.tsx` (modificado) | `RootLayout` | — | — | **Server (sin cambio)** — envuelve `{children}` con `<Providers>` (client) y monta `<Topbar>` (client) extraído | R-005.1 |

**Modificación clave del layout:** `RootLayout` SIGUE siendo Server Component. Sólo se mueve la marca `"use client"` a dos artefactos nuevos: `components/Providers.tsx` (envuelve a `{children}` con `AuthProvider`) y `components/Topbar.tsx` (extraído del inline actual). El layout queda así:

```tsx
// Server Component (sin "use client")
<html>
  <body>
    <Providers>                 {/* Client wrapper: AuthProvider */}
      <Sidebar />               {/* Ya client */}
      <Topbar />                {/* Nuevo client */}
      <main>{children}</main>
      <Footer />                {/* Server: extraído a components/Footer.tsx, sin lógica */}
    </Providers>
  </body>
</html>
```

`Footer` se extrae a `components/Footer.tsx` (Server) por limpieza simétrica. No es requisito de la Spec — es trade-off de legibilidad: si reviewer prefiere mantenerlo inline, no romperá nada.

---

### 2. Árbol de componentes

#### Providers comunes (montados desde `app/layout.tsx`)

```
Providers ("use client")
└── AuthProvider (Context)
    └── {children}
```

#### `Topbar.tsx` (extraído, `"use client"`)

```
Topbar
├── SearchInput          (existente, sin cambios, sin auth)
├── NotificationButton   (existente, decorativo)
├── SettingsButton       (existente, decorativo)
└── AuthAction           (nuevo, lee useAuth())
    ├── LoginLink        (si user === null) → <Link href="/login">
    └── UserMenu         (si user !== null)
        ├── Avatar       (iniciales del email si no display_name)
        └── DropdownMenu
            ├── ProfileLink   → <Link href="/profile">
            └── LogoutButton  → ejecuta signOut() + router.push("/")
```

#### `/login` — `LoginPage`

```
LoginPage
├── LoginCard
│   ├── LogoHeader
│   ├── MethodTabs (state: "password" | "magic")
│   ├── LoginForm           (visible si method === "password")
│   │   ├── EmailInput
│   │   ├── PasswordInput
│   │   ├── SubmitButton    (loading state propio)
│   │   ├── ErrorAlert      (mensaje neutro R-004.3, específico R-004.4, red R-004.7)
│   │   └── ResendVerifyLink (sólo aparece si error === "email no verificado")
│   ├── MagicLinkForm       (visible si method === "magic")
│   │   ├── EmailInput
│   │   ├── SubmitButton
│   │   └── SuccessMessage  (R-004.2 / R-004.6 — mismo copy en ambos casos)
│   └── SignupLinkFooter    → <Link href="/signup">
```

`?next=` se lee con `useSearchParams()` y se conserva en el form; sanitización (sólo prefijo `/`, sin `//` ni `http`) en `lib/auth-redirect.ts` (helper puro, no componente).

#### `/signup` — `SignupPage`

```
SignupPage
├── SignupCard
│   ├── LogoHeader
│   ├── SignupForm
│   │   ├── EmailInput
│   │   ├── PasswordInput
│   │   │   └── PasswordRulesHint (✓/✗ en tiempo real: ≥8, ≥1 mayús, ≥1 núm)
│   │   ├── PrivacyCheckbox          (obligatorio, NO pre-marcado, R-003.3)
│   │   │   └── PrivacyLink → <Link href="/privacy">  (placeholder MVP)
│   │   ├── MarketingCheckbox        (opcional, NO pre-marcado, R-003.1)
│   │   ├── DisclaimerNotice         (§3.5 — texto inline obligatorio)
│   │   ├── SubmitButton             (disabled mientras password no cumpla reglas o falte privacy)
│   │   └── ErrorAlert               (R-003.4 email existente, R-003.5 formato)
│   └── LoginLinkFooter              → <Link href="/login">
```

#### `/auth/verify` — `VerifyEmailScreen`

```
VerifyEmailScreen
├── Illustration / IconLarge (mail_outline)
├── HeadlineText        ("Revisa tu email")
├── BodyText            (incluye el email al que se envió)
├── ResendButton        (rate-limited cliente: disabled 30s tras click)
└── BackToLoginLink
```

No requiere lógica de polling: el usuario hace click en el link del email → Supabase verifica → redirige al `?next=` configurado (en MVP: `/onboarding`).

#### `/onboarding` — `OnboardingWizard`

```
OnboardingWizard ("use client", useRequireAuth())
├── ProgressIndicator         (1·2·3, paso activo resaltado)
├── SkipAllButton             (visible siempre, R-007.5)
├── OnboardingStepCurrency    (visible si step === 1)
│   └── CurrencyRadioGroup    (EUR · USD · GBP · CHF · JPY)
├── OnboardingStepRisk        (visible si step === 2)
│   └── RiskRadioGroup        (conservative · moderate · aggressive con descripción)
├── OnboardingStepImportPortfolio (visible si step === 3)
│   ├── ImportMethodSelector  (CSV / JSON / manual / saltar)
│   └── (delega a flujos de import existentes; el wizard NO los reimplementa)
└── OnboardingNav
    ├── BackButton            (disabled en step 1)
    ├── SkipStepButton        (R-007.2/3 — navega sin persistir)
    └── NextButton            (persiste vía endpoint y avanza; "Finalizar" en step 3)
```

State local del wizard (no Zustand — vida útil = una sesión de onboarding):
```ts
interface OnboardingState { step: 1|2|3; currency: string|null; riskProfile: string|null; portfolioFile: File|null }
```
Persistencia: PATCH a endpoints de profile/preferences vía `lib/api.ts` (con interceptor JWT R-006).

#### `/profile` — `ProfileView`

```
ProfileView ("use client", useRequireAuth())
├── ProfileHeader (Avatar + email)
├── ProfileDataGrid
│   ├── ProfileField "Email"          (read-only, de user.email)
│   ├── ProfileField "Registrado el"  (read-only, formateado)
│   ├── ProfileField "Divisa"         (placeholder "No establecido" si null)
│   └── ProfileField "Perfil de riesgo" (placeholder "No establecido" si null)
├── GdprActions
│   ├── ExportDataButton       → GET /api/user/export → trigger descarga JSON
│   └── DeleteAccountButton    → abre DeleteAccountModal
│       └── DeleteAccountModal
│           ├── WarningText
│           ├── ConfirmInput   (debe escribir "ELIMINAR")
│           ├── CancelButton
│           └── ConfirmButton  (disabled hasta que input === "ELIMINAR")
└── LogoutButton               (R-008.3 — signOut + router.push("/"))
```

#### Protección de rutas y CTA contextuales

```
useRequireAuth()  (hook en lib/useRequireAuth.ts)
├── Lee useAuth(): { user, isLoading }
├── Si isLoading → devuelve <FullPageSpinner /> implícito (componente consumidor renderiza null)
├── Si !user → router.replace(`/login?next=${currentPath}`)
└── Si user → devuelve null (consumidor renderiza normal)

RequireAuthModal  (componente puntual para CTAs contextuales)
├── Trigger: cualquier botón "Guardar cartera", "Exportar PDF", etc., para Guests
├── ModalOverlay
├── ModalCard
│   ├── ContextualCopy   (§2.4 — varía según CTA: "Crea una cuenta para guardar...")
│   ├── LoginButton      → router.push(`/login?next=${currentPath + ?action=<accion>}`)
│   ├── SignupButton     → router.push(`/signup`)
│   └── CloseButton      (Guest puede cerrar y seguir navegando — R-009.5)
```

**Decisión de patrón (R-009):** modal **sólo** para CTAs in-page (R-009.1/.2). Redirección dura (sin modal) para acceso directo a ruta protegida (R-009.3). Razón: el modal interrumpe menos en mitad de un flujo de análisis; la redirección es más clara cuando el usuario teclea la URL.

---

### 3. Props y tipos (TypeScript)

```ts
// lib/auth/types.ts
import type { Session, User } from "@supabase/supabase-js"

export interface AuthContextValue {
  user: User | null
  session: Session | null
  isLoading: boolean
  signInWithPassword: (args: { email: string; password: string }) => Promise<{ error: AuthError | null }>
  signUp: (args: { email: string; password: string; acceptedMarketing: boolean }) => Promise<{ error: AuthError | null }>
  signInWithOtp: (args: { email: string }) => Promise<{ error: AuthError | null }>
  signOut: () => Promise<void>
}

export interface AuthError {
  code: "invalid_credentials" | "email_not_verified" | "email_exists" | "network" | "unknown"
  message: string  // ya traducido al español, listo para mostrar
}

// components/auth/LoginForm.tsx
export interface LoginFormProps {
  initialMethod?: "password" | "magic"
  nextUrl?: string                    // ya saneado
  onSuccess?: () => void              // por defecto navega a nextUrl || "/"
}

// components/auth/SignupForm.tsx
export interface SignupFormProps {
  nextUrl?: string                    // ya saneado, por defecto "/onboarding"
}

// components/auth/UserMenu.tsx
export interface UserMenuProps {
  user: User                          // no nullable: AuthAction filtra antes
}

// components/auth/AuthAction.tsx
// Sin props — lee useAuth() internamente

// components/onboarding/OnboardingWizard.tsx
export interface OnboardingState {
  step: 1 | 2 | 3
  currency: string | null
  riskProfile: "conservative" | "moderate" | "aggressive" | null
  portfolioFile: File | null
}
export interface OnboardingStepProps<T> {
  value: T | null
  onChange: (v: T) => void
}

// components/auth/RequireAuthModal.tsx
export interface RequireAuthModalProps {
  isOpen: boolean
  context: "save_portfolio" | "export_pdf" | "create_alert" | "generic"
  intendedAction?: string             // para incluir en ?next= o ?action=
  onClose: () => void
}

// lib/auth-redirect.ts
export function sanitizeNextUrl(raw: string | null): string  // "/" si raw inválido
```

`User` y `Session` se importan de `@supabase/supabase-js` — **no se redefinen** para mantener compatibilidad con la SDK.

---

### 4. Estados visuales

| Componente | Loading | Empty | Error | Success |
|---|---|---|---|---|
| `AuthProvider` (cuelga del árbol) | n/a (expone `isLoading: true` al hook) | — | — | `isLoading: false` con o sin user |
| `Topbar > AuthAction` | Skeleton de 80×32px (mientras `isLoading`) | — | — | `LoginLink` o `UserMenu` |
| `LoginForm` | Botón con spinner inline + `disabled` | — | `ErrorAlert` rojo con `code`-aware copy | Redirige (sin estado visible) |
| `MagicLinkForm` | Botón con spinner | — | Banner inline | `SuccessMessage` verde "Revisa tu email" |
| `SignupForm` | Botón con spinner | — | `ErrorAlert` (email_exists con link a `/login`, formato, red) | Redirige a `/auth/verify?email=...` |
| `VerifyEmailScreen > ResendButton` | "Reenviando…" + disabled 30s | — | Toast inline | Toast verde + cooldown |
| `OnboardingStepCurrency/Risk/Import` | Botón Next con spinner | — | Toast "No se pudo guardar — intenta de nuevo o pulsa Saltar paso" | Navega al siguiente paso |
| `OnboardingWizard` global | `FullPageSpinner` mientras `useAuth().isLoading` | — | (delegado a steps) | (delegado a steps) |
| `ProfileView` | `FullPageSpinner` mientras `isLoading` | "No establecido" por campo nulo | Toast en acción fallida | Datos renderizados |
| `ExportDataButton` | "Generando export…" + disabled | — | Toast rojo "No se pudo exportar" | Trigger descarga + toast verde |
| `DeleteAccountModal > ConfirmButton` | "Eliminando…" disabled | — | Toast rojo (no cierra modal — permite reintento) | Cierra modal, `signOut()`, redirige a `/` con toast "Tu cuenta ha sido eliminada" |
| `RequireAuthModal` | — | — | — | Abre limpio (es UI estática) |
| `useRequireAuth()` (a nivel de página protegida) | `FullPageSpinner` (tapa flash R-009.3) | — | — | Renderiza contenido |

**Componente reutilizable nuevo:** `components/ui/FullPageSpinner.tsx` y `components/ui/ErrorAlert.tsx` (Server Components). `components/ui/Toast.tsx` ya existe → reutilizar; si no existe en `src/frontend/components/`, el developer lo crea como helper mínimo (no se introduce librería de toasts nueva — fuera de stack).

---

### 5. Data flow

- **Cliente Supabase (R-001):** singleton en `lib/supabase.ts` exporta `supabase = createBrowserClient(url, anonKey)`. Falla en import si faltan env vars. Reutilizado por `AuthProvider` y por `lib/api.ts`.
- **Estado de sesión (R-002):** `AuthProvider` mantiene `user`/`session` en `useState`, inicializa con `supabase.auth.getSession()` (async, marca `isLoading: true` hasta resolver), y se suscribe a `supabase.auth.onAuthStateChange(...)` en `useEffect`. El unsubscribe se ejecuta en cleanup (R-002.4). Sincronización entre pestañas: la propia SDK escucha storage events; no se añade código extra.
- **Fetching de datos protegidos (R-006):** `lib/api.ts` añade un **interceptor JWT**:
  ```ts
  // dentro de fetchApi, antes de cada fetch (también en cada retry — R-006.5):
  const { data: { session } } = await supabase.auth.getSession()
  const authHeader = session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}
  ```
  Tras `res.status === 401`, dispara `supabase.auth.signOut()` y `window.location.assign(\`/login?next=\${encodeURIComponent(window.location.pathname)}\`)` (R-006.4). Mantiene la lógica de retry actual y la signatura de `api.*` sin cambios → ningún consumidor existente requiere refactor.
- **Estado global del resto de la app:** Zustand y React Query siguen como hasta ahora — auth NO los usa, no hay solape.
- **Eventos auth → UI:**
  1. Usuario completa `LoginForm` → `signInWithPassword()` resuelve OK → `onAuthStateChange("SIGNED_IN")` dispara → `AuthProvider` re-renderiza → `Topbar.AuthAction` y `useRequireAuth()` consumen el nuevo `user` en el mismo ciclo (R-002.2, R-005.4).
  2. Usuario pulsa logout → `signOut()` → `onAuthStateChange("SIGNED_OUT")` → todos los consumidores ven `user: null` (R-002.3, R-005.5).
- **Persistencia onboarding:** vía endpoints existentes/nuevos (decisión técnica del architect) llamados con `api.*` → interceptor inyecta JWT → backend valida con `get_current_user` + RLS.
- **GDPR (R-010):** dos nuevos métodos en `lib/api.ts`:
  - `api.exportUserData(): Promise<Blob>` → `GET /api/user/export`, devuelve JSON; el componente crea `URL.createObjectURL` y dispara descarga.
  - `api.deleteAccount(): Promise<void>` → `DELETE /api/user/account`; tras éxito el componente ejecuta `signOut()` local y navega.

---

### 6. Mapa Spec → componentes (trazabilidad)

| R-nnn | Componente/artefacto principal |
|---|---|
| R-001 | `lib/supabase.ts` (singleton + fail-loud) |
| R-002 | `lib/auth/AuthProvider.tsx` + `lib/auth/useAuth.ts` |
| R-003 | `app/signup/page.tsx` + `components/auth/SignupForm.tsx` + `components/auth/PasswordRulesHint.tsx` + `app/auth/verify/page.tsx` |
| R-004 | `app/login/page.tsx` + `components/auth/LoginForm.tsx` + `components/auth/MagicLinkForm.tsx` + `lib/auth-redirect.ts` |
| R-005 | `components/Providers.tsx` + `components/Topbar.tsx` + `components/auth/AuthAction.tsx` + `components/auth/UserMenu.tsx` + edición de `app/layout.tsx` (extracción) |
| R-006 | edición de `lib/api.ts` (interceptor + 401 handler) |
| R-007 | `app/onboarding/page.tsx` + `components/onboarding/OnboardingWizard.tsx` + 3 steps |
| R-008 | `app/profile/page.tsx` + `components/profile/ProfileView.tsx` |
| R-009 | `lib/auth/useRequireAuth.ts` + `components/auth/RequireAuthModal.tsx` + integración en CTAs existentes (`portfolio/page.tsx`, etc.) |
| R-010 | Backend (developer) + `components/profile/ExportDataButton.tsx` + `components/profile/DeleteAccountModal.tsx` (frontend) |

---

### 7. Coherencia con design system Stitch (§7 producto v1.6)

- Tokens en uso: `surface`, `paper-base`, `surface-container-low`, `ink-primary`, `on-surface-variant`, `accent-terra` (CTAs login/signup), `error`/`error-container` (errores form), `outline-variant` (bordes input).
- Tipografía: `font-headline-md` para títulos de página (`/login`, `/signup`, etc.), `font-body-md` para copy, `font-label-caps` para labels de formulario, **`font-data-sm` (JetBrains Mono) para mostrar email de usuario en avatar tooltip y para timestamps de "Registrado el"** — coherente con la regla §7.3 ("toda cifra/identificador técnico en mono").
- Botones: `btn-primary` (terracota) en submits principales, `btn-secondary` en "Saltar paso", botón destructivo en "Eliminar cuenta" con clase nueva `btn-destructive` (border + texto `error`, sin fondo terracota — evita confundir con CTA positivo).
- Iconografía: Material Symbols Outlined ya cargado en `<head>` — usar `person`, `mail`, `lock`, `logout`, `delete_forever`, `download`, `arrow_back`, `arrow_forward`.
- Avatar: círculo 32px con fondo `surface-container-high`, iniciales en `font-label-caps` `ink-primary`.

---

### 8. Riesgos y dependencias detectadas

1. **Server→Client del layout (impacto bajo, gestionado):** la decisión de extraer `Topbar` a client component y envolver `{children}` en `<Providers>` mantiene el layout raíz como Server, evitando regresión SEO y manteniendo streaming. **Riesgo residual:** hidratación: el `Topbar` mostrará brevemente `AuthAction` en estado `isLoading=true` (skeleton) hasta que `getSession()` resuelva. Mitigación: skeleton del mismo ancho/alto que `LoginLink`/`UserMenu` para evitar layout shift.

2. **Abandono en onboarding (riesgo UX medio):** 3 pasos sin valor inmediato pueden frustrar. **Mitigación ya en Spec:** "Saltar todo" desde paso 1 + "Saltar paso" por paso (R-007.2/3/5). Recomendación adicional: copy del progress indicator en plan "Paso 1 de 3 — opcional" para señalizar visualmente que se puede abandonar sin penalización.

3. **Modal vs redirección en CTAs (riesgo UX medio):** decisión tomada en §2 — modal para CTA in-page, redirección dura para URL directa. **Trade-off explícito:** un usuario que pulse "Guardar cartera" desde análisis de cartera Guest ve modal (menos disruptivo, conserva contexto). Si reviewer cuestiona, alternativa: redirección siempre, pero perderá datos no guardados de la sesión Guest.

4. **Flash de contenido protegido (riesgo seguridad UX):** `useRequireAuth()` debe bloquear el render del contenido protegido mientras `isLoading: true` (R-009.3). El `FullPageSpinner` debe cargar **inmediatamente** (no diferido) — si el spinner se carga vía dynamic import, hay riesgo de flash. **Acción para developer:** import estático del spinner en cada página protegida.

5. **Coherencia visual con Stitch (riesgo bajo):** las nuevas páginas de auth NO existen en el prototipo Stitch original — se diseñan desde cero respetando tokens. **Riesgo:** podrían sentirse "fuera del ecosistema" si no se replica la tarjeta tipo `Portfolio Card` (§7.7) como contenedor (`LoginCard`/`SignupCard` deben usar `bg-paper-base`, `border-subtle`, `rounded-lg`, padding 24-32px).

6. **GDPR — descarga de export con un solo request síncrono (riesgo bajo en MVP):** R-010.1 asume export ≤ unos pocos MB. Si un usuario futuro tiene 90 días de historial + 5 carteras + N alertas, el JSON podría crecer. **Mitigación deferida** (fuera de F-012, ya declarada en Spec "Fuera de alcance").

7. **Sincronización entre pestañas (riesgo bajo, ya cubierto):** la SDK Supabase emite `onAuthStateChange` ante storage events automáticamente; no hay que añadir BroadcastChannel ni listeners propios. Si en QA se observa lag > 1s, escalar a tech-analyst.

8. **Validación de password client-side vs server-side:** Supabase aplica reglas server-side configurables; nuestra validación cliente es solo UX. **Riesgo:** divergencia silenciosa si admin cambia la config en Supabase. **Acción para developer:** documentar en README que las reglas (≥8, ≥1 mayús, ≥1 núm) deben replicarse en Supabase Dashboard > Auth > Policies.

9. **Componente `Toast` posiblemente inexistente:** revisión del árbol `components/` indica que no existe un sistema de toasts global. Si el developer lo confirma, debe crear `components/ui/Toast.tsx` mínimo (sin librería externa — fuera de stack-tecnico). Alternativa válida: mostrar errores siempre inline (sin toasts). Recomendación: inline para errores de formulario, toast para acciones globales (export, delete, onboarding save).

---

### 9. Confirmación de alcance de escritura

- He escrito **únicamente** `proyecto/progress/design_frontend_auth.md`.
- **No** he modificado `proyecto/src/`, `proyecto/tests/`, `proyecto/docs/`, `proyecto/infra/`, `stack-tecnico.md` ni `features.json`.
- **No** he tocado la Spec `proyecto/docs/specs/auth-frontend.md` (la sección "Diseño frontend" seguirá como placeholder hasta la segunda pasada de spec-architect).
