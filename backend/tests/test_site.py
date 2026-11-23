"""Confere a fiação do site estático: arquivos referenciados existem e os ids usados pelos scripts estão no HTML."""
import re
from pathlib import Path

import pytest

PUBLICO = Path(__file__).resolve().parents[2] / "frontend" / "public"
PAGINAS = sorted(p.name for p in PUBLICO.glob("*.html"))


def _html(nome: str) -> str:
    return (PUBLICO / nome).read_text(encoding="utf-8")


def test_ha_paginas():
    assert {"index.html", "disco.html", "bsod.html", "ram.html", "temperatura.html"} <= set(PAGINAS)


@pytest.mark.parametrize("pagina", PAGINAS)
def test_arquivos_referenciados_existem(pagina):
    html = _html(pagina)
    ids = set(re.findall(r'\bid="([^"]+)"', html))
    for alvo in re.findall(r'(?:href|src)="([^"]+)"', html):
        if alvo.startswith(("http://", "https://", "mailto:", "data:")):
            continue
        if alvo.startswith("#"):
            assert alvo[1:] in ids, f"{pagina}: âncora {alvo} sem id correspondente"
            continue
        caminho = alvo.split("#")[0]
        assert (PUBLICO / caminho).is_file(), f"{pagina}: arquivo {caminho} não existe"


@pytest.mark.parametrize("pagina", PAGINAS)
def test_ids_usados_pelos_scripts_existem_na_pagina(pagina):
    html = _html(pagina)
    ids = set(re.findall(r'\bid="([^"]+)"', html))
    for script in re.findall(r'<script src="([^"]+)"', html):
        codigo = (PUBLICO / script).read_text(encoding="utf-8")
        for usado in re.findall(r'getElementById\\("([^"]+)"\\)', codigo):
            assert usado in ids, f"{pagina}: {script} usa #{usado}, que não existe no HTML"


@pytest.mark.parametrize("pagina", PAGINAS)
def test_sem_estilo_ou_script_inline(pagina):
    """A CSP do Firebase proíbe estilos e scripts inline."""
    html = _html(pagina)
    assert not re.search(r"<style\b", html), f"{pagina}: <style> inline"
    assert not re.search(r'\sstyle="', html), f"{pagina}: atributo style inline"
    assert not re.search(r"<script(?![^>]*\bsrc=)[^>]*>", html), f"{pagina}: <script> inline"
    assert not re.search(r"\son[a-z]+=\"", html), f"{pagina}: manipulador de evento inline"
