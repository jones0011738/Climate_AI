from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "ClimateRisk AI"
    environment: str = "development"
    database_url: str = Field(
        default="postgresql+asyncpg://climaterisk:climaterisk@postgres:5432/climaterisk"
    )
    cors_origins: list[str] = ["http://localhost:3000"]

    weatherai_base_url: str = "https://api.weather-ai.co"
    weatherai_api_key: str | None = None
    weather_cache_ttl_seconds: int = 900
    weather_timeout_seconds: int = 20

    nvidia_api_key: str | None = None
    nvidia_base_url: str = "https://integrate.api.nvidia.com/v1"
    model: str = "meta/llama-3.3-70b-instruct"

    model_path: str = "models/risk_model.pkl"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()
