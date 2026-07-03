# Plan pre-acción — F-015 profile-personal-data

> Agente: orchestrator · Skill: `pre_action_protocol.md`
> Plantilla: `templates/proyecto/pre-action-plan.md.template`
> Confirmación humana de arranque: recibida 2026-07-04 («puedes empezar por orden»).

## Clasificación

- **task_classification:** LARGE (DB-HEAVY)
- **Justificación:** Nuevas columnas en `user_profiles` (migración BD) + cambio de contrato API (`GET /user/me`, `PATCH /user/profile`, `GET /user/export`) + formulario frontend. Datos personales (PII) → `security_applies: true`.

## Diagnóstico

- Fase actual: sin feature activa (F-014 cerrada 2026-07-02).
- Feature activa: F-015 profile-personal-data (pending → arranca Fase A).
- Gates pendientes: 1 (Spec), 1.5 (probable: 6 R-nnn previstos), 2.
- Stack: `stack-tecnico.md` §7 completo; sin cambio de stack (no hay dependencia nueva ni cambio de BD) → **no requiere GATE 0**.
- Migraciones: el proyecto no usa Alembic; el esquema se gestiona con migraciones SQL vía MCP de Supabase (`apply_migration`), igual que en F-011.

## Plan propuesto

1. **Fase A:** database-reviewer (diseño de esquema, paso 3.7 DB-HEAVY) → `progress/db_profile-personal-data.md`.
2. spec-architect: Spec BDD `docs/specs/profile-personal-data.md` con diseño BD integrado.
3. 🛑 **GATE 1** — aprobación de la Spec por el humano.
4. GATE 1.5 (aplica: 6 R-nnn ≥ 5): plan de tests `progress/plan_profile-personal-data.md`.
5. **Fase B:** TDD por R-nnn (qa-engineer rojo → developer verde), refactor, pase de optimización database-reviewer (paso 11.5).
6. Doble puerta: reviewer + security-auditor (PII → obligatorio).
7. 🛑 **GATE 2** — aprobación final + cierre.

### Gates que se alcanzarán

- [ ] GATE 1
- [ ] GATE 1.5
- [ ] GATE 2

### R-nnn previstos

- R-001 migración BD (first_name, last_name, birth_date en `user_profiles`)
- R-002 GET /user/me expone los campos nuevos
- R-003 PATCH /user/profile persiste con validación de longitud/trim
- R-004 validación de birth_date (rango, formato) → 422
- R-005 export GDPR incluye los campos (serialización `date`)
- R-006 UI ProfileView muestra y edita los campos

## Pregunta al humano

Plan confirmado por instrucción explícita de arranque. Siguiente STOP: GATE 1 (Spec).
