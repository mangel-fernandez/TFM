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

## Diseño de Arquitectura
1. Crear el componente `components/chat/FloatingAssistant.tsx` trasladando todo el estado interno de persistencia.
2. Anclar el componente dentro del HOC `components/LayoutShell.tsx` (después de las rutas condicionales de autenticación).
3. Purgar `app/chat/*`.
4. (Opcional TDD): Redactar suites en Pytest si hubiera cambios en Backend, o en Cypress/Playwright para Frontend si el Harness lo exige (al ser lógica de cliente puro, confiaremos en React Testing o testing visual empírico al no haber Jest configurado).
