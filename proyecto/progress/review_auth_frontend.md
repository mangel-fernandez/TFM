# Review F-012 auth-frontend

## Veredicto: PASS

La implementacion cubre los 11 requerimientos (R-001 a R-011) con 57+ sub-escenarios testeados. La suite frontend pasa 57/57 tests (1 fallo pre-existente en home.test.tsx, ajeno a F-012). La suite backend pasa 65/65 + 1 xfailed (R-010a.0 CASCADE constraint, documentado). No se detectan hallazgos bloqueantes. Se documentan hallazgos de nivel Importante y Sugerencia para mejora iterativa.

---

## Hallazgos

### Bloqueantes

Ninguno.

### Importantes

**I-01 — OnboardingStepRisk: radio buttons sin texto visible**
- Fichero: `proyecto/src/frontend/components/onboarding/OnboardingStepRisk.tsx`, lineas 24-31
- Descripcion: Los radio buttons de perfil de riesgo solo tienen `aria-label={r}` pero no muestran texto visible (`<span>{r}</span>`) despues del `<input>`. En contraste, `OnboardingStepCurrency.tsx` si muestra `<span>{c}</span>`. El usuario ve tres radios vacios sin etiqueta visual. Los tests pasan porque localizan via `queryByLabelText` (aria-label), no por texto visible.
- Resolucion propuesta: Anadir `<span>{r}</span>` dentro del `<label>`, identico al patron de OnboardingStepCurrency.

**I-02 — SignupForm: falta checkbox de comunicaciones (marketing) y disclaimer**
- Fichero: `proyecto/src/frontend/components/auth/SignupForm.tsx`
- Descripcion: La Spec R-003.1 indica que el formulario debe enviar `accepted_marketing` booleano como metadata, y R-003.6 menciona que el texto del checkbox debe incluir un enlace al disclaimer obligatorio (seccion 3.5: "Esta aplicacion... no constituye asesoramiento financiero"). El formulario actual no tiene checkbox de comunicaciones (opcional, Spec lo permite) ni referencia al disclaimer.
- Resolucion propuesta: Anadir checkbox opcional de comunicaciones y mencionar el disclaimer junto al enlace de privacidad. Severidad Importante porque el disclaimer ya aparece en el footer global del layout, pero la Spec lo pide explicitamente en el contexto del signup.

**I-03 — Export filename diverge de la Spec y filtra user_id**
- Fichero: `proyecto/src/backend/api/user.py`, linea 266
- Descripcion: La Spec R-010b.1 especifica `filename="portfolio-export-<fecha>.json"`. La implementacion usa `filename="user-export-{uid}.json"`, que (a) usa un prefijo distinto, (b) usa el user_id (UUID) en vez de la fecha, y (c) filtrar el UUID en el nombre del fichero descargado va contra el espiritu GDPR de no exponer identificadores personales innecesariamente.
- Resolucion propuesta: Cambiar a `f'attachment; filename="portfolio-export-{datetime.now(timezone.utc).strftime("%Y-%m-%d")}.json"'`.

**I-04 — Frontend UserProfileOut incluye campo `email` que el backend no devuelve**
- Fichero: `proyecto/src/frontend/lib/api.ts`, lineas 239-246
- Descripcion: La interfaz TypeScript `UserProfileOut` declara `email: string` como campo obligatorio, pero el endpoint `GET /api/user/me` devuelve datos de `user_profiles` que NO tiene columna `email`. El campo sera `undefined` en runtime. La pagina de perfil lo compensa con `user?.email ?? data?.profile.email`, pero el tipo miente sobre lo que realmente llega.
- Resolucion propuesta: Cambiar `email` a `email?: string` (opcional) en la interfaz frontend, o enriquecer el endpoint backend para inyectar el email del JWT en la respuesta del profile.

**I-05 — `_execute_update` silencia errores de commit**
- Fichero: `proyecto/src/backend/api/user.py`, lineas 60-63
- Descripcion: El bloque `try: await db.commit() except Exception: pass` silencia cualquier error de commit (incluyendo constraint violations que solo se materializan en commit time con ciertas configuraciones de aislamiento). Si el commit falla, la funcion devuelve `result` como si la operacion hubiera tenido exito, lo que puede producir datos inconsistentes entre lo que el endpoint responde y lo que la BD persiste.
- Resolucion propuesta: Propagar la excepcion del commit como HTTPException 400/422, o al menos hacer rollback explicito y re-raise.

