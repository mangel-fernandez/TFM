"""Registro de tools del chat agentic (F-014 R-002/R-004).

Todas las tools son de SOLO LECTURA: consultan servicios existentes y nunca
mutan datos. Los argumentos que genera el modelo se validan aquí antes de
tocar ningún servicio. `get_my_portfolio` resuelve la cartera exclusivamente
con el user_id del JWT verificado — nunca con ids provistos por el modelo.
"""
import asyncio
import json
import logging
import re

from sqlalchemy import text

from services.asset_service import (
    search_assets,
    get_asset_detail,
    get_asset_detail_batch,
    _get_quote,
)
from services.news_service import search_news
from services.portfolio_service import analyze_portfolio

logger = logging.getLogger(__name__)

# ETFs proxy de índices (Finnhub free tier no soporta ^GSPC/^IXIC/^DJI)
MARKET_INDICES = ["SPY", "QQQ", "DIA"]
INDEX_LABELS = {"SPY": "S&P 500", "QQQ": "NASDAQ", "DIA": "Dow Jones"}

_TICKER_RE = re.compile(r"^[A-Za-z0-9.\-^]{1,20}$")
MAX_RESULT_CHARS = 4000
MAX_HOLDINGS = 20

_HOLDING_SCHEMA = {
    "type": "object",
    "properties": {
        "ticker": {"type": "string", "description": "Símbolo del activo, ej. AAPL"},
        "weight": {"type": "number", "description": "Peso relativo (ej. 0.5 o 50)"},
    },
    "required": ["ticker", "weight"],
}

