# Spec: Ficha de activo

## Contexto
El usuario necesita ver información detallada de un activo financiero: métricas clave, evolución histórica del precio con gráfico interactivo, y noticias relacionadas. Se accede desde el resultado de búsqueda o URL directa.

## Requerimientos

- **R-001:** GET `/api/v1/assets/{ticker}` devuelve detalle completo del activo
- **R-002:** GET `/api/v1/assets/{ticker}/history` devuelve datos históricos (fecha, precio apertura/cierre/máximo/mínimo, volumen)
- **R-003:** Activo inexistente devuelve 404 con mensaje claro
- **R-004:** Página `/asset/[ticker]` renderiza tarjeta con métricas clave (market cap, P/E, volumen, rango 52 semanas)
- **R-005:** Página renderiza gráfico de evolución del precio (Recharts, período seleccionable: 1M, 3M, 6M, 1Y, 5Y)
- **R-006:** Página muestra noticias relacionadas (hasta 5) con título, fecha, fuente
- **R-007:** Error de API externa devuelve mensaje amigable y sugerencia de reintentar

## Escenarios

### Escenario: R-001 — Detalle completo de activo
**Dado** un ticker válido "AAPL"
**Cuando** se llama GET `/api/v1/assets/AAPL`
**Entonces** la respuesta incluye: ticker, nombre, tipo, sector, industria, market_cap, pe_ratio, volumen, rango_52semanas (bajo, alto), precio, moneda, variación diaria

### Escenario: R-002 — Historial de precios
**Dado** un ticker válido "AAPL"
**Cuando** se llama GET `/api/v1/assets/AAPL/history?period=1y`
**Entonces** la respuesta es un array de objetos con: date, open, close, high, low, volume
**Y** cada fecha está en formato ISO

### Escenario: R-003 — Activo inexistente
**Dado** un ticker inválido "ZZZZNOEXISTE"
**Cuando** se llama GET `/api/v1/assets/ZZZZNOEXISTE`
**Entonces** la respuesta es 404
**Y** el body incluye detail: "Activo no encontrado"

### Escenario: R-004 — Tarjeta de métricas
**Dado** un usuario en `/asset/AAPL`
**Cuando** la página carga los datos del activo
**Entonces** se muestra tarjeta con: market cap, P/E ratio, volumen diario, rango 52 sem., precio actual y variación

### Escenario: R-005 — Gráfico de evolución
**Dado** un usuario en `/asset/AAPL`
**Cuando** los datos históricos están disponibles
**Entonces** se renderiza un gráfico de líneas con precio de cierre vs fecha
**Y** hay botones para cambiar período (1M, 3M, 6M, 1Y, 5Y)

### Escenario: R-006 — Noticias relacionadas
**Dado** un usuario en `/asset/AAPL`
**Cuando** la página carga las noticias del activo
**Entonces** se muestran hasta 5 noticias con título, fecha, fuente
**Y** cada noticia es un enlace clickable

### Escenario: R-007 — Error de API externa
**Dado** que la API de Yahoo Finance no responde
**Cuando** se llama GET `/api/v1/assets/AAPL`
**Entonces** la respuesta es 503
**Y** el body incluye detail: "Servicio de datos no disponible. Inténtalo de nuevo."

## Casos límite considerados
- Ticker con caracteres especiales (p.ej. "BRK.B", "BTC-USD")
- Período sin datos históricos (activo recién listado)
- Rate limiting de Yahoo Finance
- Noticias en blanco (activo sin cobertura mediática)

## Fuera de alcance
- Recomendaciones de compra/venta
- Predicciones de precio futuro
- Datos de balance/financieros detallados (ingresos, EPS, etc.)
