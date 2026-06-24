# Spec: Búsqueda de activos financieros

## Contexto
El usuario necesita encontrar activos (fondos, ETFs, acciones, criptomonedas) para analizarlos. La búsqueda debe funcionar por ticker (símbolo) o por nombre, consultando APIs gratuitas y mostrando resultados enriquecidos con metadatos básicos.

## Requerimientos

- **R-001:** Búsqueda por ticker exacto devuelve el activo correspondiente
- **R-002:** Búsqueda por nombre parcial devuelve lista de coincidencias
- **R-003:** Búsqueda sin resultados devuelve lista vacía
- **R-004:** Búsqueda incluye activos de tipo acción, ETF y criptomoneda
- **R-005:** Resultado incluye: ticker, nombre, tipo, precio actual, moneda, variación diaria
- **R-006:** Error de API externa (timeout/500) devuelve error amigable, no crash
- **R-007:** Búsqueda con query vacía o demasiado corta (<2 chars) devuelve sugerencia de escribir más

## Escenarios

### Escenario: R-001 — Búsqueda por ticker exacto
**Dado** un usuario en la página de búsqueda
**Cuando** introduce "AAPL" en el buscador
**Entonces** el sistema devuelve un resultado con ticker "AAPL"
**Y** el resultado incluye nombre "Apple Inc.", tipo "stock", precio actual, moneda "USD" y variación diaria

### Escenario: R-002 — Búsqueda por nombre parcial
**Dado** un usuario en la página de búsqueda
**Cuando** introduce "Bitcoin" en el buscador
**Entonces** el sistema devuelve una lista de resultados que incluyen "Bitcoin" (BTC) como primera opción

### Escenario: R-003 — Búsqueda sin resultados
**Dado** un usuario en la página de búsqueda
**Cuando** introduce "ZZZZNOEXISTE" en el buscador
**Entonces** el sistema devuelve una lista vacía
**Y** muestra el mensaje "No se encontraron resultados para 'ZZZZNOEXISTE'"

### Escenario: R-004 — Búsqueda multi-tipo
**Dado** un usuario en la página de búsqueda
**Cuando** introduce "SPY" en el buscador
**Entonces** el sistema devuelve el ETF "SPY" (SPDR S&P 500 ETF)
**Y** el resultado incluye el tipo "ETF"

### Escenario: R-005 — Resultados con metadatos completos
**Dado** un usuario que ha realizado una búsqueda con resultados
**Cuando** el sistema presenta los resultados
**Entonces** cada resultado incluye: ticker, nombre, tipo, precio actual, moneda y variación diaria

### Escenario: R-006 — Error de API externa
**Dado** que la API de Yahoo Finance no responde (timeout)
**Cuando** el usuario busca "AAPL"
**Entonces** el sistema devuelve un error controlado con mensaje "Servicio de datos no disponible. Inténtalo de nuevo."
**Y** el backend registra el error en logs sin exponer detalles internos

### Escenario: R-007 — Query vacía o demasiado corta
**Dado** un usuario en la página de búsqueda
**Cuando** introduce "" (vacío) o "A" (1 carácter)
**Entonces** el sistema no realiza la búsqueda
**Y** muestra "Introduce al menos 2 caracteres para buscar"

## Casos límite considerados
- Caracteres especiales en la query (espacios, símbolos)
- Ticker versus nombre (el sistema debe buscar en ambos campos)
- Límite de resultados: máximo 10 por tipo de activo
- Rate limiting de APIs gratuitas: caché en BD con TTL de 5 minutos

## Fuera de alcance
- Búsqueda con filtros avanzados (por sector, región, mercado)
- Búsqueda por ISIN o CUSIP
- Historial de búsquedas del usuario
