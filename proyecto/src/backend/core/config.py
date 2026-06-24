from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "AI Portfolio Analyzer"
    debug: bool = True

    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/portfolio_analyzer"
    database_url_sync: str = "postgresql://postgres:postgres@localhost:5432/portfolio_analyzer"

    supabase_url: str = ""
    supabase_key: str = ""

    anthropic_api_key: str = ""
    anthropic_model: str = "claude-3-haiku-20240307"

    cors_origins: list[str] = ["http://localhost:3000"]


@lru_cache
def get_settings() -> Settings:
    return Settings()
