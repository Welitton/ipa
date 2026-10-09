"use strict";

const METRICAS = ["seq_leitura", "seq_escrita", "rnd4k_q32t16", "rnd4k_q1t1"];
const VELOCIDADE_MAX = 20000; // MB/s: rejeita valores absurdos
const ROTULO_STATUS = { ok: "Aprovado", atencao: "Atenção", critico: "Crítico" };
const TEXTO_ACAO = {
    nenhuma: "O disco está com desempenho dentro do esperado.",
    investigar: "O desempenho está abaixo do esperado, mas isso não prova defeito. Vamos investigar a causa antes de pensar em troca.",
    trocar: "O estado de saúde do disco indica problema. Faça backup agora e considere trocar o disco.",
};

const form = document.getElementById("form-disco");
const saida = document.getElementById("resultado");

// Toda saída é montada com textContent (nunca innerHTML), então nada vira HTML.
function el(tag, classe, texto) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto !== undefined) e.textContent = texto;
    return e;
}

function numero(valor) {
    const n = parseFloat(String(valor).replace(",", "."));
    return Number.isFinite(n) && n > 0 && n <= VELOCIDADE_MAX ? n : null;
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
        partes.push(lista("Em breve, o agente do IPA vai perguntar", r.perguntas_agente));
    }

    saida.replaceChildren(...partes);
    saida.focus();
}

form.addEventListener("submit", (evento) => {
    evento.preventDefault();
    const dados = new FormData(form);

    const medicoes = {};
    for (const chave of METRICAS) {
        const bruto = String(dados.get(chave) ?? "").trim();
        if (bruto === "") continue;
        const n = numero(bruto);
        if (n === null) {
            mostrarErro(`Valor inválido em "${chave}". Use um número maior que zero e até ${VELOCIDADE_MAX}.`);
            return;
        }
        medicoes[chave] = n;
    }

    let anunciada = null;
    const brutoAnunciada = String(dados.get("velocidade_anunciada") ?? "").trim();
    if (brutoAnunciada !== "") {
        anunciada = numero(brutoAnunciada);
        if (anunciada === null) {
            mostrarErro(`Velocidade anunciada inválida. Use um número maior que zero e até ${VELOCIDADE_MAX}.`);
            return;
        }
    }

    let resultado;
    try {
        resultado = IpaRegras.analisar(dados.get("tipo"), medicoes, anunciada, dados.get("estado_smart") || null);
    } catch (erro) {
        mostrarErro(erro.message);
        return;
    }

    try {
        renderizar(resultado);
    } catch (erro) {
        console.error(erro);
        mostrarErro("Não foi possível exibir o resultado. Veja o console do navegador.");
    }
});
