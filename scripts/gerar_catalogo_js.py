"""Gera frontend/public/data/solucoes.js a partir de solucoes.json.

Permite abrir o site direto do disco (file://), sem servidor: o navegador bloqueia fetch() em file://,
então as páginas usam esta cópia (window.IPA_CATALOGO) quando ela existe.
Rode depois de editar o solucoes.json:  python scripts/gerar_catalogo_js.py   (ou: mise run catalogo)
"""
import json
from pathlib import Path

DADOS = Path(__file__).resolve().parents[1] / "frontend" / "public" / "data"
CABECALHO = "// GERADO por scripts/gerar_catalogo_js.py a partir de solucoes.json. Não edite este arquivo.\n"


def conteudo() -> str:
    dados = json.loads((DADOS / "solucoes.json").read_text(encoding="utf-8"))
    return CABECALHO + "window.IPA_CATALOGO = " + json.dumps(dados, ensure_ascii=False, indent=1) + ";\n"


if __name__ == "__main__":
    (DADOS / "solucoes.js").write_text(conteudo(), encoding="utf-8")
    print("data/solucoes.js atualizado")
