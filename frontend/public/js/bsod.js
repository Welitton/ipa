"use strict";

const URL_CATALOGO = "data/solucoes.json";
const MODULO = "bsod";
const ID_GERAL = "bsod-ao-iniciar";
// Links vêm DESTA tabela fixa, nunca do catálogo, para o JSON não conseguir apontar para fora.
const FERRAMENTAS = {
    disco: { rotulo: "Testar o disco no IPA", href: "disco.html" },
};

const campoBusca = document.getElementById("busca");
const listaEl = document.getElementById("lista-codigos");
const detalheEl = document.getElementById("detalhe");
const vazioEl = document.getElementById("sem-resultados");

let itens = [];
let selecionadoId = null;

// Toda saída é montada com textContent (nunca innerHTML), então nada do catálogo vira HTML.
function el(tag, classe, texto) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto !== undefined) e.textContent = texto;
    return e;
}

function semAcento(s) {
    return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function hexCurto(s) {
    return String(s).toLowerCase().replace(/^0x0*/, "0x");
}

function textos(valor) {
    return Array.isArray(valor) ? valor.filter((v) => typeof v === "string") : [];
}

function normalizar(bruto) {
    const codigo = typeof bruto.codigo === "string" ? bruto.codigo : null;
    const item = {
        id: String(bruto.id),
        titulo: String(bruto.titulo),
        codigo,
        problema: typeof bruto.problema === "string" ? bruto.problema : "",
        sintomas: textos(bruto.sintomas),
        causas: textos(bruto.causas),
        passos: textos(bruto.passos),
        relacionados: textos(bruto.relacionados).filter((r) => Object.hasOwn(FERRAMENTAS, r)),
    };
    item.busca = semAcento([item.titulo, codigo ?? "", codigo ? hexCurto(codigo) : "", item.problema].join(" "));
    return item;
}

function filtrar() {
    const q = semAcento(campoBusca.value.trim());
    if (q === "") return itens;
    const alvoHex = /^0x[0-9a-f]+$/.test(q) ? hexCurto(q) : q;
    return itens.filter((i) => i.busca.includes(q) || i.busca.includes(alvoHex));
}

function renderizarLista() {
    const visiveis = filtrar();
    listaEl.replaceChildren();
    visiveis.forEach((item) => {
        const li = el("li");
        const botao = el("button", "item-codigo");
        botao.type = "button";
        botao.append(el("span", null, item.titulo));
        if (item.codigo) botao.append(el("small", null, item.codigo));
        if (item.id === selecionadoId) botao.setAttribute("aria-current", "true");
        botao.addEventListener("click", () => selecionar(item.id, true));
        li.append(botao);
        listaEl.append(li);
    });
    vazioEl.hidden = visiveis.length > 0;
    if (visiveis.length === 0) {
        vazioEl.textContent = "Nenhum resultado. Tente outro termo ou escolha \"Tela azul ao iniciar (código desconhecido)\".";
    }
}

function bloco(titulo, itensTexto, ordenado) {
    const div = el("div", "bloco");
    div.append(el("h3", null, titulo));
    const lista = el(ordenado ? "ol" : "ul");
    itensTexto.forEach((t) => lista.append(el("li", null, t)));
    div.append(lista);
    return div;
}

function renderizarDetalhe(item) {
    const partes = [];
    partes.push(el("h2", null, item.codigo ? `${item.titulo} (${item.codigo})` : item.titulo));
    if (item.problema) partes.push(el("p", null, item.problema));
    if (item.sintomas.length) partes.push(bloco("O que você costuma ver", item.sintomas, false));
    if (item.causas.length) partes.push(bloco("Causas prováveis", item.causas, false));
    if (item.passos.length) partes.push(bloco("O que fazer, passo a passo", item.passos, true));

    if (item.relacionados.length) {
        const div = el("div", "bloco");
        div.append(el("h3", null, "Ferramentas do IPA para este caso"));
        item.relacionados.forEach((chave) => {
            const link = el("a", "link-ferramenta", FERRAMENTAS[chave].rotulo);
            link.href = FERRAMENTAS[chave].href;
            div.append(link);
        });
        partes.push(div);
    }
    partes.push(el("p", "aviso", "Faça backup dos seus arquivos antes de reinstalar o Windows ou mexer em partições."));
    detalheEl.replaceChildren(...partes);
}

function selecionar(id, vindoDoUsuario) {
    const item = itens.find((i) => i.id === id);
    if (!item) return;
    selecionadoId = id;
    renderizarDetalhe(item);
    renderizarLista();
    history.replaceState(null, "", `#${id}`);
    if (vindoDoUsuario) detalheEl.focus();
}

function selecionarPeloHash() {
    let id = "";
    try {
        id = decodeURIComponent(location.hash.slice(1));
    } catch {
        return;
    }
    if (itens.some((i) => i.id === id)) selecionar(id, false);
}

async function obterCatalogo() {
    if (window.IPA_CATALOGO) return window.IPA_CATALOGO; // cópia local (data/solucoes.js): permite abrir sem servidor
    const resposta = await fetch(URL_CATALOGO);
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    return resposta.json();
}

async function carregar() {
    try {
        const dados = await obterCatalogo();
        if (!dados || !Array.isArray(dados.solucoes)) throw new Error("catálogo inválido");
        itens = dados.solucoes
            .filter((s) => s && s.modulo === MODULO && s.id && s.titulo)
            .map(normalizar)
            .sort((a, b) => (a.id === ID_GERAL ? -1 : b.id === ID_GERAL ? 1 : a.titulo.localeCompare(b.titulo)));
    } catch (erro) {
        console.error(erro);
        vazioEl.hidden = false;
        vazioEl.textContent = "Não foi possível carregar o catálogo agora. Tente novamente mais tarde.";
        return;
    }
    renderizarLista();
    selecionarPeloHash();
}

campoBusca.addEventListener("input", renderizarLista);
window.addEventListener("hashchange", selecionarPeloHash);
carregar();
