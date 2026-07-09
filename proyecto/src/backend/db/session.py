from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase

from core.config import get_settings

settings = get_settings()

# pool_pre_ping: Render free duerme el servicio tras 15 min; al despertar, las
# conexiones del pool contra el Session Pooler de Supabase pueden estar muertas
# y el primer request fallaría antes del retry del frontend. pool_recycle
# renueva conexiones antes de que el pooler las cierre por inactividad.
engine = create_async_engine(
    settings.database_url,
    echo=settings.debug,
    pool_pre_ping=True,
    pool_recycle=300,
)
async_session_factory = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


async def get_session() -> AsyncSession:
    async with async_session_factory() as session:
        try:
            yield session
        finally:
            await session.close()


async def get_session_fallback():
    try:
        async with async_session_factory() as session:
            try:
                yield session
            finally:
                await session.close()
    except Exception:
        yield None
