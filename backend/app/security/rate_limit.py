"""Limite simples de requisições por IP (janela deslizante, em memória).

Limitações conhecidas: o contador vive na memória de UMA instância e, atrás de um
proxy/balanceador, `request.client.host` pode ser o IP do proxy. Em produção, use
um limitador compartilhado (ex.: Redis) ou o do próprio provedor, além do App Check.
"""
import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request

from app.config import settings

_janelas: dict[str, deque[float]] = defaultdict(deque)


def _checar(chave: str, maximo: int) -> None:
    agora = time.monotonic()
    fila = _janelas[chave]
    while fila and agora - fila[0] > settings.rate_limit_janela_s:
        fila.popleft()
    if len(fila) >= maximo:
        raise HTTPException(status_code=429, detail="Muitas requisições. Tente novamente em instantes.")
    fila.append(agora)


def _ip(request: Request) -> str:
    return request.client.host if request.client else "desconhecido"


def limitar(request: Request) -> None:
    _checar(f"geral:{_ip(request)}", settings.rate_limit_max)


def limitar_agente(request: Request) -> None:
    _checar(f"agente:{_ip(request)}", settings.agente_rate_max)
