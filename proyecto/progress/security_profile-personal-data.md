# Informe security-auditor — F-015 profile-personal-data

> Agente: security-auditor · Fecha: 2026-07-04
> Motivo de aplicación: datos personales (PII: nombre, apellidos, fecha de nacimiento).

## Superficies revisadas

| Superficie | Revisión | Resultado |
|---|---|---|
| Autorización | `GET /me`, `PATCH /profile`, `GET /export` dependen de `get_current_user` (JWT); el `uid` sale del token, nunca del payload → imposible leer/escribir PII de terceros. | OK |
| Inyección SQL | Campos nuevos viajan como parámetros bind (`:first_name`…); los nombres de columna del `SET` salen de la whitelist `USER_PROFILE_UPDATE_FIELDS`, no del input. | OK |
| Validación de entrada | Triple capa: Pydantic (trim, longitudes 80/120, rango de fecha 1900↔hoy) → CHECK en BD → `maxLength`/`min`/`max` en la UI. | OK |
| Fuga en logs | Ningún log nuevo; el patrón existente solo registra `user_hash`. PII no aparece en logs. | OK |
| GDPR | Export incluye los campos nuevos (portabilidad, art. 20); borrado de cuenta elimina la fila `user_profiles` (cascade desde `auth.users`) → supresión (art. 17) cubierta. | OK |
| RLS | `user_profiles` mantiene RLS por fila; columnas nuevas cubiertas automáticamente. La migración no toca grants ni políticas. | OK |
| Tanda B | `verify_security.py`: baseline de secretos limpio; sin dependencias nuevas. | OK |

## Hallazgos

| # | Severidad | Hallazgo | Disposición |
|---|---|---|---|
| 1 | Medio (documentado) | Sin rate limiting específico en `PATCH /user/profile` — patrón pre-existente en todos los endpoints de perfil; mitigado por auth obligatoria. | Aceptado (coherente con F-012, ya documentado allí). |
| 2 | Info | `birth_date` es dato de categoría común (no especial del art. 9 RGPD); no requiere consentimiento reforzado. El aviso de la sección GDPR del perfil ya informa del tratamiento. | Sin acción. |

## Veredicto

**PASS** — 0 Críticos, 0 Altos, 1 Medio pre-existente documentado, 1 Informativo.
