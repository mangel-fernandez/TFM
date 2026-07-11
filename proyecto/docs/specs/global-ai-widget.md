# F-032: Global AI Assistant Widget (Floating)

## Descripción
Transformar la actual ruta aislada del chat de IA (`/chat`) en un componente universal flotante acoplado a la raíz del `LayoutShell`. Esto permite a los usuarios invocar a la Inteligencia Artificial desde cualquier parte del Dashboard, preservando la memoria (estado de React) de la conversación a medida que se navega por las distintas analíticas financieras.

## Requisitos de Negocio (R)

### R-001: Disponibilidad Universal del Widget
**Dado** un usuario logueado navegando por cualquier ruta protegida (ej: `/risk`, `/compare`)
**Cuando** haga clic en el botón circular (FAB) de Asistente IA en la esquina inferior derecha
**Entonces** se debe desplegar un panel emergiendo desde esa esquina, sin abandonar la página actual.

### R-002: Persistencia del Historial de Conversación
**Dado** una conversación activa iniciada en la pantalla de Noticias (`/news`)
**Cuando** el usuario cierre el panel, navegue a `/lab` y vuelva a abrir el panel flotante
**Entonces** el flujo de mensajes renderizado debe permanecer exactamente igual, sin reiniciarse, preservando el contexto.

### R-003: Compatibilidad y Reutilización de Backend
**Dado** que el usuario formula preguntas asíncronas
**Cuando** el sistema procese un prompt ("¿Cuál es el P90 de AAPL?")
**Entonces** el componente debe consumir los mismos conectores de red (SSE) hacia la capa Python `api/chat.py` que usaba el componente original, logrando reusabilidad total del framework LLM.

### R-004: Erradicación Segura de la Ruta Antigua
**Dado** que el nuevo widget suple toda la funcionalidad
**Cuando** el administrador compile la aplicación
**Entonces** la ruta previa en `app/chat/page.tsx` debe dejar de existir, y las redirecciones de la Navbar deben apuntar a la activación del Panel en lugar de a un salto de URL.

### R-005: Muro Premium para invitados *(Enmienda 2026-07-11 — consolida F-037)*
**Dado** un usuario NO autenticado en cualquier ruta
**Cuando** abre el panel del Asistente IA (FAB)
**Entonces** en lugar del input de chat ve el muro "Asistente Premium": mensaje de valor + CTA "Crear mi cuenta" que enlaza a `/signup`; el input de conversación solo se renderiza con sesión activa.

> **Nota de coherencia (2026-07-11):** el backend conserva el límite guest de
> 10 mensajes/día por IP en `/chat` y `/chat/stream` (Spec `agentic-chat.md`
> R-006) como **defensa en profundidad**: la API sigue siendo pública con
> límite, pero la UI oficial exige autenticación desde F-037. Decisión humana
> aprobada en sesión 2026-07-11 ("consolidar el muro premium").

## Diseño de Arquitectura
1. Crear el componente `components/chat/FloatingAssistant.tsx` trasladando todo el estado interno de persistencia.
2. Anclar el componente dentro del HOC `components/LayoutShell.tsx` (después de las rutas condicionales de autenticación).
3. Purgar `app/chat/*`.
4. (Opcional TDD): Redactar suites en Pytest si hubiera cambios en Backend, o en Cypress/Playwright para Frontend si el Harness lo exige (al ser lógica de cliente puro, confiaremos en React Testing o testing visual empírico).

> **Corrección 2026-07-09:** el punto 4 asumía que no había test runner de frontend configurado — es inexacto, el proyecto usa Vitest (`vitest.config.ts`) con 178 tests en verde (ver `stack-tecnico.md` §2). El problema real no era la ausencia de herramienta, sino que **ningún test basado en jsdom puede detectar esta clase de bug**: jsdom no calcula layout real ni el hit-testing que resulta de combinar `transform: scale()` con `pointer-events` — por eso la regresión pasó los tests existentes y solo se detectó en producción. Cerrar esta brecha de verdad requiere un E2E contra un navegador real (ver F-025 `e2e-smoke` en `features.json`, aún pendiente).

## 🐛 Bug Retrospective (Lessons Learned)

### Z-Index Mismatch & Pointer-Events Trap
Durante la implementación del `FloatingAssistant` (Julio 2026), se introdujo una regresión crítica de UI ("Click Hijacking") reportada tras completar F-018:

**Síntoma:** Todos los botones interactivos del `LayoutShell` superior y del contenido lateral (Cerrar sesión, Buscador Global, y Botones rápidos de módulos) dejaron de responder instantáneamente.
**Causa Inicial Dedicida por el Usuario:** El usuario pensó que una edición de persistencia en cookies de Next.js (`maxAge` de 1 año) en `locale.ts` había crasheado el cliente.  
**Causa Real Analizada:** El contenedor padre del componente Flotante Asistente (`fixed bottom-6 right-6 z-50 flex flex-col items-end`) **no tenía declaración `pointer-events-none`**. Su hijo emergente, aunque estaba plegado e invisible (`scale-50 opacity-0`), definía dimensiones fijas masivas (`w-[380px] h-[550px]`) que extendían los bordes de impacto (Hitbox) del contenedor padre invisible de capa `z-50` sobre la barra de navegación. El navegador estaba disparando los clics sobre el bloque en blanco en lugar de hacerlo sobre el DOM inferior (`z-40`).

**Procedimiento de Resolución:**
1. Insertar `pointer-events-none` en el bloque superior (`<div className="fixed ... z-50 pointer-events-none">`).
2. Insertar `pointer-events-auto` explícito en los hijos que PUEDEN ser clickeados (Botón de chat circular / Ventana interior del chat en estado activo).
*Nota AI Engineer:* En interfaces modernas (Tailwind/Next.js) con contenedores `z-index` masivos flotantes, forzar SIEMPRE el `pointer-events-none` en el Wrapper Padre absolutos.
