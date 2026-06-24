# Spec: Noticias financieras con RAG

## Contexto
Agregar noticias financieras de activos seguidos, almacenarlas con embeddings vectoriales en pgvector y permitir búsqueda semántica (RAG). Sin API externa de noticias (se usa la data que ya devuelve Yahoo Finance en el detalle de activos).

## Requerimientos

- **R-001:** Modelo `NewsArticle` en SQLAlchemy con título, contenido, fuente, fecha, ticker_relacionado, url y embedding vectorial (dim 384, all-MiniLM-L6-v2)
- **R-002:** La extensión pgvector se habilita automáticamente al inicializar la DB
- **R-003:** Endpoint `POST /api/v1/news/fetch` que obtiene noticias recientes de Yahoo Finance para una lista de tickers y las almacena (con embeddings)
- **R-004:** Endpoint `GET /api/v1/news/search?q=...` que busca noticias por similitud semántica (embedding cosine distance)
- **R-005:** Endpoint `GET /api/v1/news/recent?limit=20` que devuelve las noticias más recientes
- **R-006:** Frontend: página `/news` con feed cronológico y buscador semántico
- **R-007:** Los embeddings se generan con `sentence-transformers/all-MiniLM-L6-v2` (modelo local, sin API key)

## Escenarios

### Escenario: R-001/R-002 — Modelo y extensión
**Dado** que la base de datos se inicializa
**Cuando** se ejecuta la migración
**Entonces** se habilita la extensión vector
**Y** se crea la tabla `news_articles` con columna `embedding vector(384)`

### Escenario: R-003 — Fetch de noticias
**Dado** un ticker válido (ej: AAPL)
**Cuando** se llama a `POST /api/v1/news/fetch` con `{"tickers": ["AAPL", "MSFT"]}`
**Entonces** se obtienen noticias de Yahoo Finance para cada ticker
**Y** se generan embeddings para cada artículo
**Y** se almacenan en la base de datos (upsert por URL)
**Y** se devuelve el conteo de artículos nuevos

### Escenario: R-004 — Búsqueda semántica
**Dado** que hay noticias almacenadas con embeddings
**Cuando** se llama a `GET /api/v1/news/search?q=lanzamiento+iphone`
**Entonces** se devuelven hasta 10 noticias ordenadas por similitud semántica
**Y** cada resultado incluye título, fuente, fecha, ticker, url y score de similitud

### Escenario: R-005 — Feed reciente
**Dado** que hay noticias almacenadas
**Cuando** se llama a `GET /api/v1/news/recent?limit=5`
**Entonces** se devuelven las 5 noticias más recientes ordenadas por fecha descendente

### Escenario: R-006 — Frontend
**Dado** un usuario en `/news`
**Cuando** la página carga
**Entonces** se muestra feed de noticias recientes
**Y** un campo de búsqueda semántica
**Y** al buscar se actualizan los resultados con el texto consultado

## Consideraciones
- El modelo de embeddings se carga una vez al inicio (singleton) y se reusa
- Las noticias duplicadas se evitan mediante upsert por URL
- Sin autenticación ni CRUD completo (solo fetch + search + feed)
- La migración se hace con SQLAlchemy `create_all` + hook `CREATE EXTENSION IF NOT EXISTS vector`

## Fuera de alcance
- Programación periódica de fetch (cron/scheduler)
- Múltiples fuentes de noticias
- Filtros por ticker, fecha, etc.
