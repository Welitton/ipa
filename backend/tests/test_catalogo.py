"""Valida o catálogo de soluções publicado em frontend/public/data/solucoes.json."""
import json
import re
from pathlib import Path

import pytest

CATALOGO = Path(__file__).resolve().parents[2] / "frontend" / "public" / "data" / "solucoes.json"
MODULOS = {"bsod"}
RELACIONADOS = {"disco"}  # precisa existir em FERRAMENTAS no frontend/public/js/bsod.js


@pytest.fixture(scope="module")
def solucoes() -> list[dict]:
    dados = json.loads(CATALOGO.read_text(encoding="utf-8"))
    assert dados["versao"] == 1
    return dados["solucoes"]


def _strings(valor):
    if isinstance(valor, str):
        yield valor
    elif isinstance(valor, list):
        for v in valor:
            yield from _strings(v)
    elif isinstance(valor, dict):
        for v in valor.values():
            yield from _strings(v)


def test_ids_unicos_e_no_formato(solucoes):
    ids = [s["id"] for s in solucoes]
    assert len(ids) == len(set(ids))
    for i in ids:
        assert re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", i), i


def test_campos_obrigatorios(solucoes):
    for s in solucoes:
        assert s["modulo"] in MODULOS, s["id"]
        assert isinstance(s["titulo"], str) and s["titulo"].strip(), s["id"]
        assert isinstance(s["problema"], str) and s["problema"].strip(), s["id"]
        for campo in ("sintomas", "causas", "passos"):
            valores = s[campo]
            assert isinstance(valores, list) and valores, f"{s['id']}: {campo} vazio"
            assert all(isinstance(v, str) and v.strip() for v in valores), f"{s['id']}: {campo}"


def test_codigo_hexadecimal_valido(solucoes):
    for s in solucoes:
        assert s["codigo"] is None or re.fullmatch(r"0x[0-9A-F]{8}", s["codigo"]), s["id"]


def test_relacionados_conhecidos(solucoes):
    for s in solucoes:
        assert set(s["relacionados"]) <= RELACIONADOS, s["id"]


def test_sem_html_no_conteudo(solucoes):
    for s in solucoes:
        for texto in _strings(s):
            assert "<" not in texto and ">" not in texto, f"{s['id']}: {texto}"
