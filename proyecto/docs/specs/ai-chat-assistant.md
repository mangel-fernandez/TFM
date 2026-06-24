# Spec: Chat asistido por IA

## Contexto
Asistente conversacional que responde preguntas en lenguaje natural sobre activos, cartera y noticias. Usa RAG para recuperar datos relevantes de los sistemas existentes (búsqueda, detalle, cartera, noticias) y Claude Haiku para generar respuestas.

## Requerimientos

- **R-001:** Endpoint `POST /api/v1/chat` que recibe un mensaje y contexto opcional, devuelve respuesta generada por Claude Haiku
- **R-002:** El sistema detecta la intención del mensaje y consulta las fuentes apropiadas:
  - Precio/detalle de activo → `asset_detail` (yfinance)
  - Búsqueda de activo → `search_assets` (yfinance)
  - Análisis de cartera → `portfolio_analyze` (con holdings simulados del mensaje)
  - Noticias → `news_search` (semántico, pgvector)
  - Mercado → `batch_assets` (índices)
- **R-003:** El chat mantiene historial de conversación en memoria por sesión (últimos 10 mensajes)
- **R-004:** Contexto del sistema: Claude responde solo sobre datos financieros, no da consejos de inversión ni predicciones
- **R-005:** Frontend: página `/chat` con interfaz de conversación estilo chat
- **R-006:** Los mensajes se muestran en formato markdown (renderizado básico)
- **R-007:** Indicador de "escribiendo..." mientras Claude genera respuesta

## Escenarios

### Escenario: R-001/R-005 — Consulta de precio
**Dado** un usuario en `/chat`
**Cuando** escribe "¿Cuál es el precio de AAPL?"
**Entonces** el sistema consulta `asset_detail` para AAPL
**Y** Claude responde con el precio actual y variación
**Y** la respuesta se muestra en la interfaz

### Escenario: R-002 — Búsqueda de activo
**Dado** un usuario en `/chat`
**Cuando** escribe "encuentra acciones de energía solar"
**Entonces** el sistema consulta `search_assets` con "solar energy"
**Y** Claude responde con una lista de resultados relevantes

### Escenario: R-002 — Análisis de cartera
**Dado** un usuario en `/chat`
**Cuando** escribe "analiza mi cartera: 50% AAPL, 30% MSFT, 20% GOOGL"
**Entonces** el sistema parsea los holdings del mensaje
**Y** consulta `portfolio_analyze`
**Y** Claude responde con métricas e interpretación

### Escenario: R-002 — Noticias
**Dado** un usuario en `/chat`
**Cuando** escribe "últimas noticias sobre Apple"
**Entonces** el sistema consulta `news_search` con "Apple"
**Y** Claude responde con un resumen de las noticias relevantes

### Escenario: R-003 — Historial
**Dado** un usuario que ha hecho varias preguntas
**Cuando** hace una pregunta de seguimiento como "¿y su rendimiento?"
**Entonces** el sistema usa el historial para inferir el contexto (el activo mencionado antes)

### Escenario: R-006 — Formato markdown
**Dado** un usuario en `/chat`
**Cuando** recibe una respuesta del asistente
**Entonces** el texto se renderiza con formato básico (negritas, listas, código)

### Escenario: R-007 — Estado escribiendo
**Dado** un usuario que envía un mensaje
**Entonces** se muestra un indicador "El asistente está escribiendo..."
**Y** al recibir la respuesta el indicador desaparece

## Consideraciones
- Sin streaming inicialmente (respuesta completa)
- Sin autenticación
- Historial solo en memoria del servidor (sesión por IP/usuario anónimo)
- Las consultas a APIs externas (yfinance) se hacen en tiempo real, no se cachean
- Claude Haiku se configura via `ANTHROPIC_API_KEY` en `.env`

## Fuera de alcance
- Streaming de respuestas
- Historial persistente en DB
- Múltiples modelos seleccionables
