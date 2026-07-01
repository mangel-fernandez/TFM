import json
import logging
import re

from anthropic import AsyncAnthropic
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from core.config import get_settings
from schemas.chat import ChatMessage
from services.asset_service import search_assets, get_asset_detail, get_asset_detail_batch, _get_quote
from services.news_service import search_news, recent_news
from services.portfolio_service import analyze_portfolio

logger = logging.getLogger(__name__)

# ETFs que replican los índices (Finnhub free tier no soporta ^GSPC/^IXIC/^DJI nativos)
MARKET_INDICES = ["SPY", "QQQ", "DIA"]

settings = get_settings()
client = AsyncAnthropic(api_key=settings.anthropic_api_key) if settings.anthropic_api_key else None

SYSTEM_PROMPT = """Eres un asistente financiero experto de AI Portfolio Analyzer. Responde preguntas sobre:
- Precios y detalles de activos (acciones, ETFs, criptos, índices)
- Búsqueda de activos por nombre o ticker
- Análisis de cartera (Sharpe, volatilidad, drawdown, concentración)
- Noticias financieras

Reglas:
- Usa los datos proporcionados en el contexto; si no hay datos suficientes, dilo claramente.
- No des consejos de inversión, recomendaciones de compra/venta ni predicciones de mercado.
- Mantén las respuestas concisas y basadas en datos.
- Usa el historial de la conversación para mantener contexto.
- Cuando muestres precios, incluye siempre la moneda y variación porcentual.
- Disclaimer: La información proporcionada tiene carácter exclusivamente informativo y educativo."""


def _find_ticker(text_: str) -> str | None:
    match = re.search(r'\b([A-Z]{1,5})\b', text_.upper())
    return match.group(1) if match else None


def _find_numbers(text_: str) -> list[float]:
    return [float(v) for v in re.findall(r'(\d+(?:\.\d+)?)\s*%', text_)]


def _has_keywords(text_: str, *words: str) -> bool:
    lower = text_.lower()
    return any(w in lower for w in words)


async def _build_portfolio_context(user_id: str, db: AsyncSession) -> str:
    """Build portfolio context block for auth'd users (§6.3)."""
    try:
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
            return ""

        assets_result = await db.execute(text("""
            SELECT symbol, quantity, avg_buy_price, asset_type, name
            FROM portfolio_assets
            WHERE portfolio_id = :pid
        """), {"pid": str(portfolio["id"])})
        assets = assets_result.mappings().all()

        if not assets:
            return f"### Cartera activa: {portfolio['name']} ({portfolio['currency']})\nSin activos."

        holdings = []
        for a in assets:
            quote = await _get_quote(a["symbol"])
            price = quote.get("c") if quote else None
            h = {
                "symbol": a["symbol"],
                "name": a["name"] or a["symbol"],
                "type": a["asset_type"],
                "quantity": float(a["quantity"]),
                "avg_buy_price": float(a["avg_buy_price"]) if a["avg_buy_price"] else None,
                "current_price": price,
            }
            if price and h["avg_buy_price"]:
                h["gain_pct"] = round((price - h["avg_buy_price"]) / h["avg_buy_price"] * 100, 2)
            holdings.append(h)

        ctx = f"### Cartera activa: {portfolio['name']} ({portfolio['currency']})\n"
        ctx += json.dumps(holdings, indent=2, ensure_ascii=False)
        return ctx
    except Exception:
        return ""


async def _build_news_context(message: str, db: AsyncSession) -> str:
    """Top 5 news by semantic similarity (§6.3)."""
    try:
        news = await search_news(message, db, limit=5)
        if not news:
            news = await recent_news(db, limit=5)
        if not news:
            return ""

        lines = []
        for n in news[:5]:
            source = n.get("publisher", "Unknown")
            title = n.get("title", "")
            lines.append(f"- {source} | {title}")
        return "### Noticias relevantes:\n" + "\n".join(lines)
    except Exception:
        return ""


