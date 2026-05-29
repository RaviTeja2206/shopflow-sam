from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    service_name: str = "order-service"
    environment: str = "development"
    log_level: str = "INFO"
    debug: bool = False

    database_url: str = "postgresql+asyncpg://shopflow:shopflow_secret@localhost:5432/shopflow"

    # Inter-service URLs — overridden by SAM template in production
    product_service_url: str = "http://localhost:8002"
    user_service_url: str = "http://localhost:8001"

    secret_key: str = "change-this-in-production"
    cors_origins: list[str] = ["http://localhost:5173", "http://localhost:3000"]
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30

    # AWS
    aws_region: str = "ap-south-1"
    sqs_order_events_url: str = ""  # injected by SAM template


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
