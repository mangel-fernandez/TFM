from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from core.config import get_settings
from db.session import engine, Base
from models.news import NewsArticle
from api.routes import router as health_router
from api.assets import router as assets_router
from api.portfolio import router as portfolio_router
from api.news import router as news_router
from api.chat import router as chat_router
from api.reports import router as reports_router
from api.compare import router as compare_router
from api.risk import router as risk_router

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        async with engine.begin() as conn:
            await conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
    except Exception as e:
        print(f"[lifespan] DB not available: {e}")
    yield
    try:
        await engine.dispose()
    except Exception:
        pass


app = FastAPI(title=settings.app_name, version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router, prefix="/api/v1")
app.include_router(assets_router, prefix="/api/v1")
app.include_router(portfolio_router, prefix="/api/v1")
app.include_router(news_router, prefix="/api/v1")
app.include_router(chat_router, prefix="/api/v1")
app.include_router(reports_router, prefix="/api/v1")
app.include_router(compare_router, prefix="/api/v1")
app.include_router(risk_router, prefix="/api/v1")
