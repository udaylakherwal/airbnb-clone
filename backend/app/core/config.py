import os
from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
IS_VERCEL = bool(os.environ.get("VERCEL") or os.environ.get("VERCEL_ENV"))
DEFAULT_DB_PATH = (
    Path("/tmp/airbnb.db") if IS_VERCEL else (BACKEND_DIR / "data" / "airbnb.db")
)
DEFAULT_UPLOAD_DIR = (
    Path("/tmp/uploads") if IS_VERCEL else (BACKEND_DIR / "uploads")
)


class Settings(BaseSettings):
    APP_NAME: str = "Airbnb Clone API"
    ENV: str = "development"
    SECRET_KEY: str = "dev-airbnb-clone-secret-key-change-in-production-2026"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    DATABASE_URL: str = f"sqlite:///{DEFAULT_DB_PATH}"
    CORS_ORIGINS: str = "http://localhost:3000,http://127.0.0.1:3000"
    COOKIE_NAME: str = "airbnb_session"
    COOKIE_SECURE: bool = IS_VERCEL
    COOKIE_SAMESITE: str = "lax"
    UPLOAD_DIR: str = str(DEFAULT_UPLOAD_DIR)
    MAX_UPLOAD_SIZE_MB: int = 5
    RATE_LIMIT_ENABLED: bool = True
    RATE_LIMIT_PER_MINUTE: int = 30

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origins_list(self) -> List[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @property
    def resolved_upload_dir(self) -> Path:
        path = Path(self.UPLOAD_DIR)
        if not path.is_absolute():
            path = BACKEND_DIR / path
        return path

    @property
    def resolved_database_url(self) -> str:
        if self.DATABASE_URL.startswith("sqlite:///./"):
            rel = self.DATABASE_URL.replace("sqlite:///./", "", 1)
            return f"sqlite:///{BACKEND_DIR / rel}"
        return self.DATABASE_URL


settings = Settings()
