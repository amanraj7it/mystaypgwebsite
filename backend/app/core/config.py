from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    app_name: str = "StayEase API"
    environment: str = "development"
    mongodb_uri: str = "mongodb://localhost:27017"
    mongodb_db_name: str = "stayease_db"

    jwt_secret_key: str = "dev-insecure-change-me-32-chars-minimum"
    jwt_refresh_secret_key: str = "dev-insecure-refresh-change-me-32-chars"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 7

    owner_name: str = "StayEase Owner"
    owner_email: str = "owner@stayease.com"
    owner_phone: str = "+919876543210"
    owner_password: str = "ChangeMe@123"

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    payment_gateway_mode: str = "test"
    razorpay_key_id: str = "rzp_test_placeholder"
    razorpay_key_secret: str = "rzp_test_secret_placeholder"
    razorpay_webhook_secret: str = "rzp_webhook_secret_placeholder"

    upload_dir: str = "uploads"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> List[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
