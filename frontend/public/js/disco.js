"use strict";

const METRICAS = ["seq_leitura", "seq_escrita", "rnd4k_q32t16", "rnd4k_q1t1"];
const NOMES_CAMPO = {
    seq_leitura: "Leitura sequencial",
    seq_escrita: "Escrita sequencial",
    rnd4k_q32t16: "Aleatória, fila alta",
    rnd4k_q1t1: "Aleatória, fila 1",
};
const VELOCIDADE_MAX = 20000; // MB/s: rejeita valores absurdos
const ESCALA_MAX = 120;       // a régua vai de 0 a 120% da meta
const ROTULO_STATUS = { ok: "Aprovado", atencao: "Atenção", critico: "Crítico" };
const ROTULO_DESEMPENHO = { ok: "Desempenho aprovado", atencao: "Desempenho em atenção", critico: "Desempenho crítico" };
const ROTULO_SMART = { ok: "Bom", atencao: "Cuidado", critico: "Ruim" };
const ROTULO_ACAO = { nenhuma: "Tudo certo", investigar: "Investigar", trocar: "Trocar" };
const TEXTO_ACAO = {
    nenhuma: "O disco está com desempenho dentro do esperado.",
    investigar: "O desempenho está abaixo do esperado, mas isso não prova defeito. Vamos investigar a causa antes de pensar em troca.",
    trocar: "O estado de saúde do disco indica problema. Faça backup agora e considere trocar o disco.",
};

const numero2 = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const numero1 = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

const form = document.getElementById("form-disco");
const saida = document.getElementById("resultado");
const estadoVazio = Array.from(saida.childNodes, (n) => n.cloneNode(true)); // guarda o estado inicial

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

function revelar() {
    saida.focus({ preventScroll: true });
    const painel = saida.closest(".d-instrumento") || saida;
    const reduzir = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const topo = painel.getBoundingClientRect().top;
    const foraDaVista = topo < 0 || topo > window.innerHeight * 0.55;
    if (foraDaVista && typeof painel.scrollIntoView === "function") {
        painel.scrollIntoView({ behavior: reduzir ? "auto" : "smooth", block: "start" });
    }
}

function mostrarErro(mensagem) {
    saida.replaceChildren(el("p", "d-erro", mensagem));
    revelar();
}

function marcarInvalido(id) {
    const campo = document.getElementById(id);
    if (campo) {
        campo.setAttribute("aria-invalid", "true");
        campo.focus();
    }
}

function veredito(r) {
    const bloco = el("div", `d-veredito ${r.status}`);
    bloco.append(el("span", "d-led"));
    const texto = el("div");
    texto.append(el("p", "d-estado", ROTULO_DESEMPENHO[r.status]));
    texto.append(el("p", "d-tipo-res", r.tipo_inferido ? `${r.tipo_nome} (estimado pela velocidade)` : r.tipo_nome));
    if (r.status_smart) {
        texto.append(el("p", `d-tipo-res d-saude ${r.status_smart}`, `Estado de saúde: ${ROTULO_SMART[r.status_smart]}`));
    }
    bloco.append(texto);
    return bloco;
}

function escada(acao) {
    const lista = el("ol", `d-escada acao-${acao}`);
    lista.setAttribute("aria-label", "Ação recomendada");
    Object.keys(ROTULO_ACAO).forEach((chave) => {
        const item = el("li", null, ROTULO_ACAO[chave]);
        if (chave === acao) item.setAttribute("aria-current", "true");
        lista.append(item);
    });
    return lista;
}

function escala() {
    const barra = el("div", "d-escala");
    barra.setAttribute("aria-hidden", "true");
    barra.append(el("span", "e70", "70%"), el("span", "e85", "85%"), el("span", "e100", "meta"));
    return barra;
}

