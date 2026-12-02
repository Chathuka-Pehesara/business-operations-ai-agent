from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Business Operations AI Agent"
    app_env: str = "development"
    debug: bool = False
    database_url: str = "postgresql+psycopg://operations_user:local_dev_password_change_me@localhost:5432/operations_agent"
    openai_api_key: str | None = None
    llm_model: str = "gpt-4o-mini"
    embedding_model: str = "text-embedding-3-small"
    agent_max_steps: int = 8
    agent_timeout_seconds: int = 90
    agent_max_retries: int = 2
    max_upload_bytes: int = 10 * 1024 * 1024
    upload_dir: str = "./uploads"
    cors_origins: list[str] = ["http://localhost:3000"]
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

@lru_cache
def get_settings() -> Settings:
    return Settings()

settings = get_settings()
