from cachetools import LRUCache, TTLCache

_mem_cache: TTLCache = TTLCache(maxsize=512, ttl=30)

# Datos de movimiento lento (profile, metrics): TTL larga para no quemar
# cuota de Finnhub, más un almacén "último valor bueno" sin caducidad que se
# sirve si el proveedor falla (rate limit F-033) — los KPIs degradan a dato
# viejo en vez de desaparecer.
_slow_cache: TTLCache = TTLCache(maxsize=512, ttl=3600)
_last_good: LRUCache = LRUCache(maxsize=512)

# Series históricas de velas diarias: no cambian intradía salvo la última
# vela, pero portfolio/risk/stress/quant las re-pedían al proveedor en cada
# análisis (get_price_series no cacheaba y la clave de get_asset_history
# rotaba cada segundo al incluir time.time()). 10 min de TTL corta ese gasto
# de cuota sin dejar los gráficos visiblemente desactualizados.
_series_cache: TTLCache = TTLCache(maxsize=256, ttl=600)


def slow_get(key: str):
    return _slow_cache.get(key)


def slow_set(key: str, value):
    _slow_cache[key] = value
    _last_good[key] = value


def last_good_get(key: str):
    return _last_good.get(key)


def series_get(key: str):
    return _series_cache.get(key)


def series_set(key: str, value):
    _series_cache[key] = value


def series_key(symbol: str, scope: str) -> str:
    """`scope` distingue el consumidor: "hist:{period}" (get_asset_history)
    o "{days}d" (get_price_series) — mismos datos, formatos de salida
    distintos, así que no comparten entrada de caché."""
    return _cache_key("series", symbol.upper(), scope)


def _cache_key(prefix: str, *parts: str) -> str:
    return f"{prefix}:" + ":".join(parts)


def mem_get(key: str):
    return _mem_cache.get(key)


def mem_set(key: str, value):
    _mem_cache[key] = value


def quote_key(symbol: str) -> str:
    return _cache_key("quote", symbol.upper())


def profile_key(symbol: str) -> str:
    return _cache_key("profile", symbol.upper())


def metrics_key(symbol: str) -> str:
    return _cache_key("metrics", symbol.upper())


def news_key(symbol: str) -> str:
    return _cache_key("news", symbol.upper())


def search_key(query: str) -> str:
    return _cache_key("search", query.lower())


def fx_key(base: str, target: str) -> str:
    return _cache_key("fx", base.upper(), target.upper())
