from cachetools import LRUCache, TTLCache

_mem_cache: TTLCache = TTLCache(maxsize=512, ttl=30)

# Datos de movimiento lento (profile, metrics): TTL larga para no quemar
# cuota de Finnhub, más un almacén "último valor bueno" sin caducidad que se
# sirve si el proveedor falla (rate limit F-033) — los KPIs degradan a dato
# viejo en vez de desaparecer.
_slow_cache: TTLCache = TTLCache(maxsize=512, ttl=3600)
_last_good: LRUCache = LRUCache(maxsize=512)


def slow_get(key: str):
    return _slow_cache.get(key)


def slow_set(key: str, value):
    _slow_cache[key] = value
    _last_good[key] = value


def last_good_get(key: str):
    return _last_good.get(key)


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


def candles_key(symbol: str, resolution: str, from_ts: int, to_ts: int) -> str:
    return _cache_key("candles", symbol.upper(), resolution, str(from_ts), str(to_ts))


def news_key(symbol: str) -> str:
    return _cache_key("news", symbol.upper())


def search_key(query: str) -> str:
    return _cache_key("search", query.lower())