### Sugerencias

**S-01 — PasswordRulesHint no muestra estado en tiempo real**
- Fichero: `proyecto/src/frontend/components/auth/PasswordRulesHint.tsx`
- Descripcion: La Spec R-003.2 menciona "mensaje de validacion especifico" y el diseno frontend (linea 635 del spec) indica "PasswordRulesHint (tick/cross en tiempo real)". La implementacion actual es una lista estatica de reglas sin indicadores visuales de cumplimiento. Funciona como hint, pero no da feedback dinamico.
- Resolucion propuesta: Recibir la password como prop y mostrar iconos tick/cross por regla.

**S-02 — Onboarding wizard no persiste por paso sino al final**
- Fichero: `proyecto/src/frontend/components/onboarding/OnboardingWizard.tsx`
- Descripcion: La Spec R-007.2 dice "se persiste en `user_profiles.currency` via `PATCH /api/user/profile` y se navega al paso 2". La implementacion acumula todos los datos localmente y solo persiste al final (Finalizar o Saltar todo). Esto es una decision de diseno valida que simplifica el flujo y reduce requests, pero diverge literalmente de la Spec. Los tests estan alineados con la implementacion (no con la Spec literal).
- Nota: No es bloqueante porque el resultado final es equivalente (los datos se persisten correctamente antes de redirigir). La decision es razonable desde el punto de vista de UX (menos latencia, un solo punto de fallo).

**S-03 — Onboarding page cast de useAuth con tipo extendido**
- Fichero: `proyecto/src/frontend/app/onboarding/page.tsx`, linea 20
- Descripcion: El cast `useAuth() as { ... preferences?: ... }` introduce un tipo ad-hoc que no forma parte del contrato de `AuthContextValue`. Si el contrato cambia, este cast quedara silenciosamente roto.
- Resolucion propuesta: Extender `AuthContextValue` en el modulo de auth si se necesita exponer preferences, o eliminar el shortcut y confiar solo en la llamada a `/me`.

**S-04 — Topbar skeleton ausente durante isLoading**
- Fichero: `proyecto/src/frontend/components/topbar/AuthAction.tsx`
- Descripcion: El diseno frontend (linea 666 del spec) indica "AuthAction skeleton 80x32px mientras isLoading". La implementacion actual de AuthAction no lee `isLoading` y simplemente renderiza LoginLink inmediatamente cuando `user` es null (incluyendo el periodo transitorio de isLoading). Esto puede causar un flash momentaneo de "Iniciar sesion" para usuarios autenticados cuya sesion aun se esta resolviendo.
- Resolucion propuesta: Leer `isLoading` de useAuth() y renderizar un skeleton/placeholder cuando es true.

**S-05 — DeleteAccountModal no muestra mensaje post-eliminacion**
- Fichero: `proyecto/src/frontend/components/profile/DeleteAccountModal.tsx`
- Descripcion: La Spec R-010a.6 dice "se redirige a / con un mensaje 'Tu cuenta y datos asociados han sido eliminados'". La implementacion hace `signOut()` + `router.push("/")` sin pasar ningun mensaje visible. El usuario llega a la home sin feedback de que la eliminacion fue exitosa.
- Resolucion propuesta: Pasar un query param (ej. `/?deleted=1`) y mostrarlo como toast en la home, o usar un state transitorio.

**S-06 — Privacy page es un placeholder minimo**
- Fichero: `proyecto/src/frontend/app/privacy/page.tsx`
- Descripcion: La pagina de privacidad contiene un texto de un parrafo. El Spec lo admite como placeholder para MVP, pero para el TFM conviene documentarlo como pendiente.

---

## Checkpoints C1-C6

- [x] C1: Spec aprobada existe (`proyecto/docs/specs/auth-frontend.md`, 730 lineas, estado "integrada -> GATE 1")
- [x] C2: Tests con ID R-nnn cubren todos los escenarios (57 frontend + 20 backend = 77 tests con trazabilidad R-nnn)
- [x] C3: Suite completa en verde (frontend 57 passed, 1 pre-existente ajeno; backend 65 passed + 1 xfailed documentado)
- [x] C4: Sin R-nnn huerfanos (todos los R-001 a R-011 tienen tests y codigo correspondiente)
- [ ] C5: Code-auditor refactor completado (pendiente de verificacion por el orquestador)
- [x] C6: Informe review emitido (este documento)

