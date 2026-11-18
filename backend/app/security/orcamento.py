"""Teto diário de chamadas ao provedor de IA (protege contra gasto inesperado).

É por instância e fica na memória: reiniciar o servidor zera o contador. Em produção,
combine com o limite de gasto mensal do painel da API e com alertas de orçamento.
"""
import datetime
import threading

from fastapi import HTTPException

from app.config import settings

_trava = threading.Lock()
_estado: dict = {"dia": None, "usado": 0}


def reservar() -> None:
    hoje = datetime.date.today()
    with _trava:
        if _estado["dia"] != hoje:
            _estado["dia"] = hoje
            _estado["usado"] = 0
        if _estado["usado"] >= settings.agente_limite_diario:
            raise HTTPException(status_code=429, detail="O agente atingiu o limite de uso de hoje. Tente amanhã.")
        _estado["usado"] += 1


def zerar() -> None:
    with _trava:
        _estado["dia"] = None
        _estado["usado"] = 0
