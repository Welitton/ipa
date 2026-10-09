"use strict";

const API_URL = "/api/disco/analisar";
const METRICAS = ["seq_leitura", "seq_escrita", "rnd4k_q32t16", "rnd4k_q1t1"];
const ROTULO_STATUS = { ok: "Aprovado", atencao: "Atenção", critico: "Crítico" };
const TEXTO_ACAO = {
    nenhuma: "O disco está com desempenho dentro do esperado.",
    investigar: "O desempenho está abaixo do esperado, mas isso não prova defeito. Vamos investigar a causa antes de pensar em troca.",
    trocar: "O estado de saúde do disco indica problema. Faça backup agora e considere trocar o disco.",
};

const form = document.getElementById("form-disco");
const botao = document.getElementById("botao-analisar");
const saida = document.getElementById("resultado");

// Toda saída é montada com textContent (nunca innerHTML), então nada vindo da API vira HTML.
function el(tag, classe, texto) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto !== undefined) e.textContent = texto;
    return e;
}

function numero(valor) {
    const n = parseFloat(String(valor).replace(",", "."));
    return Number.isFinite(n) && n > 0 ? n : null;
}

function mostrarErro(mensagem) {
    saida.replaceChildren(el("div", "selo erro", mensagem));
    saida.focus();
}

function lista(titulo, itens) {
    const bloco = el("div", "bloco");
    bloco.append(el("h3", null, titulo));
    const ul = el("ul");
    itens.forEach((t) => ul.append(el("li", null, t)));
    bloco.append(ul);
    return bloco;
}

function renderizar(r) {
    const partes = [];
    partes.push(el("div", `selo ${r.status}`, `${ROTULO_STATUS[r.status]}: ${r.tipo_nome}`));
    partes.push(el("p", null, TEXTO_ACAO[r.acao]));

    r.notas.forEach((n) => partes.push(el("p", "nota", n)));

    const tabela = el("table");
    const cab = el("tr");
    ["Métrica", "Medido", "Meta", "% da meta"].forEach((t) => {
        const th = el("th", null, t);
        th.scope = "col";
        cab.append(th);
    });
    const cabecalho = el("thead");
    cabecalho.append(cab);
    tabela.append(cabecalho);
    const corpo = el("tbody");
    r.achados.forEach((a) => {
        const tr = el("tr");
        [a.metrica, `${a.medido} MB/s`, `${a.meta} MB/s`, `${a.percentual}% (${ROTULO_STATUS[a.status]})`]
            .forEach((t) => tr.append(el("td", null, t)));
        corpo.append(tr);
    });
    tabela.append(corpo);
    const rolagem = el("div", "tabela-rolagem");
    rolagem.append(tabela);
    partes.push(rolagem);

    if (r.causas_provaveis.length) partes.push(lista("Causas prováveis", r.causas_provaveis));
    if (r.perguntas_agente.length) {
        partes.push(lista("O agente do IPA vai perguntar", r.perguntas_agente));
    }

    saida.replaceChildren(...partes);
    saida.focus();
}

form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const dados = new FormData(form);

    const medicoes = {};
    METRICAS.forEach((chave) => {
        const n = numero(dados.get(chave));
        if (n !== null) medicoes[chave] = n;
    });
    if (Object.keys(medicoes).length === 0) {
        mostrarErro("Preencha pelo menos uma velocidade medida (maior que zero).");
        return;
    }

    const corpo = { tipo: dados.get("tipo"), medicoes };
    const anunciada = numero(dados.get("velocidade_anunciada"));
    if (anunciada !== null) corpo.velocidade_anunciada = anunciada;
    if (dados.get("estado_smart")) corpo.estado_smart = dados.get("estado_smart");

    botao.disabled = true;
    try {
        let resposta;
        try {
            resposta = await fetch(API_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(corpo),
            });
        } catch {
            mostrarErro("Sem conexão com o servidor do IPA.");
            return;
        }

        if (resposta.status === 429) {
            mostrarErro("Muitas tentativas seguidas. Aguarde um instante e tente de novo.");
        } else if (resposta.status === 422) {
            const erro = await resposta.json();
            mostrarErro(typeof erro.detail === "string" ? erro.detail : "Confira os valores informados.");
        } else if (!resposta.ok) {
            mostrarErro("Não foi possível analisar agora. Tente novamente mais tarde.");
        } else {
            try {
                renderizar(await resposta.json());
            } catch (erro) {
                console.error(erro);
                mostrarErro("O servidor respondeu, mas não foi possível exibir o resultado. Veja o console do navegador.");
            }
        }
    } finally {
        botao.disabled = false;
    }
});
