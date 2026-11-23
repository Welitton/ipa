"""Testa as regras dos módulos Memória RAM e Temperatura e energia (JavaScript) com casos conhecidos."""
import json
import shutil
import subprocess  # noqa: S404
from pathlib import Path

import pytest

JS = Path(__file__).resolve().parents[2] / "frontend" / "public" / "js"

RUNNER = """
const fs = require("fs"), vm = require("vm");
const ctx = {}; vm.createContext(ctx);
for (const arquivo of process.argv.slice(1)) vm.runInContext(fs.readFileSync(arquivo, "utf8"), ctx);
const casos = JSON.parse(fs.readFileSync(0, "utf8"));
const saida = casos.map((c) => {
  try { return { ok: ctx[c.modulo][c.funcao](...c.args) }; }
  catch (e) { return { erro: e.message }; }
});
console.log(JSON.stringify(saida));
"""


def executar(casos: list[dict]) -> list[dict]:
    proc = subprocess.run(  # noqa: S603
        [shutil.which("node"), "-e", RUNNER, str(JS / "ram-regras.js"), str(JS / "termica-regras.js")],
        input=json.dumps(casos),
        capture_output=True,
        text=True,
        check=True,
    )
    return json.loads(proc.stdout)


pytestmark = pytest.mark.skipif(shutil.which("node") is None, reason="Node.js não instalado")


def ram(*args):
    return {"modulo": "IpaRam", "funcao": "analisarCapacidade", "args": list(args)}


def temp(*args):
    return {"modulo": "IpaTermica", "funcao": "analisarTemperatura", "args": list(args)}


def fonte(*args):
    return {"modulo": "IpaTermica", "funcao": "calcularFonte", "args": list(args)}


# ---------- memória RAM ----------
@pytest.mark.parametrize(
    ("args", "status", "titulo"),
    [
        ((2, 8, 15.9, None, None), "ok", "Memória completa"),
        ((2, 8, 7.9, None, None), "critico", "Um pente parece não estar sendo reconhecido"),
        ((4, 8, 23.8, None, None), "critico", "Um pente parece não estar sendo reconhecido"),
        ((2, 8, 14.5, None, True), "atencao", "Parte da memória está reservada"),
        ((2, 8, 14.5, None, None), "atencao", "Parte da memória está reservada"),
        ((2, 8, 14.5, None, False), "critico", "Falta memória"),
        ((1, 16, 12, None, None), "critico", "Falta memória"),
        ((2, 4, 3.5, False, None), "critico", "Limite do Windows de 32 bits"),
        ((1, 4, 3.5, False, None), "atencao", "Parte da memória está reservada"),
    ],
)
def test_ram_casos(args, status, titulo):
    (res,) = executar([ram(*args)])
    assert res["ok"]["status"] == status
    assert res["ok"]["titulo"] == titulo
    assert bool(res["ok"]["passos"]) == (status != "ok")


def test_ram_numeros_calculados():
    (res,) = executar([ram(2, 8, 15.9, None, None)])
    r = res["ok"]
    assert (r["instalado"], r["utilizavel"], r["perdido"], r["percentual"]) == (16, 15.9, 0.1, 99.4)


@pytest.mark.parametrize(
    "args",
    [(0, 8, 8, None, None), (9, 8, 8, None, None), (2.5, 8, 8, None, None), (2, 0, 8, None, None),
     (2, 8, 0, None, None), (2, 8, 17, None, None), (2, 8, -1, None, None)],
)
def test_ram_entradas_invalidas(args):
    (res,) = executar([ram(*args)])
    assert "erro" in res


# ---------- temperatura ----------
@pytest.mark.parametrize(
    ("componente", "repouso", "carga", "status", "por_medida"),
    [
        ("cpu", 38, 75, "ok", ["ok", "ok"]),
        ("cpu", 45, 92, "critico", ["ok", "critico"]),
        ("cpu", 55, None, "atencao", ["atencao"]),
        ("cpu", None, 85, "atencao", ["atencao"]),
        ("cpu", 50, 80, "ok", ["ok", "ok"]),          # limites inclusivos
        ("cpu", 50.1, 80.1, "atencao", ["atencao", "atencao"]),
        ("gpu", None, 84, "atencao", ["atencao"]),
        ("nvme", 40, 82, "critico", ["ok", "critico"]),
        ("sata", 30, 55, "ok", ["ok", "ok"]),
        ("hdd", 49, 40, "critico", ["critico", "ok"]),
    ],
)
def test_temperatura_casos(componente, repouso, carga, status, por_medida):
    (res,) = executar([temp(componente, repouso, carga)])
    r = res["ok"]
    assert r["status"] == status
    assert [m["status"] for m in r["medidas"]] == por_medida
    assert bool(r["causas"]) == (status != "ok")


@pytest.mark.parametrize(
    "args",
    [("cpu", None, None), ("cpu", 5, None), ("cpu", None, 130), ("fpga", 40, 60), ("cpu", -3, 50)],
)
def test_temperatura_entradas_invalidas(args):
    (res,) = executar([temp(*args)])
    assert "erro" in res


# ---------- fonte ----------
@pytest.mark.parametrize(
    ("cpu", "gpu", "atual", "estimado", "recomendada", "status", "carga"),
    [
        (125, 200, None, 425, 700, None, None),
        (125, 100, None, 325, 500, None, None),    # 325 / 0,65 = 500 exato (sem erro de ponto flutuante)
        (65, 0, None, 165, 300, None, None),
        (125, 200, 450, 425, 700, "critico", 94.4),
        (125, 200, 550, 425, 700, "atencao", 77.3),
        (65, 0, 500, 165, 300, "ok", 33.0),
    ],
)
def test_fonte_casos(cpu, gpu, atual, estimado, recomendada, status, carga):
    (res,) = executar([fonte(cpu, gpu, atual)])
    r = res["ok"]
    obtido = (r["estimado"], r["recomendada"], r["status"], r["carga_percentual"])
    assert obtido == (estimado, recomendada, status, carga)


@pytest.mark.parametrize("args", [(5, 0, None), (125, -1, None), (125, 200, 100), (600, 0, None), (125, 2000, None)])
def test_fonte_entradas_invalidas(args):
    (res,) = executar([fonte(*args)])
    assert "erro" in res
