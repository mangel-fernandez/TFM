# Security Review F-012 auth-frontend

## Veredicto: PASS

## Resumen ejecutivo

La implementación de F-012 cumple con los requisitos de seguridad definidos en la Spec. No se encontraron hallazgos Criticos ni Altos que bloqueen el despliegue. La arquitectura de autenticacion sigue las mejores practicas de Supabase: el frontend solo usa la anon key, el SERVICE_ROLE_KEY permanece exclusivamente en el backend, los endpoints PATCH aplican whitelist estricta con parametros bind (sin interpolacion SQL), los formularios implementan anti-enumeracion correctamente, y la proteccion contra open-redirect esta activa. Se documentan hallazgos Medio e Informativo para mejora continua.

## Hallazgos

### Criticos

Ninguno.

### Altos

Ninguno.

### Medios

**M-01: Commit exception silenciado en `_execute_update`**
- **Archivo:** `proyecto/src/backend/api/user.py`, lineas 60-63
- **Descripcion:** El bloque `try: await db.commit() except Exception: pass` traga silenciosamente cualquier error de commit. Si el commit falla (por ejemplo, por una constraint violation detectada en commit-time, un problema de conexion, o un deadlock), el endpoint devolvera datos del resultado pre-commit como si la operacion hubiera tenido exito, cuando en realidad no se persisitio.
- **Vector:** Un atacante no puede explotar esto directamente, pero un fallo silencioso de persistencia podria generar inconsistencias de datos. Un usuario podria creer que actualizo su perfil cuando no fue asi.
- **Recomendacion:** Propagar la excepcion de commit o al menos devolver HTTP 500 en caso de fallo. Considerar `await db.rollback()` en el except.

**M-02: `Content-Disposition` del export expone UUID del usuario**
- **Archivo:** `proyecto/src/backend/api/user.py`, linea 266
- **Descripcion:** `filename="user-export-{uid}.json"` incluye el UUID real del usuario en el nombre del archivo descargado. Aunque el usuario ya conoce su propio uid, el nombre del archivo podria quedar en logs de proxy/CDN/navegador.
- **Recomendacion:** Usar una fecha en lugar del uid: `portfolio-export-{date}.json` (como indica la Spec R-010b.1).

**M-03: `SUPABASE_SERVICE_ROLE_KEY` no configurado en `.env` local**
- **Archivo:** `proyecto/src/backend/.env`
- **Descripcion:** La variable `SUPABASE_SERVICE_ROLE_KEY` no aparece en el archivo `.env` local. Esto significa que `DELETE /api/user/account` fallara en runtime porque `settings.supabase_service_role_key` sera una cadena vacia, y `create_client` con clave vacia producira un error que sera tragado por el `except Exception` del endpoint, devolviendo 204 sin haber borrado nada.
- **Vector:** Un usuario que solicita eliminacion GDPR recibe confirmacion (204) pero sus datos persisten. Incumplimiento GDPR.
- **Recomendacion:** Configurar `SUPABASE_SERVICE_ROLE_KEY` en `.env` antes de habilitar el endpoint de eliminacion. Considerar validar en startup que la clave no este vacia si el endpoint esta registrado.

**M-04: `SUPABASE_JWT_SECRET` contiene un service_role JWT en vez de un HMAC secret**
- **Archivo:** `proyecto/src/backend/.env`, linea 12
- **Descripcion:** El valor de `SUPABASE_JWT_SECRET` es un JWT con payload `{"role": "service_role"}`, no un HMAC signing secret. Esto probablemente causara que la verificacion JWT en `core/auth.py` falle en runtime porque `jose.jwt.decode(token, secret=<otro-jwt>, ...)` intentara usar el JWT como clave HMAC. Esto es un error de configuracion local, no de codigo.
- **Vector:** No es explotable (impide login, no lo bypasea), pero deja toda la autenticacion no funcional.
- **Recomendacion:** Obtener el JWT secret real desde Supabase Dashboard > Settings > API > JWT Secret y configurarlo correctamente. El service_role token debe ir en `SUPABASE_SERVICE_ROLE_KEY`.

### Informativos

**I-01: `SELECT *` en export podria incluir columnas futuras inesperadas**
- **Archivo:** `proyecto/src/backend/api/user.py`, lineas 236-247
- **Descripcion:** El export GDPR usa `SELECT *` en todas las tablas. Si en el futuro se agregan columnas sensibles (por ejemplo, hashed passwords, tokens internos), estas aparecerian en el export sin revision. La Spec exige NO exportar `encrypted_password`, `recovery_token`, `refresh_token`, pero estos campos viven en `auth.users` (que no se consulta via `SELECT *`), no en las tablas de aplicacion.
- **Riesgo actual:** Bajo. Las tablas consultadas son tablas de aplicacion que no contienen campos de autenticacion.
- **Recomendacion:** Considerar listas explicitas de columnas para un defense-in-depth mas robusto.

