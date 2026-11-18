"""Cliente do provedor de IA. Isolado atrás de um Protocol para ser trocado nos testes."""
from typing import Protocol

import anthropic
from fastapi import HTTPException

from app.config import settings


class ClienteLLM(Protocol):
    def responder(self, system: str, mensagens: list[dict], max_tokens: int) -> str: ...


class ClienteAnthropic:
    def __init__(self, api_key: str, modelo: str) -> None:
        self._client = anthropic.Anthropic(api_key=api_key, timeout=20.0, max_retries=1)
        self._modelo = modelo

    def responder(self, system: str, mensagens: list[dict], max_tokens: int) -> str:
        resposta = self._client.messages.create(
            model=self._modelo, max_tokens=max_tokens, system=system, messages=mensagens
        )
        return "".join(bloco.text for bloco in resposta.content if bloco.type == "text")


_cliente: ClienteLLM | None = None


def agente_disponivel() -> bool:
    chave = settings.llm_api_key.get_secret_value() if settings.llm_api_key else ""
    return bool(settings.agente_ativo and chave)


def obter_cliente() -> ClienteLLM:
    """Dependência do FastAPI: falha com 503 se o agente estiver desligado ou sem chave."""
    global _cliente
    if not agente_disponivel():
        raise HTTPException(status_code=503, detail="O agente não está disponível no momento.")
    if _cliente is None:
        _cliente = ClienteAnthropic(settings.llm_api_key.get_secret_value(), settings.llm_modelo)
    return _cliente