_PUBLIC_TOOLS = [
    {
        "type": "function",
        "function": {
            "name": "search_assets",
            "description": "Busca activos (acciones, ETFs, criptos) por nombre o ticker y devuelve coincidencias con precio actual.",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "Nombre o ticker a buscar"},
                },
                "required": ["query"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_asset_detail",
            "description": "Detalle de un activo por ticker: precio, variación, sector, market cap, PER, rango 52 semanas y noticias recientes.",
            "parameters": {
                "type": "object",
                "properties": {
                    "ticker": {"type": "string", "description": "Ticker exacto, ej. AAPL"},
                },
                "required": ["ticker"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "analyze_portfolio",
            "description": "Analiza una cartera (métricas: Sharpe, volatilidad anualizada, max drawdown, retorno, concentración HHI) a partir de posiciones con pesos.",
            "parameters": {
                "type": "object",
                "properties": {
                    "holdings": {
                        "type": "array",
                        "items": _HOLDING_SCHEMA,
                        "description": "Lista de posiciones con ticker y peso",
                    },
                },
                "required": ["holdings"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "search_news",
            "description": "Busca noticias financieras por similitud semántica con la consulta.",
            "parameters": {
                "type": "object",
                "properties": {
                    "query": {"type": "string", "description": "Tema o pregunta sobre el que buscar noticias"},
                },
                "required": ["query"],
            },
        },
    },
    {
        "type": "function",
        "function": {
            "name": "get_market_snapshot",
            "description": "Estado actual del mercado: S&P 500, NASDAQ y Dow Jones (vía ETFs SPY/QQQ/DIA) con precio y variación diaria.",
            "parameters": {"type": "object", "properties": {}},
        },
    },
]

_MY_PORTFOLIO_TOOL = {
    "type": "function",
    "function": {
        "name": "get_my_portfolio",
        "description": "Cartera guardada del usuario autenticado: posiciones, precios actuales y ganancia/pérdida. Solo disponible con sesión iniciada.",
        "parameters": {"type": "object", "properties": {}},
    },
}


def build_tools(user_id: str | None) -> list[dict]:
    tools = list(_PUBLIC_TOOLS)
    if user_id:
        tools.append(_MY_PORTFOLIO_TOOL)
    return tools


def tool_label(name: str, raw_args: str | None = None) -> str:
    """Etiqueta legible para el indicador de actividad del frontend."""
    args = {}
    try:
        args = json.loads(raw_args) if raw_args else {}
    except (ValueError, TypeError):
        pass
    labels = {
        "search_assets": f"Buscando «{args.get('query', 'activos')}»…",
        "get_asset_detail": f"Consultando {str(args.get('ticker', 'el activo')).upper()}…",
        "analyze_portfolio": "Analizando la cartera…",
        "search_news": "Buscando noticias…",
        "get_market_snapshot": "Consultando el mercado…",
        "get_my_portfolio": "Cargando tu cartera…",
    }
    return labels.get(name, f"Ejecutando {name}…")


# ─── Validación de argumentos generados por el modelo ─────────────────────────


def _valid_ticker(value) -> str | None:
    if isinstance(value, str) and _TICKER_RE.match(value.strip()):
        return value.strip().upper()
    return None


def _valid_query(value) -> str | None:
    if isinstance(value, str) and 2 <= len(value.strip()) <= 200:
        return value.strip()
    return None


# ─── Executors (solo lectura) ─────────────────────────────────────────────────


async def _exec_search_assets(args, db, user_id):
    query = _valid_query(args.get("query"))
    if not query:
        return {"error": "query inválida (2-200 caracteres)"}
    results = await search_assets(query)
    return [
        {"ticker": r.ticker, "name": r.name, "price": r.price, "change_pct": r.change_pct}
        for r in results[:8]
    ]


async def _exec_get_asset_detail(args, db, user_id):
    ticker = _valid_ticker(args.get("ticker"))
    if not ticker:
        return {"error": "ticker inválido"}
    detail = await get_asset_detail(ticker)
    if detail is None:
        return {"error": f"Sin datos para {ticker}"}
    data = detail.model_dump()
    if data.get("news"):
        data["news"] = [{"title": n["title"], "publisher": n["publisher"]} for n in data["news"][:3]]
    return data


async def _exec_analyze_portfolio(args, db, user_id):
    raw = args.get("holdings")
    if not isinstance(raw, list) or not 1 <= len(raw) <= MAX_HOLDINGS:
        return {"error": f"holdings debe ser una lista de 1 a {MAX_HOLDINGS} posiciones"}
    holdings = []
    for h in raw:
        ticker = _valid_ticker(h.get("ticker") if isinstance(h, dict) else None)
        weight = h.get("weight") if isinstance(h, dict) else None
        if not ticker or not isinstance(weight, (int, float)) or weight <= 0:
            return {"error": "cada posición requiere ticker válido y weight > 0"}
        holdings.append({"ticker": ticker, "weight": float(weight)})
    try:
        result = await analyze_portfolio(holdings)
    except ValueError as exc:
        return {"error": str(exc)}
    return result.model_dump()


async def _exec_search_news(args, db, user_id):
    query = _valid_query(args.get("query"))
    if not query:
        return {"error": "query inválida (2-200 caracteres)"}
    news = await search_news(query, db, limit=5)
    return [
        {"title": n["title"], "publisher": n["publisher"], "ticker": n["ticker"],
         "published_at": n["published_at"]}
        for n in news
    ]


async def _exec_get_market_snapshot(args, db, user_id):
    details = await get_asset_detail_batch(MARKET_INDICES)
    snapshot = []
    for d in details:
        if d is None:
            continue
        snapshot.append({
            "index": INDEX_LABELS.get(d.ticker, d.ticker),
            "etf_proxy": d.ticker,
            "price": d.price,
            "change_pct": d.change_pct,
        })
    return snapshot or {"error": "Sin datos de mercado en este momento"}


async def _exec_get_my_portfolio(args, db, user_id):
    # Seguridad R-004: el user_id viene SIEMPRE del JWT verificado; cualquier
    # id que el modelo intente pasar en args se ignora.
    if not user_id:
        return {"error": "Solo disponible para usuarios autenticados"}
    if db is None:
        return {"error": "Base de datos no disponible"}

    result = await db.execute(text("""
        SELECT p.id, p.name, p.currency, p.benchmark
        FROM portfolios p
        WHERE p.user_id = :uid AND p.is_default = true
        LIMIT 1
    """), {"uid": user_id})
    portfolio = result.mappings().first()

    if not portfolio:
        result = await db.execute(text("""
            SELECT p.id, p.name, p.currency, p.benchmark
            FROM portfolios p
            WHERE p.user_id = :uid
            ORDER BY p.created_at DESC
            LIMIT 1
        """), {"uid": user_id})
        portfolio = result.mappings().first()

    if not portfolio:
        return {"error": "No tienes carteras guardadas"}

    assets_result = await db.execute(text("""
        SELECT symbol, quantity, avg_buy_price, asset_type, name
        FROM portfolio_assets
        WHERE portfolio_id = :pid
    """), {"pid": str(portfolio["id"])})
    assets = assets_result.mappings().all()

    out = {"portfolio": portfolio["name"], "currency": portfolio["currency"], "positions": []}
    if not assets:
        out["note"] = "Sin activos"
        return out

    quotes = await asyncio.gather(*[_get_quote(a["symbol"]) for a in assets])
    for a, q in zip(assets, quotes):
        price = q.get("c") if q else None
        avg = float(a["avg_buy_price"]) if a["avg_buy_price"] else None
        pos = {
            "symbol": a["symbol"],
            "name": a["name"] or a["symbol"],
            "type": a["asset_type"],
            "quantity": float(a["quantity"]),
            "avg_buy_price": avg,
            "current_price": price,
        }
        if price and avg:
            pos["gain_pct"] = round((price - avg) / avg * 100, 2)
        out["positions"].append(pos)
    return out


_EXECUTORS = {
    "search_assets": _exec_search_assets,
    "get_asset_detail": _exec_get_asset_detail,
    "analyze_portfolio": _exec_analyze_portfolio,
    "search_news": _exec_search_news,
    "get_market_snapshot": _exec_get_market_snapshot,
    "get_my_portfolio": _exec_get_my_portfolio,
}


def _serialize(result) -> str:
    payload = json.dumps(result, ensure_ascii=False, default=str)
    if len(payload) > MAX_RESULT_CHARS:
        payload = payload[:MAX_RESULT_CHARS] + "… (resultado truncado)"
    return payload


async def execute_tool(name: str, args: dict, db, user_id: str | None) -> str:
    handler = _EXECUTORS.get(name)
    if handler is None:
        return _serialize({"error": f"Herramienta desconocida: {name}"})
    result = await handler(args or {}, db, user_id)
    return _serialize(result)
