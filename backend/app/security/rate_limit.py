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


def limitar(request: Request) -> None:
    ip = request.client.host if request.client else "desconhecido"
    agora = time.monotonic()
    fila = _janelas[ip]
    while fila and agora - fila[0] > settings.rate_limit_janela_s:
        fila.popleft()
    if len(fila) >= settings.rate_limit_max:
        raise HTTPException(status_code=429, detail="Muitas requisições. Tente novamente em instantes.")
    fila.append(agora)
