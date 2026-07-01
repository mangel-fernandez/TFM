# Refactor F-012 auth-frontend

## Refactor aplicado
| Fichero | Cambio | Motivo |
|---|---|---|
| `src/frontend/lib/constants.ts` (nuevo) | Centralizar `CURRENCIES`, `RISK_PROFILES`, `EMAIL_RE`, `PASSWORD_MIN_LENGTH` | Eliminar duplicacion de constantes de dominio entre onboarding y perfil |
| `src/frontend/components/onboarding/OnboardingStepCurrency.tsx` | Importar `CURRENCIES` desde `@/lib/constants` en lugar de definirla local | Eliminar duplicacion |
| `src/frontend/components/onboarding/OnboardingStepRisk.tsx` | Importar `RISK_PROFILES` desde `@/lib/constants` en lugar de definirla local | Eliminar duplicacion |
| `src/frontend/components/profile/ProfileView.tsx` | Importar `CURRENCIES` y `RISK_PROFILES` desde `@/lib/constants` | Eliminar duplicacion |
| `src/frontend/components/auth/SignupForm.tsx` | Importar `EMAIL_RE` y `PASSWORD_MIN_LENGTH` desde `@/lib/constants`; extraer `NEUTRAL_SIGNUP_MSG` como constante nombrada | Eliminar duplicacion de regex y magic number; eliminar string repetido (anti-enumeracion) |
| `src/frontend/app/onboarding/page.tsx` | Eliminar segunda llamada a `useAuth()` (linea 33); reutilizar `authCtx` del primer hook | Doble suscripcion innecesaria al contexto |
| `src/frontend/lib/auth/index.ts` (nuevo) | Barrel export para `AuthProvider`, `AuthContext`, `useAuth`, `useRequireAuth` | Consolidar imports del modulo auth |
| `src/frontend/components/auth/LoginCard.tsx` | Extraer `TAB_BASE`, `TAB_ACTIVE`, `TAB_INACTIVE` como constantes de clase CSS | Eliminar duplicacion de logica de estilo en tabs |
| `src/frontend/components/profile/DeleteAccountModal.tsx` | Extraer `DELETE_CONFIRM_WORD` como constante; usarla en comparacion, aria-label y placeholder | Eliminar magic string |
| `src/backend/api/user.py` | Mover `import uuid` al top-level del modulo | Import dentro de funcion innecesario; reducir overhead |
| `src/backend/api/user.py` | Eliminar `_clean()` (no-op wrapper); usar `_row_to_dict` directamente en list comprehension | Codigo muerto (dict comprehension que solo copia) |
| `src/backend/api/user.py` | Simplificar `_row_to_dict`: eliminar rama redundante `isinstance(row, dict)` | La rama era identica al try generico; narrowing del except a TypeError/ValueError |
| `src/backend/api/user.py` | Extraer `_execute_update()` helper para SQL UPDATE+commit+constraint handling | Patron identico duplicado en `patch_profile` y `patch_preferences` |
| `src/backend/schemas/user.py` | Eliminar clase `UserExportResponse` y su `from typing import Any` | Codigo muerto: definida pero nunca importada ni usada |

## Estado de la suite
- Frontend: 57/57 tests passed (sin cambios respecto al estado previo; 1 suite pre-existente falla en home.test.tsx por falta de env var)
- Backend: 65 passed, 1 xfailed (sin cambios)
- Reversiones durante refactor: 1 (intento de extraer helpers compartidos en api.ts para fetchApi/fetchUserApi/fetchUserRaw rompio mocks de test; revertido inmediatamente)

## Mejoras detectadas (fuera de alcance)
- [ ] OnboardingStepRisk: los radio buttons no muestran texto visible junto a cada opcion (solo aria-label); el usuario ve 3 radio sin etiqueta
- [ ] AuthProvider interface: los tipos `any` en signInWithPassword/signUp/signInWithOtp/signOut deberian usar tipos Supabase (AuthResponse etc.) para mayor type safety; requiere actualizar tests
- [ ] api.ts: la logica de interceptor JWT + error 401 + error parsing se repite en fetchApi, fetchUserApi y fetchUserRaw (intento de DRY revertido por incompatibilidad con mocks); refactorizar junto con los tests
- [ ] Migrar imports existentes para usar barrel export `@/lib/auth` en lugar de paths completos
