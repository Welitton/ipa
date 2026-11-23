(function () {
    "use strict";

    // Guia de problemas alimentado pelo catálogo (data/solucoes.json).
    // A página define: <section id="guia" data-modulo="ram"> com #busca, #lista-guia, #sem-resultados e #detalhe.
    const secao = document.getElementById("guia");
    if (!secao) return;

    const URL_CATALOGO = "data/solucoes.json";
    const MODULO = secao.dataset.modulo;
    // Links vêm DESTA tabela fixa, nunca do catálogo, para o JSON não conseguir apontar para fora.
    const FERRAMENTAS = {
        disco: { rotulo: "Testar o disco no IPA", href: "disco.html" },
        bsod: { rotulo: "Guia de tela azul", href: "bsod.html" },
        ram: { rotulo: "Guia de memória RAM", href: "ram.html" },
        temperatura: { rotulo: "Temperatura e energia", href: "temperatura.html" },
    };

    const campoBusca = document.getElementById("busca");
    const listaEl = document.getElementById("lista-guia");
    const vazioEl = document.getElementById("sem-resultados");
    const detalheEl = document.getElementById("detalhe");

    let itens = [];
    let selecionadoId = null;

    // Tudo é exibido com textContent (nunca innerHTML): nada do catálogo vira HTML.
    function el(tag, classe, texto) {
        const e = document.createElement(tag);
        if (classe) e.className = classe;
        if (texto !== undefined) e.textContent = texto;
        return e;
    }

    function semAcento(s) {
        return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    }

    function textos(valor) {
        return Array.isArray(valor) ? valor.filter((v) => typeof v === "string") : [];
    }

    function normalizar(bruto) {
        const item = {
            id: String(bruto.id),
            titulo: String(bruto.titulo),
            grupo: typeof bruto.grupo === "string" ? bruto.grupo : "",
            problema: typeof bruto.problema === "string" ? bruto.problema : "",
            sintomas: textos(bruto.sintomas),
            causas: textos(bruto.causas),
            passos: textos(bruto.passos),
            aviso: typeof bruto.aviso === "string" ? bruto.aviso : "",
            relacionados: textos(bruto.relacionados).filter((r) => Object.hasOwn(FERRAMENTAS, r) && r !== MODULO),
        };
        item.busca = semAcento([item.titulo, item.grupo, item.problema, item.sintomas.join(" ")].join(" "));
        return item;
    }

    function filtrar() {
        const palavras = semAcento(campoBusca.value.trim()).split(/\s+/).filter(Boolean);
        if (palavras.length === 0) return itens;
        return itens.filter((i) => palavras.every((p) => i.busca.includes(p)));
    }

    function renderizarLista() {
        const visiveis = filtrar();
        listaEl.replaceChildren();
        visiveis.forEach((item) => {
            const li = el("li");
            const botao = el("button", "m-item");
            botao.type = "button";
            botao.append(el("span", "m-item-titulo", item.titulo));
            if (item.grupo) botao.append(el("small", null, item.grupo));
            if (item.id === selecionadoId) botao.setAttribute("aria-current", "true");
            botao.addEventListener("click", () => selecionar(item.id, true));
            li.append(botao);
            listaEl.append(li);
        });
        vazioEl.hidden = visiveis.length > 0;
        if (visiveis.length === 0) vazioEl.textContent = "Nenhum resultado. Tente outras palavras, como o sintoma que você está vendo.";
    }

    function bloco(titulo, linhas, ordenado) {
        const div = el("div", "d-bloco");
        div.append(el("h4", null, titulo));
        const lista = el(ordenado ? "ol" : "ul", ordenado ? "m-passos" : null);
        linhas.forEach((t) => lista.append(el("li", null, t)));
        div.append(lista);
        return div;
    }

    function renderizarDetalhe(item) {
        const partes = [];
        if (item.grupo) partes.push(el("p", "m-grupo", item.grupo));
        partes.push(el("h3", null, item.titulo));
        if (item.problema) partes.push(el("p", "m-problema", item.problema));
        if (item.aviso) partes.push(el("p", "m-aviso", item.aviso));
        if (item.sintomas.length) partes.push(bloco("O que você costuma ver", item.sintomas, false));
        if (item.causas.length) partes.push(bloco("Causas prováveis", item.causas, false));
        if (item.passos.length) partes.push(bloco("O que fazer, passo a passo", item.passos, true));
        if (item.relacionados.length) {
            const div = el("div", "d-bloco");
            div.append(el("h4", null, "Veja também"));
            item.relacionados.forEach((chave) => {
                const link = el("a", "m-link", FERRAMENTAS[chave].rotulo);
                link.href = FERRAMENTAS[chave].href;
                div.append(link);
            });
            partes.push(div);
        }
        detalheEl.replaceChildren(...partes);
    }

    function selecionar(id, vindoDoUsuario) {
        const item = itens.find((i) => i.id === id);
        if (!item) return;
        selecionadoId = id;
        renderizarDetalhe(item);
        renderizarLista();
        history.replaceState(null, "", `#${id}`);
        if (vindoDoUsuario) {
            detalheEl.focus({ preventScroll: true });
            const reduzir = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
            const estreita = typeof window.matchMedia === "function" && window.matchMedia("(max-width: 899px)").matches;
            if (estreita && typeof detalheEl.scrollIntoView === "function") {
                detalheEl.scrollIntoView({ behavior: reduzir ? "auto" : "smooth", block: "start" });
            }
        }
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
            itens = dados.solucoes.filter((s) => s && s.modulo === MODULO && s.id && s.titulo).map(normalizar);
        } catch (erro) {
            console.error(erro);
            vazioEl.hidden = false;
            vazioEl.textContent = "Não foi possível carregar o guia agora. Tente novamente mais tarde.";
            return;
        }
        renderizarLista();
        selecionarPeloHash();
    }

    campoBusca.addEventListener("input", renderizarLista);
    window.addEventListener("hashchange", selecionarPeloHash);
    carregar();
})();
