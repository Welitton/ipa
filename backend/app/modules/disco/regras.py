"""Regras de diagnóstico de disco do IPA (puras, sem dependência de framework).

Usadas pela API e, depois, pelo agente de IA como ferramenta de análise.
"""
from __future__ import annotations

LIMIAR_OK = 0.85         # >= 85% da meta -> ok
LIMIAR_ATENCAO = 0.70    # >= 70% da meta -> atenção; abaixo -> crítico
TETO_SATA = 560          # MB/s: limite da interface SATA III

# Metas mínimas em MB/s. hdd/sata/nvme3 vêm da tabela da página original.
# ATENÇÃO: hdd e nvme4 são valores iniciais (placeholders) para calibrar com testes reais.
PERFIS: dict[str, dict[str, float]] = {
    "hdd":   {"seq_leitura": 100,  "seq_escrita": 90,   "rnd4k_q32t16": 1,    "rnd4k_q1t1": 0.5},
    "sata":  {"seq_leitura": 500,  "seq_escrita": 450,  "rnd4k_q32t16": 150,  "rnd4k_q1t1": 25},
    "nvme3": {"seq_leitura": 3000, "seq_escrita": 2200, "rnd4k_q32t16": 1200, "rnd4k_q1t1": 35},
    "nvme4": {"seq_leitura": 5000, "seq_escrita": 4000, "rnd4k_q32t16": 1500, "rnd4k_q1t1": 50},
}

NOMES_TIPO = {
    "hdd": "HDD",
    "sata": "SSD SATA",
    "nvme3": "SSD NVMe PCIe 3.0",
    "nvme4": "SSD NVMe PCIe 4.0",
}

NOMES_METRICA = {
    "seq_leitura": "SEQ1M Q8T1 (leitura)",
    "seq_escrita": "SEQ1M Q8T1 (escrita)",
    "rnd4k_q32t16": "RND4K Q32T16",
    "rnd4k_q1t1": "RND4K Q1T1",
}

CAUSAS = {
    "hdd": ["Fragmentação ou disco ocupado em segundo plano", "Setores com problema (verifique o SMART)"],
    "sata": ["Cabo ou porta SATA com defeito", "Controladora fora do modo AHCI", "Disco quase cheio"],
    "nvme3": ["Slot M.2 rodando em x2 em vez de x4", "Superaquecimento (thermal throttling)", "Cache SLC esgotado"],
    "nvme4": ["Slot rodando em PCIe 3.0 ou x2", "Superaquecimento (thermal throttling)", "Cache SLC esgotado"],
}

PERGUNTA_CONFIRMAR_TIPO = (
    "Pode confirmar o modelo do disco? No CrystalDiskInfo ele aparece no topo, "
    "junto com a interface (Serial ATA ou NVM Express)."
)
PERGUNTAS_INVESTIGAR = [
    "É desktop ou notebook? Qual o modelo da placa-mãe ou do notebook?",
    "Em qual slot ou porta o disco está conectado?",
    "Qual era a temperatura do disco durante o teste?",
]
PERGUNTAS_TROCA = [
    "É desktop ou notebook? Qual o modelo exato?",
    "Quais slots estão livres (SATA, M.2 SATA, M.2 NVMe)?",
    "Qual a capacidade atual e quanto você precisa?",
    "Qual o uso principal (jogos, edição, trabalho) e o orçamento?",
]

_ORDEM = {"ok": 0, "atencao": 1, "critico": 2}


def inferir_tipo(seq_leitura: float | None) -> str | None:
    """Estima o tipo do disco pela leitura sequencial. É um INDÍCIO, não certeza."""
    if seq_leitura is None:
        return None
    if seq_leitura < 250:
        return "hdd"
    if seq_leitura < 400:
        return None          # faixa ambígua: peça confirmação ao usuário
    if seq_leitura <= 620:
        return "sata"
    if seq_leitura <= 4200:
        return "nvme3"
    return "nvme4"


def _classificar(razao: float) -> str:
    if razao >= LIMIAR_OK:
        return "ok"
    if razao >= LIMIAR_ATENCAO:
        return "atencao"
    return "critico"


def analisar(
    tipo: str | None,
    medicoes: dict[str, float],
    velocidade_anunciada: float | None = None,
    estado_smart: str | None = None,  # "bom" | "cuidado" | "ruim" (CrystalDiskInfo)
) -> dict:
    inferido = False
    if tipo in (None, "desconhecido"):
        tipo = inferir_tipo(medicoes.get("seq_leitura"))
        inferido = True
        if tipo is None:
            raise ValueError(
                "Não foi possível identificar o tipo do disco. Informe o tipo ou a leitura sequencial."
            )
    elif tipo not in PERFIS:
        raise ValueError(f"Tipo de disco desconhecido: {tipo}")

    metas = dict(PERFIS[tipo])
    if velocidade_anunciada:  # a velocidade do fabricante substitui a meta de leitura sequencial
        metas["seq_leitura"] = velocidade_anunciada

    achados = []
    for chave, meta in metas.items():
        valor = medicoes.get(chave)
        if valor is None:
            continue
        razao = valor / meta
        achados.append({
            "metrica": NOMES_METRICA[chave],
            "medido": valor,
            "meta": meta,
            "percentual": round(razao * 100, 1),
            "status": _classificar(razao),
        })
    if not achados:
        raise ValueError("Informe ao menos uma medição.")

    status = max((a["status"] for a in achados), key=_ORDEM.__getitem__)
    status_smart = {"bom": "ok", "cuidado": "atencao", "ruim": "critico"}.get(estado_smart or "")

    # Velocidade baixa sozinha NÃO prova defeito: só o SMART indica desgaste real.
    if status_smart == "critico":
        acao = "trocar"
    elif status != "ok" or status_smart == "atencao":
        acao = "investigar"
    else:
        acao = "nenhuma"

    notas = []
    if inferido:
        notas.append(
            f"Tipo estimado pela velocidade: {NOMES_TIPO[tipo]}. É um indício; confirme o modelo do disco."
        )
    leitura = medicoes.get("seq_leitura")
    if tipo == "sata" and leitura is not None and leitura >= 0.9 * TETO_SATA:
        notas.append(
            f"Essa velocidade está no limite da interface SATA (cerca de {TETO_SATA} MB/s). "
            "Não indica defeito. Para ir além disso seria preciso um SSD NVMe, se a placa tiver slot M.2."
        )

    perguntas = {"trocar": PERGUNTAS_TROCA, "investigar": PERGUNTAS_INVESTIGAR}.get(acao, [])
    if inferido and perguntas:
        perguntas = [PERGUNTA_CONFIRMAR_TIPO, *perguntas]

    return {
        "tipo": tipo,
        "tipo_nome": NOMES_TIPO[tipo],
        "tipo_inferido": inferido,
        "status": status,
        "status_smart": status_smart,
        "acao": acao,
        "achados": achados,
        "causas_provaveis": CAUSAS[tipo] if status != "ok" else [],
        "notas": notas,
        "perguntas_agente": perguntas,
    }
