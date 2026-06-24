import re
from anthropic import AsyncAnthropic
from sqlalchemy.ext.asyncio import AsyncSession

from core.config import get_settings
from schemas.chat import ChatMessage
from services.asset_service import search_assets, get_asset_detail, get_asset_detail_batch
from services.news_service import search_news, recent_news
from services.portfolio_service import analyze_portfolio

MARKET_INDICES = ["^GSPC", "^IXIC", "^DJI"]

settings = get_settings()
client = AsyncAnthropic(api_key=settings.anthropic_api_key) if settings.anthropic_api_key else None

SYSTEM_PROMPT = """Eres un asistente financiero experto. Responde preguntas sobre:
- Precios y detalles de activos (acciones, ETFs, criptos, índices)
- Búsqueda de activos por nombre o ticker
- Análisis de cartera (Sharpe, volatilidad, drawdown, concentración)
- Noticias financieras

Reglas:
- Usa los datos proporcionados en el contexto; si no hay datos suficientes, dilo claramente.
- No des consejos de inversión, recomendaciones de compra/venta ni predicciones de mercado.
- Mantén las respuestas concisas y basadas en datos.
- Usa el historial de la conversación para mantener contexto.
- Cuando muestres precios, incluye siempre la moneda y variación porcentual."""


def _find_ticker(text: str) -> str | None:
    match = re.search(r'\b([A-Z]{1,5})\b', text.upper())
    return match.group(1) if match else None


def _find_numbers(text: str) -> list[float]:
    return [float(v) for v in re.findall(r'(\d+(?:\.\d+)?)\s*%', text)]


def _has_keywords(text: str, *words: str) -> bool:
    lower = text.lower()
    return any(w in lower for w in words)


async def handle_chat(message: str, history: list[ChatMessage], db: AsyncSession) -> str:
    context_parts = []
    lower = message.lower()

    if _has_keywords(lower, "mercado", "índice", "indice", "market", "sp500", "nasdaq", "dow jones"):
        try:
            indices = await get_asset_detail_batch(MARKET_INDICES)
            valid = [i for i in indices if i is not None]
            if valid:
                lines = [f"- {i.ticker} ({i.name}): ${i.price:.2f} ({i.change_pct:+.2%})" for i in valid if i.price is not None]
                context_parts.append("Índices de mercado:\n" + "\n".join(lines))
        except Exception:
            pass

    ticker = _find_ticker(message)
    if ticker and _has_keywords(lower, "precio", "price", "detalle", "detail", "cómo", "cual", "cotiza"):
        try:
            detail = await get_asset_detail(ticker)
            if detail:
                ctx = f"Activo: {detail.ticker} ({detail.name})\n"
                ctx += f"Tipo: {detail.type}\n"
                ctx += f"Sector: {detail.sector or 'N/A'}\n"
                if detail.price is not None:
                    ctx += f"Precio: ${detail.price:.2f}\n"
                if detail.change_pct is not None:
                    ctx += f"Variación: {detail.change_pct:+.2%}\n"
                if detail.currency:
                    ctx += f"Moneda: {detail.currency}\n"
                if detail.market_cap is not None:
                    ctx += f"Market Cap: ${detail.market_cap:,.0f}\n"
                if detail.pe_ratio is not None:
                    ctx += f"P/E Ratio: {detail.pe_ratio:.2f}\n"
                context_parts.append(ctx)
        except Exception:
            pass

    if _has_keywords(lower, "buscar", "search", "encuentra", "dame", "lista"):
        search_terms = message
        for prefix in ["buscar ", "search ", "encuentra ", "dame ", "lista "]:
            search_terms = search_terms.replace(prefix, "").replace(prefix.upper(), "")
        search_terms = search_terms.strip().strip(":;.,")
        if len(search_terms) >= 2:
            try:
                results = await search_assets(search_terms)
                if results:
                    lines = []
                    for r in results[:8]:
                        price = f"${r.price:.2f}" if r.price is not None else "N/A"
                        change = f" ({r.change_pct:+.2%})" if r.change_pct is not None else ""
                        lines.append(f"- {r.ticker} ({r.name}): {price}{change}")
                    context_parts.append("Resultados de búsqueda:\n" + "\n".join(lines))
            except Exception:
                pass

    if _has_keywords(lower, "noticia", "news", "última", "ultima"):
        if _has_keywords(lower, "reciente", "recent", "última", "ultima"):
            try:
                news = await recent_news(db, limit=5)
                if news:
                    lines = [f"- {n['title']} ({n['publisher']}) [{n['ticker']}]" for n in news]
                    context_parts.append("Noticias recientes:\n" + "\n".join(lines))
            except Exception:
                pass
        else:
            query = message
            for prefix in ["noticias sobre ", "noticias de ", "news about ", "news on "]:
                query = query.replace(prefix, "").replace(prefix.upper(), "")
            query = query.strip().strip(":;.,?!")
            if len(query) >= 2:
                try:
                    news = await search_news(query, db, limit=5)
                    if news:
                        lines = [f"- {n['title']} ({n['publisher']}) [score: {n['score']:.2f}]" for n in news]
                        context_parts.append("Noticias relacionadas:\n" + "\n".join(lines))
                except Exception:
                    pass

    if _has_keywords(lower, "cartera", "portfolio", "holdings"):
        pcts = _find_numbers(message)
        tickers_in_msg = re.findall(r'\b([A-Z]{1,5})\b', message.upper())
        if pcts and tickers_in_msg:
            total = sum(pcts)
            holdings_data = [
                {"ticker": t, "weight": p / total}
                for t, p in zip(tickers_in_msg, pcts)
            ]
            try:
                result = await analyze_portfolio(holdings_data)
                ctx = "Análisis de cartera:\n"
                ctx += f"- Sharpe Ratio: {result.sharpe_ratio:.2f}\n" if result.sharpe_ratio else ""
                ctx += f"- Volatilidad anual: {result.annualized_volatility:.2%}\n" if result.annualized_volatility else ""
                ctx += f"- Máx. Drawdown: {result.max_drawdown:.2%}\n" if result.max_drawdown else ""
                ctx += f"- Retorno total: {result.total_return:.2%}\n" if result.total_return else ""
                ctx += f"- HHI: {result.hhi:.2f}\n" if result.hhi else ""
                ctx += "\nHoldings:\n"
                for h in result.holdings:
                    ctx += f"- {h.ticker} ({h.name}): {h.weight:.1%}"
                    if h.contribution_risk:
                        ctx += f", riesgo: {h.contribution_risk:.2%}"
                    if h.contribution_return:
                        ctx += f", retorno: {h.contribution_return:.2%}"
                    ctx += "\n"
                context_parts.append(ctx)
            except Exception:
                pass

    context = "\n\n".join(context_parts) if context_parts else ""

    messages = [ChatMessage(role=m.role, content=m.content) for m in history[-10:]]
    messages.append(ChatMessage(role="user", content=message))

    if not client:
        if context:
            return f"**Datos consultados:**\n\n{context}\n\n*(Claude no está configurado — añade ANTHROPIC_API_KEY al .env)*"
        return "Claude no está configurado. Añade ANTHROPIC_API_KEY al .env para habilitar respuestas con IA."

    formatted = []
    if context:
        formatted.append({"role": "user", "content": f"Contexto:\n{context}\n\nPregunta: {message}"})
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
    except Exception as e:
        reply = f"Error al generar respuesta: {str(e)}"

    return reply
