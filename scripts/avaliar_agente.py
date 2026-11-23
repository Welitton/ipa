"""Mede a qualidade da recuperação do agente simulado em conjuntos de consultas.

Uso:  python scripts/avaliar_agente.py            (resumo)
      python scripts/avaliar_agente.py --detalhes (lista cada consulta)
Requer Node.js. Os conjuntos ficam em backend/tests/data/.
"""
import json
import shutil
import subprocess  # noqa: S404
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
JS = RAIZ / "frontend" / "public" / "js"
CATALOGO = RAIZ / "frontend" / "public" / "data" / "solucoes.json"
DADOS = RAIZ / "backend" / "tests" / "data"

RUNNER = """
const fs = require("fs"), vm = require("vm");
const ctx = {}; vm.createContext(ctx);
for (const f of ["regras.js", "ram-regras.js", "termica-regras.js", "agente-motor.js"])
  vm.runInContext(fs.readFileSync(process.argv[1] + "/" + f, "utf8"), ctx);
const entrada = JSON.parse(fs.readFileSync(0, "utf8"));
const catalogo = JSON.parse(fs.readFileSync(process.argv[2], "utf8")).solucoes;
const ag = ctx.IpaAgente.criar({ catalogo, ferramentas: { ram: ctx.IpaRam, termica: ctx.IpaTermica, disco: ctx.IpaRegras } });
const saida = entrada.consultas.map((c) => {
  const r = ag.responder(ag.novoEstado(), c);
  return { ranking: ag.pontuar(c).slice(0, 3).map((x) => x.caso.id), direto: r.estado.caso, opcoes: r.estado.opcoes, politica: r.rastro.politica };
});
console.log(JSON.stringify(saida));
"""


def rodar(consultas: list[str]) -> list[dict]:
    proc = subprocess.run(  # noqa: S603
        [shutil.which("node"), "-e", RUNNER, str(JS), str(CATALOGO)],
        input=json.dumps({"consultas": consultas}), capture_output=True, text=True, check=True,
    )
    return json.loads(proc.stdout)


def desfecho(esperado: str, s: dict) -> str:
    """Classifica o que o agente FEZ na primeira resposta (não apenas o ranking interno)."""
    if s["direto"] == esperado:
        return "correto"
    if s["opcoes"]:
        return "desambiguou (inclui o esperado)" if esperado in s["opcoes"] else "desambiguou (sem o esperado)"
    if s["direto"]:
        return "diagnóstico errado"
    return "pediu mais detalhes"


def avaliar(nome: str) -> dict:
    itens = json.loads((DADOS / nome).read_text(encoding="utf-8"))
    saidas = rodar([i["consulta"] for i in itens])
    linhas = []
    for item, s in zip(itens, saidas, strict=True):
        esperado = item["esperado"]
        linhas.append({
            "consulta": item["consulta"], "esperado": esperado,
            "top1": bool(s["ranking"]) and s["ranking"][0] == esperado,
            "top3": esperado in s["ranking"],
            "direto": s["direto"] == esperado,
            "desambiguou": esperado in s["opcoes"],
            "desfecho": desfecho(esperado, s),
            "obtido": s["direto"] or s["opcoes"] or "(sem diagnóstico; ranking: " + ", ".join(s["ranking"][:1]) + ")",
        })
    n = len(linhas)
    soma = lambda chave: sum(1 for x in linhas if x[chave])  # noqa: E731
    conta = lambda nome_desfecho: sum(1 for x in linhas if x["desfecho"] == nome_desfecho)  # noqa: E731
    return {
        "n": n, "top1": soma("top1") / n, "top3": soma("top3") / n,
        "direto": soma("direto") / n, "direto_ou_opcoes": sum(1 for x in linhas if x["direto"] or x["desambiguou"]) / n,
        "errado": conta("diagnóstico errado") / n,
        "desfechos": {d: conta(d) for d in (
            "correto", "desambiguou (inclui o esperado)", "desambiguou (sem o esperado)", "pediu mais detalhes", "diagnóstico errado")},
        "linhas": linhas,
    }


if __name__ == "__main__":
    detalhes = "--detalhes" in sys.argv
    print("| Conjunto | Consultas | Top-1 (ranking) | Top-3 (ranking) | Diagnóstico direto correto | Direto ou desambiguação correta | Diagnóstico errado |")
    print("|---|---|---|---|---|---|---|")
    resultados = []
    for rotulo, arquivo in (("desenvolvimento", "consultas_dev.json"), ("teste (não usado no ajuste)", "consultas_teste.json")):
        r = avaliar(arquivo)
        resultados.append((rotulo, r))
        print(f"| {rotulo} | {r['n']} | {r['top1']:.0%} | {r['top3']:.0%} | {r['direto']:.0%} | {r['direto_ou_opcoes']:.0%} | {r['errado']:.0%} |")
    print("\nDesfechos (o que o agente fez na primeira resposta):")
    for rotulo, r in resultados:
        print(f"  {rotulo}: " + "; ".join(f"{d} = {n}" for d, n in r["desfechos"].items()))
    if detalhes:
        for rotulo, r in resultados:
            print(f"\n{rotulo}:")
            for x in r["linhas"]:
                if x["desfecho"] != "correto":
                    print(f"  [{x['desfecho']}] {x['consulta']!r} -> esperado {x['esperado']} | obtido {x['obtido']}")