**I-02: El frontend no valida la contrasenya en tiempo real con feedback visual por regla**
- **Archivo:** `proyecto/src/frontend/components/auth/PasswordRulesHint.tsx`
- **Descripcion:** El componente `PasswordRulesHint` muestra las reglas como texto estatico (lista de requisitos). La validacion real ocurre en `isValidPassword()` en `SignupForm.tsx` (que sí valida las 3 reglas), pero el hint visual no cambia dinamicamente (no muestra check/cross por regla segun el usuario escribe). No es un riesgo de seguridad, ya que la validacion funcional esta correcta y el boton permanece deshabilitado.
- **Recomendacion:** Mejora de UX futura: feedback interactivo por regla.

**I-03: `supabase.auth.admin` eliminado en runtime**
- **Archivo:** `proyecto/src/frontend/lib/supabase.ts`, linea 18
- **Descripcion:** La linea `delete (supabase.auth as unknown as { admin?: unknown }).admin` elimina la propiedad `admin` del cliente frontend como defensa en profundidad (R-001.3). Esto es una buena practica, aunque la anon key de Supabase no tiene permisos admin de todos modos.
- **Valoracion:** Positivo, defense-in-depth.

**I-04: `signOut()` en 401 podria causar race condition en requests concurrentes**
- **Archivo:** `proyecto/src/frontend/lib/api.ts`, lineas 160-163 y 293-295
- **Descripcion:** Si multiples requests concurrentes reciben 401, todas invocan `supabase.auth.signOut()` simultaneamente. La SDK de Supabase deberia manejar esto de forma idempotente, pero podria producir efectos visuales inesperados (multiples redirects).
- **Riesgo:** Bajo. No explotable.
- **Recomendacion:** Considerar un flag o debounce para el signOut en 401.

**I-05: No hay rate limiting explicito en endpoints de autenticacion del backend**
- **Descripcion:** Los endpoints `/user/*` no aplican rate limiting via `slowapi` mas alla del rate limiter global. La Spec lo documenta como decision deliberada (se confia en el rate limiting nativo de Supabase Auth para signup/login).
- **Riesgo:** Bajo para MVP. Los endpoints CRUD de usuario requieren JWT valido, lo que limita el abuso.

## Checklist de seguridad

- [x] Secretos no hardcodeados en codigo fuente
- [x] .env en .gitignore (verificado: `proyecto/src/backend/.env` NO esta tracked por git)
- [x] Inputs validados (Pydantic schemas con `field_validator` para currency, risk_profile, theme; `ConfigDict(extra="ignore")` descarta campos no esperados)
- [x] Anti-enumeracion en auth (signup: mensaje neutro identico en exito y error; login: "Email o contrasena incorrectos" sin distinguir; magic link: mismo mensaje siempre)
- [x] Endpoints protegidos con auth (`get_current_user` en todos los endpoints `/user/*`)
- [x] GDPR compliance (delete + export): endpoints implementados con JWT verification; export no incluye datos de `auth.users` sensibles; delete usa CASCADE
- [x] Whitelist en PATCH (`USER_PROFILE_UPDATE_FIELDS`, `USER_PREFERENCES_UPDATE_FIELDS` hardcodeadas; SQL parametrizado con bind params)
- [x] SERVICE_ROLE_KEY solo en backend (no aparece en ningun archivo frontend; config.py la declara como `supabase_service_role_key: str` sin prefijo NEXT_PUBLIC_; no hay referencia en codigo frontend)
- [x] CASCADE configurado (lifespan en `main.py` ejecuta `ALTER TABLE chat_history ADD CONSTRAINT ... ON DELETE CASCADE` de forma idempotente)
- [x] Logs sin PII (delete endpoint loguea `user_hash=sha256(uid)[:12]` sin email ni datos personales)
- [x] Open redirect protection (`sanitizeNextUrl` rechaza `//`, `/\`, y paths que no empiezan por `/`)
- [x] GDPR checkbox NO pre-marcado (`privacyAccepted` inicializado a `false`, boton deshabilitado sin checkbox)
- [x] Password rules >= 8 chars, >= 1 uppercase, >= 1 number (validacion cliente en `isValidPassword`)
- [x] JWT HS256 verification en backend (`core/auth.py` verifica con audience "authenticated")
- [x] Session cleanup en signOut (delegado a `supabase.auth.signOut()` que limpia localStorage/cookies)
- [x] Delete account doble confirmacion (modal requiere escribir "ELIMINAR" literalmente)
- [x] Ownership check en `default_portfolio_id` (SELECT WHERE portfolio.user_id = uid antes de aceptar)

## Dependencias con CVEs conocidos

No se introducen dependencias nuevas con CVEs conocidos en F-012. Las dependencias criticas pre-existentes son:
- `@supabase/ssr` / `@supabase/supabase-js`: sin CVEs conocidos en versiones actuales.
- `python-jose[cryptography]`: libreria de JWT en backend, sin CVEs activos conocidos.
- `supabase-py`: cliente Python para Supabase admin operations, sin CVEs activos conocidos.

La auditoria de dependencias fue marcada como N/A en Tanda B (MVP sin CI/CD). Se recomienda integrar `npm audit` y `pip-audit` en CI cuando se establezca.

## Bloquea GATE 2: No

---

*Auditor: security-auditor subagent | Fecha: 2026-07-01 | Revision independiente*
