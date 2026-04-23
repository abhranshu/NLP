from pydantic_settings import BaseSettings
from typing import List
import json


class Settings(BaseSettings):
    # Supabase / PostgreSQL
    DATABASE_URL: str = "postgresql://postgres:password@localhost:5432/postgres"
    SUPABASE_URL: str = ""
    SUPABASE_ANON_KEY: str = ""

    # JWT
    SECRET_KEY: str = "change-me-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    # CORS — localhost and 127.0.0.1 are different browser origins; list both.
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:5500",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5500",
    ]

    # NLP
    USE_BERT: bool = False
    BERT_MODEL_DIR: str = "models/intent_classifier"

    model_config = {
        "env_file": ".env",
        "env_file_encoding": "utf-8",
        # Let pydantic-settings parse JSON arrays from .env
        "env_parse_none_str": "null",
        "extra": "ignore",
    }


settings = Settings()
