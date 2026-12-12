from functools import lru_cache
from typing import List
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application configuration loaded from environment variables."""

    APP_NAME: str = "DreamSpace API"
    APP_ENV: str = "development"
    DEBUG: bool = False

    DATABASE_URL: str = (
        "postgresql+psycopg://postgres:postgres@127.0.0.1:5432/dreamspace"
    )

    JWT_SECRET_KEY: str = "dev-only-insecure-secret-change-in-production-32chars"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Phase 3: Image upload & Cloudinary storage
    CLOUDINARY_CLOUD_NAME: str = ""
    CLOUDINARY_API_KEY: str = ""
    CLOUDINARY_API_SECRET: str = ""
    ALLOW_LOCAL_UPLOAD_FALLBACK: bool = True
    LOCAL_UPLOAD_DIR: str = "uploads"
    MAX_IMAGE_UPLOAD_MB: int = 10
    MAX_IMAGE_DIMENSION: int = 1920

    # Phase 4: AI generation & vision prompt enhancement
    AI_PROVIDER: str = ""
    AI_API_KEY: str = ""
    POLLINATIONS_API_KEY: str = ""
    POLLINATIONS_BASE_URL: str = "https://gen.pollinations.ai"
    POLLINATIONS_MODEL: str = "kontext"
    GEMINI_API_KEY: str = ""
    GEMINI_TEXT_MODEL: str = "gemini-4-hydrogen"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def normalize_database_url(cls, value: str) -> str:
        url = str(value).strip()
        if url.startswith("postgres://"):
            url = "postgresql+psycopg://" + url[len("postgres://") :]
        elif url.startswith("postgresql://"):
            url = "postgresql+psycopg://" + url[len("postgresql://") :]
        if "supabase.com" in url and "sslmode=" not in url:
            sep = "&" if "?" in url else "?"
            url = f"{url}{sep}sslmode=require"
        return url

    @property
    def cors_origin_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @property
    def active_ai_api_key(self) -> str:
        return (self.AI_API_KEY or self.POLLINATIONS_API_KEY or "").strip()

    @property
    def ai_provider_connected(self) -> bool:
        provider = self.AI_PROVIDER.strip().lower()
        if not provider:
            return False
        if provider == "pollinations":
            return bool(self.active_ai_api_key)
        if provider == "gemini":
            return bool(self.GEMINI_API_KEY.strip() or self.AI_API_KEY.strip())
        return bool(self.active_ai_api_key)

    @property
    def gemini_enhancer_connected(self) -> bool:
        return bool(self.GEMINI_API_KEY.strip())

    @property
    def cloudinary_connected(self) -> bool:
        return bool(
            self.CLOUDINARY_CLOUD_NAME.strip()
            and self.CLOUDINARY_API_KEY.strip()
            and self.CLOUDINARY_API_SECRET.strip()
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()