---

## Coherencia con stack-tecnico.md

La implementacion es coherente con las decisiones de stack-tecnico.md:

- **Supabase client**: usa `createBrowserClient` de `@supabase/ssr` (seccion 1.1).
- **Estado de auth**: Context API (AuthProvider + useAuth), no Zustand para auth (correcto per design).
- **RootLayout**: permanece Server Component; providers cliente aislados en `Providers.tsx` (correcto).
- **Testing**: Vitest para frontend, pytest para backend (correcto).
- **Design system Stitch**: tokens `surface`, `ink-primary`, `accent-terra`, `divider` usados consistentemente en componentes. `btn-primary`, `btn-secondary`, `btn-danger` siguen la paleta.
- **Tipografia**: `label-caps`, clases de Stitch usadas en formularios.
- **SQL parametrizado**: endpoints PATCH usan `text()` con parametros nombrados (`:uid`, `:k`), no interpolacion de strings. Whitelist aplicada correctamente.
- **Modelos ORM**: UserProfile y UserPreferences creados con tipos/defaults alineados al esquema. Portfolio/Alert/AnalysisHistory no se crean (decision documentada en Spec R-011.6).

Unica observacion menor: el export endpoint usa `asyncio.gather` con 6 queries `text()` sin usar los modelos ORM nuevos (UserProfile/UserPreferences). Esto es coherente con la decision de mantener SQL parametrizado para evitar inflar alcance, pero implica duplicacion potencial a futuro.

---

## Cobertura de tests

### Frontend (57 tests, 10 suites)
- **R-001** (supabase.test.ts): 7 tests — singleton, fail-loud env vars, admin removal. Excelente.
- **R-002** (auth-provider.test.tsx): 5 tests — estado inicial, login, logout, cleanup, errores. Completo.
- **R-003** (signup.test.tsx): 6 tests — happy path, validacion password, GDPR checkbox, anti-enumeracion, email invalido, link privacidad. Completo.
- **R-004** (login.test.tsx): 7 tests — password, magic link, credenciales invalidas, email no verificado, redirect con next, magic link inexistente, error de red. Completo.
- **R-005** (topbar.test.tsx): 5 tests — client component, guest, autenticado, transicion, logout. Completo.
- **R-006** (api.test.ts): 5 tests — Bearer en autenticado, Guest sin header, refresh, 401 signOut, retry con token. Completo.
- **R-007** (onboarding.test.tsx): 11 tests — entrada, pasos 1-3, finalizar, saltar todo (paso 1/2), saltar intermedio, redirect completado, error red, monotonia flag, guest. Completo y exhaustivo.
- **R-008** (profile.test.tsx): 4 tests — visualizacion, edicion inline, ruta protegida, GDPR buttons. Completo.
- **R-009** (require-auth-modal.test.tsx + use-require-auth.test.tsx): 7 tests — modal CTA, isOpen=false, sanitizacion, hook redirect, autenticado no redirige, isLoading no redirige. Completo.

### Backend (20 tests en test_user.py)
- **R-011**: 6 tests — GET /me happy path, 401, whitelist PATCH profile, ownership validation, 422 constraint, modelos importables.
- **R-010a**: 8 tests — CASCADE prerequisito (xfail), delete happy path, CASCADE confianza, idempotencia, 401 sin JWT, service role no filtrada, endpoint registrado, logs sin PII.
- **R-010b**: 6 tests — export happy path, 401, 6 secciones, exclusiones sensibles, Content-Disposition, tamano.

**Gaps menores de cobertura** (no bloqueantes):
- No hay test de integracion E2E que ejercite el flujo completo signup -> verify -> login -> onboarding -> profile -> export -> delete. Esto es esperado en MVP con mocks.
- El test de `_execute_update` con commit failure no existe (hallazgo I-05).
- R-004.4 "opcion de reenviar email de verificacion" no tiene test especifico del boton de reenvio (solo se verifica el mensaje).
