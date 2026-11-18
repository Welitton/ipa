"""Acesso ao catálogo verificado (frontend/public/data/solucoes.json) para ancorar o agente."""
import json
import re
from functools import lru_cache
from pathlib import Path

from app.config import settings

PADRAO = Path(__file__).resolve().parents[3] / "frontend" / "public" / "data" / "solucoes.json"
ID_GERAL = "bsod-ao-iniciar"


@lru_cache(maxsize=1)
def carregar() -> tuple[dict, ...]:
    caminho = Path(settings.catalogo_path) if settings.catalogo_path else PADRAO
    dados = json.loads(caminho.read_text(encoding="utf-8"))
    return tuple(s for s in dados["solucoes"] if s.get("modulo") == "bsod")


def _hex(valor: str) -> str:
    return re.sub(r"^0x0*", "0x", valor.lower())


def _nome(valor: str) -> str:
    return re.sub(r"[_\s]+", " ", valor.lower()).strip()


def buscar(texto: str) -> dict | None:
    """Acha o caso pelo código hexadecimal (0x7B ou 0x0000007B) ou pelo nome do erro."""
    codigos = {_hex(m) for m in re.findall(r"0x[0-9a-f]{1,8}", texto.lower())}
    nome_texto = _nome(texto)
    for caso in carregar():
        if caso["codigo"] and _hex(caso["codigo"]) in codigos:
            return caso
    for caso in carregar():
        if caso["codigo"] and _nome(caso["titulo"]) in nome_texto:
            return caso
    return None


def geral() -> dict | None:
    return next((c for c in carregar() if c["id"] == ID_GERAL), None)
