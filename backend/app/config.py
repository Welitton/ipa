"""Configuração lida de variáveis de ambiente (prefixo IPA_) ou do arquivo .env."""
from pydantic import SecretStr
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

    # --- agente de IA (desligado por padrão) ---
    agente_ativo: bool = False                 # interruptor geral
    llm_api_key: SecretStr | None = None       # NUNCA no frontend nem no Git
    llm_modelo: str = "claude-haiku-5-5"       # confirme o nome no painel/documentação da API
    agente_max_tokens: int = 600               # tamanho máximo da resposta
    agente_rate_max: int = 10                  # perguntas por janela, por IP
    agente_limite_diario: int = 200            # teto global de chamadas por dia (por instância)
    catalogo_path: str | None = None           # caminho do solucoes.json (padrão: frontend/public/data)


settings = Settings()
