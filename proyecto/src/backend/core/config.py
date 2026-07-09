from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "AI Portfolio Analyzer"
    debug: bool = False

    database_url: str = "postgresql+asyncpg://localhost:5432/portfolio_analyzer"
    database_url_sync: str = "postgresql://localhost:5432/portfolio_analyzer"
    # create_all + DDL ad-hoc en el lifespan (útil en local/primer arranque).
    # En producción el esquema se gestiona vía migraciones (infra/migrations/ +
    # MCP de Supabase); poner DB_AUTO_CREATE=false en Render para que el
    # arranque no intente DDL contra la BD real.
    db_auto_create: bool = True

    supabase_url: str = ""
    supabase_key: str = ""
    supabase_jwt_secret: str = ""
    supabase_service_role_key: str = ""

    finnhub_api_key: str = ""
    coingecko_demo_api_key: str = ""
    fred_api_key: str = ""
    huggingface_api_key: str = ""

    # Proveedor LLM agnóstico (F-014): cualquier endpoint compatible OpenAI.
    # Defaults: NVIDIA NIM free tier. Anthropic enchufable vía su endpoint
    # de compatibilidad cambiando solo estas variables.
    llm_api_key: str = ""
    llm_base_url: str = "https://integrate.api.nvidia.com/v1"
    llm_model: str = "openai/gpt-oss-120b"
    # Whitelist de modelos seleccionables por usuarios registrados (F-019).
    # CSV; vacío = catálogo curado completo (services/model_catalog.py).
    llm_allowed_models: str = ""

    cors_origins: list[str] = ["http://localhost:3000"]


@lru_cache
def get_settings() -> Settings:
    return Settings()
