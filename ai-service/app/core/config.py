from pydantic import Field

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "qwen3:1.7b"

    LLM_TEMPERATURE: float = 0.3
    LLM_TIMEOUT: float = 300.0
    LLM_MAX_TOKENS: int = 250

    RAG_TOP_K: int = Field(default=5, ge=1, le=10)
    RAG_MIN_SIMILARITY: float = Field(default=0.875, ge=0, le=1)

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )


settings = Settings()
