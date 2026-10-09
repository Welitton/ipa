"""Garante que frontend/public/js/regras.js produz o MESMO resultado que regras.py."""
import itertools
import json
import shutil
import subprocess  # noqa: S404
from pathlib import Path

import pytest

from app.modules.disco.regras import analisar

REGRAS_JS = Path(__file__).resolve().parents[2] / "frontend" / "public" / "js" / "regras.js"

RUNNER = """
const fs = require("fs"), vm = require("vm");
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(process.argv[1], "utf8"), ctx);
const casos = JSON.parse(fs.readFileSync(0, "utf8"));
const saida = casos.map((c) => {
  try { return { ok: ctx.IpaRegras.analisar(c.tipo, c.medicoes, c.anunciada, c.smart) }; }
  catch (e) { return { erro: e.message }; }
});
console.log(JSON.stringify(saida));
"""

TIPOS = [None, "desconhecido", "hdd", "sata", "nvme3", "nvme4", "inexistente"]
MEDICOES = [
    {},
    {"seq_leitura": 150},
    {"seq_leitura": 300},
    {"seq_leitura": 540},
    {"seq_leitura": 796.76, "seq_escrita": 727.82, "rnd4k_q32t16": 383.65, "rnd4k_q1t1": 43.66},
    {"seq_leitura": 1800, "seq_escrita": 1500, "rnd4k_q1t1": 40},
    {"seq_leitura": 3400, "seq_escrita": 2300},
    {"seq_leitura": 6800, "seq_escrita": 5000, "rnd4k_q32t16": 1600},
    {"seq_escrita": 400},
]
ANUNCIADAS = [None, 3500]
SMARTS = [None, "bom", "cuidado", "ruim"]


def _python(caso: dict) -> dict:
    try:
        return {"ok": analisar(caso["tipo"], caso["medicoes"], caso["anunciada"], caso["smart"])}
    except ValueError as erro:
        return {"erro": str(erro)}


@pytest.mark.skipif(shutil.which("node") is None, reason="Node.js não instalado")
def test_js_e_python_dao_o_mesmo_resultado():
    casos = [
        {"tipo": t, "medicoes": m, "anunciada": a, "smart": s}
        for t, m, a, s in itertools.product(TIPOS, MEDICOES, ANUNCIADAS, SMARTS)
    ]
    proc = subprocess.run(  # noqa: S603
        [shutil.which("node"), "-e", RUNNER, str(REGRAS_JS)],
        input=json.dumps(casos),
        capture_output=True,
        text=True,
        check=True,
    )
    resultados_js = json.loads(proc.stdout)
    assert len(resultados_js) == len(casos)
    for caso, js in zip(casos, resultados_js, strict=True):
        assert js == _python(caso), caso