async def _build_market_context(message: str) -> str:
    """Market snapshot context (§6.3)."""
    context_parts = []

    if _has_keywords(message.lower(), "mercado", "índice", "indice", "market", "sp500", "nasdaq", "dow"):
        try:
            indices = await get_asset_detail_batch(MARKET_INDICES)
            valid = [i for i in indices if i is not None]
            if valid:
                lines = [f"- {i.ticker} ({i.name}): ${i.price:.2f} ({i.change_pct:+.2%})" for i in valid if i.price]
                context_parts.append("Índices:\n" + "\n".join(lines))
        except Exception:
            pass

    ticker = _find_ticker(message)
    if ticker and _has_keywords(message.lower(), "precio", "price", "detalle", "detail", "cómo", "cual", "cotiza"):
        try:
            detail = await get_asset_detail(ticker)
            if detail:
                ctx = f"Activo: {detail.ticker} ({detail.name}), "
                if detail.price is not None:
                    ctx += f"Precio: ${detail.price:.2f}, "
                if detail.change_pct is not None:
                    ctx += f"Var: {detail.change_pct:+.2%}, "
                ctx += f"Sector: {detail.sector or 'N/A'}"
                context_parts.append(ctx)
        except Exception:
            pass

    if _has_keywords(message.lower(), "buscar", "search", "encuentra"):
        search_terms = message
        for prefix in ["buscar ", "search ", "encuentra "]:
            search_terms = search_terms.replace(prefix, "").replace(prefix.upper(), "")
        search_terms = search_terms.strip().strip(":;.,")
        if len(search_terms) >= 2:
            try:
                results = await search_assets(search_terms)
                if results:
                    lines = [f"- {r.ticker} ({r.name}): ${r.price:.2f}" for r in results[:8] if r.price]
                    context_parts.append("Resultados:\n" + "\n".join(lines))
            except Exception:
                pass

    if _has_keywords(message.lower(), "cartera", "portfolio", "holdings"):
        pcts = _find_numbers(message)
        tickers_in_msg = re.findall(r'\b([A-Z]{1,5})\b', message.upper())
        if pcts and tickers_in_msg:
            total = sum(pcts)
            holdings_data = [{"ticker": t, "weight": p / total} for t, p in zip(tickers_in_msg, pcts)]
            try:
                result = await analyze_portfolio(holdings_data)
                ctx = f"Análisis: Sharpe={result.sharpe_ratio:.2f}, "
                ctx += f"Vol={result.annualized_volatility:.2%}, "
                ctx += f"Drawdown={result.max_drawdown:.2%}"
                context_parts.append(ctx)
            except Exception:
                pass

    return "\n".join(context_parts) if context_parts else ""


async def _save_chat(user_id: str, role: str, content: str, db: AsyncSession):
    try:
        await db.execute(text("""
            INSERT INTO chat_history (user_id, role, content)
            VALUES (:uid, :role, :content)
        """), {"uid": user_id, "role": role, "content": content})
        await db.commit()
    except Exception:
        pass


async def _load_chat_history(user_id: str, db: AsyncSession, limit: int = 10) -> list[ChatMessage]:
    try:
        result = await db.execute(text("""
            SELECT role, content FROM chat_history
            WHERE user_id = :uid
            ORDER BY created_at DESC
            LIMIT :lim
        """), {"uid": user_id, "lim": limit})
        rows = result.mappings().all()
        return [ChatMessage(role=r["role"], content=r["content"]) for r in reversed(rows)]
    except Exception:
        return []


async def handle_chat(
    message: str,
    history: list[ChatMessage],
    db: AsyncSession,
    user_id: str | None = None,
) -> str:
    context_blocks = []

    if user_id and db:
        portfolio_ctx = await _build_portfolio_context(user_id, db)
        if portfolio_ctx:
            context_blocks.append(portfolio_ctx)

    news_ctx = await _build_news_context(message, db) if db else ""
    if news_ctx:
        context_blocks.append(news_ctx)

    market_ctx = await _build_market_context(message)
    if market_ctx:
        context_blocks.append("### Datos de mercado actuales:\n" + market_ctx)

    context = ""
    if context_blocks:
        context = "## Contexto disponible\n\n" + "\n\n".join(context_blocks)

    if user_id and db:
        db_history = await _load_chat_history(user_id, db)
        if db_history:
            history = db_history

    messages = [ChatMessage(role=m.role, content=m.content) for m in history[-10:]]
    messages.append(ChatMessage(role="user", content=message))

    if not client:
        if context:
            return f"**Datos consultados:**\n\n{context}\n\n*(Claude no está configurado — añade ANTHROPIC_API_KEY al .env)*"
        return "Claude no está configurado. Añade ANTHROPIC_API_KEY al .env para habilitar respuestas con IA."

    formatted = []
    if context:
        for m in messages[:-1]:
            formatted.append({"role": m.role, "content": m.content})
        formatted.append({"role": "user", "content": f"{context}\n\nPregunta: {message}"})
    else:
        for m in messages:
            formatted.append({"role": m.role, "content": m.content})

    try:
        response = await client.messages.create(
            model=settings.anthropic_model,
            max_tokens=1024,
            system=SYSTEM_PROMPT,
            messages=formatted,
        )
        reply = response.content[0].text
    except Exception:
        logger.exception("Error generating chat response")
        reply = "Error al procesar tu mensaje. Inténtalo de nuevo."

    if user_id and db:
        await _save_chat(user_id, "user", message, db)
        await _save_chat(user_id, "assistant", reply, db)

    return reply
