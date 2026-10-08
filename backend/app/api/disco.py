from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from app.modules.disco.regras import analisar
from app.security.rate_limit import limitar

router = APIRouter(prefix="/api/disco", tags=["disco"])

VELOCIDADE_MAX = 20000  # MB/s — rejeita valores absurdos


class Medicoes(BaseModel):
    model_config = ConfigDict(extra="forbid")

    seq_leitura: float | None = Field(None, gt=0, le=VELOCIDADE_MAX)
    seq_escrita: float | None = Field(None, gt=0, le=VELOCIDADE_MAX)
    rnd4k_q32t16: float | None = Field(None, gt=0, le=VELOCIDADE_MAX)
    rnd4k_q1t1: float | None = Field(None, gt=0, le=VELOCIDADE_MAX)


class EntradaDisco(BaseModel):
    model_config = ConfigDict(extra="forbid")

    tipo: Literal["desconhecido", "hdd", "sata", "nvme3", "nvme4"] = "desconhecido"
    medicoes: Medicoes
    velocidade_anunciada: float | None = Field(None, gt=0, le=VELOCIDADE_MAX)
    estado_smart: Literal["bom", "cuidado", "ruim"] | None = None


@router.post("/analisar", dependencies=[Depends(limitar)])
def analisar_disco(entrada: EntradaDisco) -> dict:
    try:
        return analisar(
            entrada.tipo,
            entrada.medicoes.model_dump(exclude_none=True),
            entrada.velocidade_anunciada,
            entrada.estado_smart,
        )
    except ValueError as erro:
        raise HTTPException(status_code=422, detail=str(erro)) from erro
