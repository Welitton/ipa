"use strict";

// Espelho em JavaScript de backend/app/modules/disco/regras.py.
// Permite publicar o módulo de disco só com o Firebase Hosting (sem backend).
// Ao mudar as regras, altere os DOIS arquivos: o teste backend/tests/test_paridade_js.py
// compara as saídas e falha se eles divergirem.
(function (raiz) {
    const D = {
    "LIMIAR_OK": 0.85,
    "LIMIAR_ATENCAO": 0.7,
    "TETO_SATA": 560,
    "PERFIS": {
        "hdd": {
            "seq_leitura": 100,
            "seq_escrita": 90,
            "rnd4k_q32t16": 1,
            "rnd4k_q1t1": 0.5
        },
        "sata": {
            "seq_leitura": 500,
            "seq_escrita": 450,
            "rnd4k_q32t16": 150,
            "rnd4k_q1t1": 25
        },
        "nvme3": {
            "seq_leitura": 3000,
            "seq_escrita": 2200,
            "rnd4k_q32t16": 1200,
            "rnd4k_q1t1": 35
        },
        "nvme4": {
            "seq_leitura": 5000,
            "seq_escrita": 4000,
            "rnd4k_q32t16": 1500,
            "rnd4k_q1t1": 50
        }
    },
    "NOMES_TIPO": {
        "hdd": "HDD",
        "sata": "SSD SATA",
        "nvme3": "SSD NVMe PCIe 3.0",
        "nvme4": "SSD NVMe PCIe 4.0"
    },
    "NOMES_METRICA": {
        "seq_leitura": "SEQ1M Q8T1 (leitura)",
        "seq_escrita": "SEQ1M Q8T1 (escrita)",
        "rnd4k_q32t16": "RND4K Q32T16",
        "rnd4k_q1t1": "RND4K Q1T1"
    },
    "CAUSAS": {
        "hdd": [
            "Fragmentação ou disco ocupado em segundo plano",
            "Setores com problema (verifique o SMART)"
        ],
        "sata": [
            "Cabo ou porta SATA com defeito",
            "Controladora fora do modo AHCI",
            "Disco quase cheio"
        ],
        "nvme3": [
            "Slot M.2 rodando em x2 em vez de x4",
            "Superaquecimento (thermal throttling)",
            "Cache SLC esgotado"
        ],
        "nvme4": [
            "Slot rodando em PCIe 3.0 ou x2",
            "Superaquecimento (thermal throttling)",
            "Cache SLC esgotado"
        ]
    },
    "PERGUNTA_CONFIRMAR_TIPO": "Pode confirmar o modelo do disco? No CrystalDiskInfo ele aparece no topo, junto com a interface (Serial ATA ou NVM Express).",
    "PERGUNTAS_INVESTIGAR": [
        "É desktop ou notebook? Qual o modelo da placa-mãe ou do notebook?",
        "Em qual slot ou porta o disco está conectado?",
        "Qual era a temperatura do disco durante o teste?"
    ],
    "PERGUNTAS_TROCA": [
        "É desktop ou notebook? Qual o modelo exato?",
        "Quais slots estão livres (SATA, M.2 SATA, M.2 NVMe)?",
        "Qual a capacidade atual e quanto você precisa?",
        "Qual o uso principal (jogos, edição, trabalho) e o orçamento?"
    ]
};

    const ORDEM = { ok: 0, atencao: 1, critico: 2 };
    const SMART = { bom: "ok", cuidado: "atencao", ruim: "critico" };

    function inferirTipo(seqLeitura) {
        if (seqLeitura === null || seqLeitura === undefined) return null;
        if (seqLeitura < 250) return "hdd";
        if (seqLeitura < 400) return null; // faixa ambígua: peça confirmação ao usuário
        if (seqLeitura <= 620) return "sata";
        if (seqLeitura <= 4200) return "nvme3";
        return "nvme4";
    }

    function classificar(razao) {
        if (razao >= D.LIMIAR_OK) return "ok";
        if (razao >= D.LIMIAR_ATENCAO) return "atencao";
        return "critico";
    }

    function analisar(tipo, medicoes, velocidadeAnunciada, estadoSmart) {
        let inferido = false;
        if (tipo === null || tipo === undefined || tipo === "desconhecido") {
            tipo = inferirTipo(medicoes.seq_leitura);
            inferido = true;
            if (tipo === null) {
                throw new Error(
                    "Não foi possível identificar o tipo do disco. Informe o tipo ou a leitura sequencial."
                );
            }
        } else if (!Object.prototype.hasOwnProperty.call(D.PERFIS, tipo)) {
            throw new Error("Tipo de disco desconhecido: " + tipo);
        }

        const metas = Object.assign({}, D.PERFIS[tipo]);
        if (velocidadeAnunciada) metas.seq_leitura = velocidadeAnunciada;

        const achados = [];
        for (const chave of Object.keys(metas)) {
            const valor = medicoes[chave];
            if (valor === undefined || valor === null) continue;
            const razao = valor / metas[chave];
            achados.push({
                metrica: D.NOMES_METRICA[chave],
                medido: valor,
                meta: metas[chave],
                percentual: Math.round(razao * 100 * 10) / 10,
                status: classificar(razao),
            });
        }
        if (achados.length === 0) throw new Error("Informe ao menos uma medição.");

        let status = "ok";
        for (const a of achados) if (ORDEM[a.status] > ORDEM[status]) status = a.status;
        const statusSmart = Object.prototype.hasOwnProperty.call(SMART, estadoSmart || "")
            ? SMART[estadoSmart]
            : null;

        // Velocidade baixa sozinha NÃO prova defeito: só o SMART indica desgaste real.
        let acao;
        if (statusSmart === "critico") acao = "trocar";
        else if (status !== "ok" || statusSmart === "atencao") acao = "investigar";
        else acao = "nenhuma";

        const notas = [];
        if (inferido) {
            notas.push(
                "Tipo estimado pela velocidade: " + D.NOMES_TIPO[tipo] +
                ". É um indício; confirme o modelo do disco."
            );
        }
        const leitura = medicoes.seq_leitura;
        if (tipo === "sata" && leitura !== undefined && leitura !== null && leitura >= 0.9 * D.TETO_SATA) {
            notas.push(
                "Essa velocidade está no limite da interface SATA (cerca de " + D.TETO_SATA +
                " MB/s). Não indica defeito. Para ir além disso seria preciso um SSD NVMe, " +
                "se a placa tiver slot M.2."
            );
        }

        let perguntas = [];
        if (acao === "trocar") perguntas = D.PERGUNTAS_TROCA.slice();
        else if (acao === "investigar") perguntas = D.PERGUNTAS_INVESTIGAR.slice();
        if (inferido && perguntas.length) perguntas = [D.PERGUNTA_CONFIRMAR_TIPO].concat(perguntas);

        return {
            tipo: tipo,
            tipo_nome: D.NOMES_TIPO[tipo],
            tipo_inferido: inferido,
            status: status,
            status_smart: statusSmart,
            acao: acao,
            achados: achados,
            causas_provaveis: status !== "ok" ? D.CAUSAS[tipo].slice() : [],
            notas: notas,
            perguntas_agente: perguntas,
        };
    }

    raiz.IpaRegras = { analisar: analisar, inferirTipo: inferirTipo };
})(typeof window !== "undefined" ? window : globalThis);
