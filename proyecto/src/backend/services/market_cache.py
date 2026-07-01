from cachetools import TTLCache

_mem_cache: TTLCache = TTLCache(maxsize=512, ttl=30)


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


def candles_key(symbol: str, resolution: str, from_ts: int, to_ts: int) -> str:
    return _cache_key("candles", symbol.upper(), resolution, str(from_ts), str(to_ts))


def news_key(symbol: str) -> str:
    return _cache_key("news", symbol.upper())


def search_key(query: str) -> str:
    return _cache_key("search", query.lower())
