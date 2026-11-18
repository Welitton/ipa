import logging
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.agent.catalogo import buscar, geral
from app.agent.cliente import ClienteLLM, agente_disponivel, obter_cliente
from app.agent.prompt import montar_mensagens, montar_system
from app.config import settings
from app.security.orcamento import reservar
from app.security.rate_limit import limitar_agente

log = logging.getLogger("ipa.agente")
router = APIRouter(prefix="/api/agente", tags=["agente"])

MAX_RESPOSTA = 3000


class Turno(BaseModel):
    model_config = ConfigDict(extra="forbid")

    papel: Literal["usuario", "agente"]
    texto: str = Field(min_length=1, max_length=1500)


class EntradaAgente(BaseModel):
    model_config = ConfigDict(extra="forbid")

    mensagem: str = Field(min_length=1, max_length=1000)
    historico: list[Turno] = Field(default_factory=list, max_length=6)

    @model_validator(mode="after")
    def historico_alternado(self) -> "EntradaAgente":
        if len(self.historico) % 2 != 0:
            raise ValueError("O histórico deve ter pares de pergunta e resposta.")
        for posicao, turno in enumerate(self.historico):
            esperado = "usuario" if posicao % 2 == 0 else "agente"
            if turno.papel != esperado:
                raise ValueError("O histórico deve alternar usuário e agente, começando pelo usuário.")
        return self


@router.get("/status")
def status() -> dict:
    return {"ativo": agente_disponivel()}


@router.post("/bsod", dependencies=[Depends(limitar_agente)])
def conversar(entrada: EntradaAgente, cliente: ClienteLLM = Depends(obter_cliente)) -> dict:  # noqa: B008
    caso = buscar(entrada.mensagem)
    for turno in reversed(entrada.historico):
        if caso is not None:
            break
        if turno.papel == "usuario":
            caso = buscar(turno.texto)

    system = montar_system(caso, geral())
    mensagens = montar_mensagens([t.model_dump() for t in entrada.historico], entrada.mensagem)

    reservar()
    try:
        texto = cliente.responder(system, mensagens, settings.agente_max_tokens)
    except Exception as erro:
        log.warning("Falha no provedor de IA: %s", type(erro).__name__)  # sem conteúdo da conversa
        raise HTTPException(
            status_code=502, detail="O agente não conseguiu responder agora. Tente novamente em instantes."
        ) from erro

    return {
        "resposta": texto[:MAX_RESPOSTA],
        "caso": {"id": caso["id"], "titulo": caso["titulo"]} if caso else None,
    }