function regua(a, indice) {
    const bloco = el("div", "d-regua");
    bloco.setAttribute("role", "img");
    bloco.setAttribute(
        "aria-label",
        `${a.metrica}: ${numero2.format(a.medido)} MB/s, ${numero1.format(a.percentual)}% da meta de ${numero2.format(a.meta)} MB/s, ${ROTULO_STATUS[a.status]}`
    );

    const cab = el("div", "d-regua-cab");
    cab.append(el("span", "d-regua-nome", a.metrica));
    cab.append(el("span", "d-regua-valor", `${numero2.format(a.medido)} MB/s`));

    const trilho = el("div", "d-trilho");
    const enchimento = el("div", `d-preench ${a.status}`);
    enchimento.style.setProperty("--v", String((Math.min(a.percentual, ESCALA_MAX) / ESCALA_MAX) * 100));
    enchimento.style.setProperty("--i", String(indice));
    trilho.append(enchimento, el("div", "d-marca-meta"));

    const rodape = el("div", "d-regua-rodape");
    rodape.append(
        el("span", a.status, `${numero1.format(a.percentual)}% da meta (${ROTULO_STATUS[a.status]})`),
        el("span", null, `meta ${numero2.format(a.meta)} MB/s`)
    );

    bloco.append(cab, trilho, rodape);
    return bloco;
}

function lista(titulo, itens) {
    const bloco = el("div", "d-bloco");
    bloco.append(el("h3", null, titulo));
    const ul = el("ul");
    itens.forEach((t) => ul.append(el("li", null, t)));
    bloco.append(ul);
    return bloco;
}

function renderizar(r) {
    const resumo = el("div", "d-res-resumo");
    resumo.append(
        veredito(r),
        el("p", "d-legenda", "Ação recomendada"),
        escada(r.acao),
        el("p", "d-acao-texto", TEXTO_ACAO[r.acao])
    );
    r.notas.forEach((n) => resumo.append(el("p", "d-nota", n)));

    const medidas = el("div", "d-reguas d-res-medidas");
    medidas.append(escala());
    r.achados.forEach((a, i) => medidas.append(regua(a, i)));

    const extra = el("div", "d-res-extra");
    if (r.causas_provaveis.length) extra.append(lista("Causas prováveis", r.causas_provaveis));
    if (r.perguntas_agente.length) {
        extra.append(lista("Em breve, o agente do IPA vai perguntar", r.perguntas_agente));
    }

    const grade = el("div", "d-res");
    grade.append(resumo, medidas);
    if (extra.children.length) grade.append(extra);

    saida.replaceChildren(grade);
    revelar();
}

function limparInvalidos() {
    form.querySelectorAll("[aria-invalid]").forEach((c) => c.removeAttribute("aria-invalid"));
}

form.addEventListener("input", (evento) => {
    if (evento.target.hasAttribute && evento.target.hasAttribute("aria-invalid")) {
        evento.target.removeAttribute("aria-invalid");
    }
});

form.addEventListener("reset", () => {
    limparInvalidos();
    saida.replaceChildren(...estadoVazio.map((n) => n.cloneNode(true)));
});

form.addEventListener("submit", (evento) => {
    evento.preventDefault();
    limparInvalidos();
    const dados = new FormData(form);

    const medicoes = {};
    for (const chave of METRICAS) {
        const bruto = String(dados.get(chave) ?? "").trim();
        if (bruto === "") continue;
        const n = numero(bruto);
        if (n === null) {
            mostrarErro(`Verifique "${NOMES_CAMPO[chave]}": use um número maior que zero e até ${VELOCIDADE_MAX}.`);
            marcarInvalido(chave);
            return;
        }
        medicoes[chave] = n;
    }

    let anunciada = null;
    const brutoAnunciada = String(dados.get("velocidade_anunciada") ?? "").trim();
    if (brutoAnunciada !== "") {
        anunciada = numero(brutoAnunciada);
        if (anunciada === null) {
            const detalhes = document.querySelector(".d-avancado");
            if (detalhes) detalhes.open = true;
            mostrarErro(`Verifique a velocidade anunciada: use um número maior que zero e até ${VELOCIDADE_MAX}.`);
            marcarInvalido("velocidade_anunciada");
            return;
        }
    }

    let resultado;
    try {
        resultado = IpaRegras.analisar(dados.get("tipo"), medicoes, anunciada, dados.get("estado_smart") || null);
    } catch (erro) {
        mostrarErro(erro.message);
        marcarInvalido("seq_leitura");
        return;
    }

    try {
        renderizar(resultado);
    } catch (erro) {
        console.error(erro);
        mostrarErro("Não foi possível exibir o resultado. Veja o console do navegador.");
    }
});
