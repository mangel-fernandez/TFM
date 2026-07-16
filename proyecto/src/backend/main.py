import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from sqlalchemy import text

from core.config import get_settings
from core.net import client_ip
from db.session import engine, Base
from models.news import NewsArticle  # noqa: F401 — import con efecto lateral: registra el modelo en Base.metadata para create_all
from api.routes import router as health_router
from api.assets import router as assets_router
from api.portfolio import router as portfolio_router
from api.news import router as news_router
from api.chat import router as chat_router
from api.reports import router as reports_router
from api.compare import router as compare_router
from api.risk import router as risk_router
from api.portfolios import router as portfolios_router
from api.alerts import router as alerts_router
from api.quant import router as quant_router
from api.user import router as user_router
from api.market import router as market_router
from api.watchlist import router as watchlist_router

settings = get_settings()
logger = logging.getLogger("main")

limiter = Limiter(key_func=client_ip)


@asynccontextmanager
async def lifespan(app: FastAPI):
    if not settings.supabase_jwt_secret:
        logger.warning("[lifespan] SUPABASE_JWT_SECRET not configured — auth endpoints will fail")
    if settings.db_auto_create:
        try:
            async with engine.begin() as conn:
                await conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
            async with engine.begin() as conn:
                await conn.run_sync(Base.metadata.create_all)
            try:
                async with engine.begin() as conn:
                    await conn.execute(text("""
                        DO $$ BEGIN
                            ALTER TABLE chat_history ADD CONSTRAINT chat_history_user_id_fk
                            FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
                        EXCEPTION
                            WHEN duplicate_object THEN NULL;
                            WHEN undefined_table THEN NULL;
                        END $$;
                    """))
            except Exception as e:
                logger.warning("[lifespan] chat_history CASCADE constraint check: %s", e)
        except Exception as e:
            logger.warning("[lifespan] DB not available: %s", e)
    yield
    try:
        from services.finnhub_client import close as fh_close
        await fh_close()
    except Exception:
        pass
    try:
        await engine.dispose()
    except Exception:
        pass


app = FastAPI(title=settings.app_name, version="0.2.0", lifespan=lifespan)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    # Solo lo que el frontend usa de verdad (lib/api.ts): JSON + Bearer.
    # Con allow_credentials=True, los wildcards son superficie gratuita.
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response: Response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    # Los navegadores ignoran HSTS sobre http plano, así que es inocua en local.
    response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    return response


app.include_router(health_router, prefix="/api/v1")
app.include_router(assets_router, prefix="/api/v1")
app.include_router(portfolio_router, prefix="/api/v1")
app.include_router(news_router, prefix="/api/v1")
app.include_router(chat_router, prefix="/api/v1")
app.include_router(reports_router, prefix="/api/v1")
app.include_router(compare_router, prefix="/api/v1")
app.include_router(risk_router, prefix="/api/v1")
app.include_router(portfolios_router, prefix="/api/v1")
app.include_router(alerts_router, prefix="/api/v1")
app.include_router(quant_router, prefix="/api/v1")
app.include_router(user_router, prefix="/api/v1")
app.include_router(market_router, prefix="/api/v1")
app.include_router(watchlist_router, prefix="/api/v1")
