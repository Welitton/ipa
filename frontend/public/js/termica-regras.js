"use strict";

// Regras de temperatura e de potência da fonte (módulo Temperatura e energia).
// Funções puras, testadas em backend/tests/test_modulos_js.py.
(function (raiz) {
    const ESCALA_MIN = 20; // °C
    const ESCALA_MAX = 110;

    // [limite do "ok", limite do "atenção"] em °C. Acima do segundo valor é crítico.
    // São regras gerais: o limite real varia por modelo.
    const LIMITES = {
        cpu: {
            nome: "Processador", repouso: [50, 60], carga: [80, 90],
            nota: "Alguns processadores, como os Ryzen da série 7000, foram projetados para operar perto de 95 °C sob carga alta. Confirme o limite do seu modelo no site do fabricante.",
        },
        gpu: {
            nome: "Placa de vídeo", repouso: [55, 65], carga: [83, 90],
            nota: "Muitas placas de vídeo trabalham entre 70 e 85 °C em jogos. O limite varia conforme o modelo.",
        },
        nvme: {
            nome: "SSD NVMe", repouso: [50, 60], carga: [70, 80],
            nota: "Muitos SSDs NVMe reduzem a velocidade (throttling) entre 70 e 85 °C. Um dissipador costuma resolver.",
        },
        sata: { nome: "SSD SATA", repouso: [45, 55], carga: [60, 70], nota: "" },
        hdd: {
            nome: "HDD", repouso: [40, 48], carga: [45, 55],
            nota: "Muitos HDDs indicam 50 a 60 °C como limite de operação. Confira a especificação do seu modelo.",
        },
    };

    const CAUSAS = {
        cpu: ["Poeira no dissipador e nas ventoinhas", "Pasta térmica seca ou cooler mal encaixado", "Fluxo de ar ruim no gabinete", "Overclock ou tensão elevada", "Cooler pequeno demais para o processador"],
        gpu: ["Poeira nas ventoinhas e no dissipador", "Ventoinhas da placa com defeito ou curva muito baixa", "Pasta e pads térmicos envelhecidos", "Fluxo de ar ruim no gabinete", "Overclock ou limite de energia alto"],
        nvme: ["SSD sem dissipador", "Slot M.2 perto da placa de vídeo, com pouco ar", "Fluxo de ar insuficiente no gabinete", "Cópias ou cargas longas e contínuas"],
        sata: ["Pouco fluxo de ar na baia do disco", "Disco encostado em outros componentes quentes", "Gabinete abafado"],
        hdd: ["Baia do disco sem ventilação", "Discos muito juntos uns dos outros", "Gabinete abafado ou ambiente quente", "Ventoinha frontal parada"],
    };

    const PASSOS_BASE = [
        "Limpe a poeira com o computador desligado e fora da tomada",
        "Confira se todas as ventoinhas giram e se o ar entra por um lado do gabinete e sai pelo outro",
        "Repita a medição depois da limpeza para comparar",
    ];
    const PASSOS_EXTRA = {
        cpu: ["Reencaixe o cooler e renove a pasta térmica, se necessário", "Desative o overclock e teste de novo"],
        gpu: ["Ajuste a curva das ventoinhas da placa (por exemplo, no MSI Afterburner)", "Considere renovar a pasta e os pads térmicos, ou procure uma assistência"],
        nvme: ["Instale um dissipador no SSD (muitas placas-mãe trazem um)"],
        sata: [],
        hdd: ["Se possível, afaste os discos ou use uma baia com ventoinha"],
    };

    const TEXTO = {
        ok: "As temperaturas estão dentro do esperado para o uso.",
        atencao: "Está mais quente do que o ideal. Não é urgente, mas vale limpar e melhorar o fluxo de ar.",
        critico: "Temperatura alta demais: o componente pode reduzir o desempenho e se desgastar mais rápido. Investigue antes de continuar usando em carga.",
    };
    const ORDEM = { ok: 0, atencao: 1, critico: 2 };

    function temp(valor, rotulo) {
        if (valor === null || valor === undefined) return null;
        if (!(valor >= 10 && valor <= 120)) {
            throw new Error("Temperatura inválida (" + rotulo.toLowerCase() + "): use um valor entre 10 e 120 °C.");
        }
        return valor;
    }

    function analisarTemperatura(componente, repouso, carga) {
        if (!Object.prototype.hasOwnProperty.call(LIMITES, componente)) {
            throw new Error("Componente desconhecido: " + componente);
        }
        const limites = LIMITES[componente];
        const medidas = [];
        [["repouso", "Em repouso", repouso], ["carga", "Sob carga", carga]].forEach(function (item) {
            const valor = temp(item[2], item[1]);
            if (valor === null) return;
            const okMax = limites[item[0]][0];
            const atencaoMax = limites[item[0]][1];
            medidas.push({
                situacao: item[0],
                rotulo: item[1],
                valor: valor,
                limite_ok: okMax,
                limite_atencao: atencaoMax,
                status: valor <= okMax ? "ok" : valor <= atencaoMax ? "atencao" : "critico",
            });
        });
        if (medidas.length === 0) {
            throw new Error("Informe ao menos uma temperatura (em repouso ou sob carga).");
        }
        let status = "ok";
        medidas.forEach(function (m) {
            if (ORDEM[m.status] > ORDEM[status]) status = m.status;
        });
        return {
            componente: componente,
            nome: limites.nome,
            status: status,
            texto: TEXTO[status],
            medidas: medidas,
            causas: status === "ok" ? [] : CAUSAS[componente].slice(),
            passos: status === "ok" ? [] : PASSOS_BASE.concat(PASSOS_EXTRA[componente]),
            nota: limites.nota,
            escala_min: ESCALA_MIN,
            escala_max: ESCALA_MAX,
        };
    }

    // ---- fonte de alimentação ----
    const OUTROS_W = 100;     // placa-mãe, memória, discos e ventoinhas
    const CARGA_IDEAL_PCT = 65;
    const PASSO_W = 50;

    function calcularFonte(cpuW, gpuW, fonteW) {
        if (!(cpuW >= 15 && cpuW <= 500)) throw new Error("Informe o consumo do processador em watts (de 15 a 500).");
        if (!(gpuW >= 0 && gpuW <= 1000)) throw new Error("Informe o consumo da placa de vídeo em watts (0 se usa vídeo integrado).");
        const informouFonte = fonteW !== null && fonteW !== undefined;
        if (informouFonte && !(fonteW >= 200 && fonteW <= 2000)) {
            throw new Error("Informe a potência da fonte atual em watts (de 200 a 2000).");
        }

        const estimado = cpuW + gpuW + OUTROS_W;
        // aritmética inteira primeiro, para não errar em valores exatos (ex.: 325 W -> 500 W)
        const recomendada = Math.ceil((estimado * 100) / CARGA_IDEAL_PCT / PASSO_W) * PASSO_W;
        const resultado = {
            estimado: estimado,
            outros: OUTROS_W,
            recomendada: recomendada,
            fonte: informouFonte ? fonteW : null,
            carga_percentual: null,
            status: null,
            texto: "",
            notas: [
                "É uma estimativa: considera 100 W para placa-mãe, memória, discos e ventoinhas. Confira também a fonte mínima recomendada pelo fabricante da placa de vídeo.",
                "A potência real de fontes de baixa qualidade pode ser menor que a impressa. Prefira marcas confiáveis, com certificação 80 PLUS.",
            ],
        };
        if (informouFonte) {
            const carga = (estimado / fonteW) * 100;
            resultado.carga_percentual = Math.round(carga * 10) / 10;
            resultado.status = carga <= CARGA_IDEAL_PCT ? "ok" : carga <= 85 ? "atencao" : "critico";
            resultado.texto = {
                ok: "A fonte atual tem folga para esse conjunto.",
                atencao: "A fonte está perto do limite. Picos de consumo podem causar reinicializações.",
                critico: "A fonte provavelmente é insuficiente para esse conjunto.",
            }[resultado.status];
        }
        return resultado;
    }

    raiz.IpaTermica = { analisarTemperatura: analisarTemperatura, calcularFonte: calcularFonte, LIMITES: LIMITES };
})(typeof window !== "undefined" ? window : globalThis);
