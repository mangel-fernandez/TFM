# Auditoría de seguridad — F-016 topbar-global-search (Fase B)

> Agente: security-auditor (doble puerta) · Fecha: 2026-07-04
> Veredicto: **PASS** — 0 Críticos · 0 Altos · 0 Medios · 1 Informativo
> Tanda B scan: `verify_security.py` limpio · sin dependencias nuevas

## Superficie analizada

Feature solo-frontend sobre endpoints GET públicos ya existentes. Superficies: input de
búsqueda del usuario, localStorage, listeners globales de teclado, navegación por router.

## Verificaciones

- **Query del usuario → URL:** `api.searchAssets` ya aplica `encodeURIComponent` (patrón F-002); el componente no construye URLs con el query crudo.
- **Ticker → navegación:** `router.push("/asset/" + encodeURIComponent(ticker))` — y el ticker procede de la respuesta de la API o del localStorage validado, nunca de texto libre.
- **localStorage sin PII:** solo `{ticker, name, type}` (datos públicos de mercado); los precios NUNCA se persisten. Lectura con try/catch + validación de forma: JSON corrupto o manipulado degrada a lista vacía sin excepción; un `ticker` no-string se descarta.
- **Listener global de teclado:** solo reacciona a Ctrl/Cmd+K y Escape; no lee ni almacena el texto tecleado fuera del componente; limpiado en unmount (sin fugas al navegar).
- **XSS:** todo el contenido se renderiza vía JSX (escape automático de React); sin `dangerouslySetInnerHTML`; el SVG del sparkline se genera de números (`toFixed`), no de strings externos.
- **Sin auth ni datos de usuario:** endpoints públicos de solo lectura; sin cambios de backend; la feature funciona igual para guest y autenticado.

## Informativos (no requieren acción)

1. **localStorage es escribible por cualquier script del mismo origen:** un XSS previo en la app podría inyectar entradas en "recientes" — pero la validación de forma y el `encodeURIComponent` en la navegación limitan el impacto a mostrar un nombre extraño (escapado por React). No introduce vector nuevo; la defensa real contra XSS es global (React + sin HTML crudo).
