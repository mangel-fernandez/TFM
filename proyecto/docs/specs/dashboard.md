# Spec: Dashboard general

## Contexto
El dashboard es la página principal que da al usuario una vista rápida del mercado, acceso a las funcionalidades principales y resumen de cartera. Integra datos de búsqueda, detalle y análisis de cartera en una sola pantalla.

## Requerimientos

- **R-001:** La página principal (`/`) muestra cards con índices de mercado (S&P 500, NASDAQ, Dow Jones) con precio y variación
- **R-002:** Cada card de índice es clickable y lleva a `/asset/[ticker]`
- **R-003:** Sección "Acceso rápido" con enlaces a Búsqueda, Cartera y Asistente IA
- **R-004:** Si el usuario ha analizado una cartera en la sesión, se muestra resumen con métricas clave
- **R-005:** Sección de noticias de mercado con datos obtenidos de Yahoo Finance
- **R-006:** Layout responsive: cards de índices en fila, secciones en columnas en desktop

## Escenarios

### Escenario: R-001 — Cards de mercado
**Dado** un usuario en la página principal
**Cuando** la página carga
**Entonces** se muestran cards con ^GSPC, ^IXIC, ^DJI
**Y** cada card muestra nombre, precio y variación porcentual

### Escenario: R-002 — Navegación a detalle
**Dado** un usuario viendo un card de mercado
**Cuando** hace clic en el card
**Entonces** navega a `/asset/[ticker]` con el detalle del índice

### Escenario: R-003 — Acceso rápido
**Dado** un usuario en la página principal
**Entonces** ve enlaces a Búsqueda de activos, Análisis de cartera
**Y** cada enlace tiene icono o card visual

### Escenario: R-004 — Resumen de cartera (sesión)
**Dado** un usuario que ha analizado una cartera en la sesión
**Cuando** vuelve a la página principal
**Entonces** se muestra un card con Sharpe ratio, volatilidad y drawdown

### Escenario: R-005 — Noticias de mercado
**Dado** un usuario en la página principal
**Entonces** se muestra una lista de hasta 5 noticias recientes con título, fuente y enlace

### Escenario: R-006 — Layout responsive
**Dado** un usuario en cualquier dispositivo
**Cuando** la página se renderiza
**Entonces** los cards de índices se muestran en fila en desktop y en columna en móvil

## Consideraciones
- Los índices se obtienen de yfinance via backend (reutilizando endpoint existente)
- Las noticias se obtienen del endpoint de detalle de ^GSPC
- El resumen de cartera se guarda en sessionStorage/localStorage
- Sin autenticación: datos de cartera solo duran la sesión

## Fuera de alcance
- Personalización de dashboard
- Widgets configurables
- Datos históricos en dashboard
