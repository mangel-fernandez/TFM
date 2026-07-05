# Plan pre-acción — F-021 market-monitor-watchlist

> Agente: orchestrator · Skill: `pre_action_protocol.md`
> Plantilla: `templates/proyecto/pre-action-plan.md.template`
> Destino: `proyecto/progress/pre_action_market-monitor-watchlist.md`
> **Confirmación humana:** recibida («sí, arranca»)

## Clasificación

- **task_classification:** LARGE (DB-HEAVY)
- **Justificación:** Nueva tabla `user_watchlist` (migración Supabase), nuevo endpoint backend dedicado (`GET /market/overview`), endpoints CRUD de watchlist autenticados, componente frontend complejo con pestañas + sparklines + gestión de favoritos. Multi-módulo backend+frontend+BD.

## Diagnóstico

- Fase actual: sin feature activa (F-016 cerrada 2026-07-04)
- Feature activa: ninguna → arranca F-021
- Gates pendientes: ninguno

## Plan propuesto

1. **Orquestador** — registrar F-021 en `features.json`, pre-acción (este doc)
2. **database-reviewer** — diseño BD para `user_watchlist` (tabla, constraints, índices, migración)
3. **spec-architect** — Spec BDD con R-nnn (integra diseño BD)
4. 🛑 **GATE 1** — humano aprueba la Spec
5. **qa-engineer** — plan de tests (`plan_market-monitor-watchlist.md`)
6. **GATE 1.5** (automático si ≥5 R-nnn)
7. **Fase B** — TDD por R-nnn: qa-engineer (rojo) → developer (verde) → siguiente
8. **code-auditor** — refactor global
9. **database-reviewer** — pase de optimización BD
10. **reviewer** — veredicto PASS
11. **security-auditor** — veredicto PASS (auth + BD + PII de watchlist)
12. 🛑 **GATE 2** — humano aprueba implementación y deploy

### Gates que se alcanzarán

- [x] GATE 1 (Fase A — este ciclo, esperando aprobación)
- [ ] GATE 1.5
- [ ] GATE 2

### R-nnn previstos

A definir en Spec, estimados:
- R-001: endpoint `GET /market/overview` (quotes + mini-history para lista curada de 9 ETFs)
- R-002: monitor de mercado con 3 pestañas (Popular / Top / Under, 3 cards cada una)
- R-003: cards con sparkline, precio, variación y gradiente (adaptado al design system)
- R-004: migración BD `user_watchlist` (tabla, constraints, máx 3)
- R-005: endpoints CRUD watchlist (`GET/POST/DELETE /user/watchlist`)
- R-006: sección "Mis favoritos" en el dashboard para usuarios registrados
- R-007: búsqueda e integración de favoritos (reutiliza GlobalSearch/searchAssets)
