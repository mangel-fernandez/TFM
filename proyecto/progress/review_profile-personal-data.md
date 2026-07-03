# Informe reviewer — F-015 profile-personal-data

> Agente: reviewer · Fecha: 2026-07-04
> Entradas: Spec `docs/specs/profile-personal-data.md`, diff Fase B, salida de tests.

## Alcance revisado

- `infra/migrations/add_personal_data_to_user_profiles.sql` (nuevo)
- `src/backend/models/user_profile.py`, `schemas/user.py`, `api/user.py`
- `src/frontend/lib/api.ts`, `components/profile/ProfileView.tsx`
- Tests: `tests/backend/api/test_profile_personal_data.py` (12), `tests/frontend/components/profile-personal-data.test.tsx` (5)

## Trazabilidad R-nnn (paso 15)

- [x] Cada R-nnn tiene test(s) con su ID en el nombre (R-001×2, R-002×2, R-003×3, R-004×4, R-005×1, R-006×5).
- [x] Cada test asevera los «Entonces» de su escenario.
- [x] Suite completa en verde: BE 95 pass + 1 xfail; FE 69 pass + 2 skip (los 2 skip son la discrepancia magic link de F-012, ajena a esta feature).
- [x] Sin R-nnn huérfanos.

## Hallazgos

| # | Severidad | Hallazgo | Resolución |
|---|---|---|---|
| 1 | Sugerencia | `display_name` (campo pre-existente) sigue sin `max_length` en `UserProfileUpdate`; un valor >120 acaba en 400 genérico desde la BD en vez de 422. | Backlog menor — pre-existente, fuera del alcance de la Spec. |
| 2 | Sugerencia | La fecha se muestra en ISO (`1985-03-14`) en la vista; formato localizado es-ES sería más amable. | Cosmético; la Spec acepta ambos. Candidato a F-018 (i18n). |
| 3 | Nota | Orden correcto en `jsonable()`: rama `date` tras `datetime` (datetime es subclase de date) — verificado con test R-005.1. | — |

Ningún hallazgo Bloqueante ni Importante.

## Veredicto

**PASS** — 0 Bloqueantes, 0 Importantes, 2 Sugerencias.
