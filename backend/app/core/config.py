"""Environment-based configuration for the Margaret AI backend."""

from functools import lru_cache
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    app_name: str = "Margaret AI API"
    app_version: str = "1.0.0"
    app_env: str = Field(default="development")

    # LLM Provider: 'fallback' requires no API keys or billing.
    llm_provider: Literal["fallback", "gemini", "openai"] = "fallback"

    # Optional Gemini configuration (never exposed to frontend).
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.0-flash"

    # Optional OpenAI-compatible configuration (never exposed to frontend).
    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"
    openai_base_url: str = "https://api.openai.com/v1"

    # Comma-separated CORS origins.
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Session and safety limits.
    session_ttl_minutes: int = Field(default=120, ge=5, le=1440)
    max_message_length: int = Field(default=1200, ge=100, le=5000)
    llm_timeout_seconds: int = Field(default=20, ge=5, le=60)

    @property
    def cors_origin_list(self) -> list[str]:
        return [
            origin.strip()
            for origin in self.cors_origins.split(",")
            if origin.strip()
        ]

    @property
    def active_provider(self) -> str:
        """Report honestly which provider can actually run right now."""
        if self.llm_provider == "gemini" and self.gemini_api_key.strip():
            return "gemini"
        if self.llm_provider == "openai" and self.openai_api_key.strip():
            return "openai"
        return "fallback"


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
