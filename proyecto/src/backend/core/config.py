from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "AI Portfolio Analyzer"
    debug: bool = False

    database_url: str = "postgresql+asyncpg://localhost:5432/portfolio_analyzer"
    database_url_sync: str = "postgresql://localhost:5432/portfolio_analyzer"

    supabase_url: str = ""
    supabase_key: str = ""
    supabase_jwt_secret: str = ""
    supabase_service_role_key: str = ""

    finnhub_api_key: str = ""
    coingecko_demo_api_key: str = ""
    fred_api_key: str = ""

    anthropic_api_key: str = ""
    anthropic_model: str = "claude-haiku-4-5-20251001"

    cors_origins: list[str] = ["http://localhost:3000"]


@lru_cache
def get_settings() -> Settings:
    return Settings()
