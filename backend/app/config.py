"""Configuração lida de variáveis de ambiente (prefixo IPA_) ou do arquivo .env."""
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_prefix="IPA_", env_file=(".env", "../.env"), extra="ignore"
    )

    ambiente: str = "desenvolvimento"          # "producao" desliga /docs e /openapi.json
    cors_origens: list[str] = []               # vazio = sem CORS (mesma origem)
    frontend_dir: str | None = None            # só para desenvolvimento
    rate_limit_max: int = 30                   # requisições por janela, por IP
    rate_limit_janela_s: int = 60


settings = Settings()
