(function () {
    "use strict";

    const form = document.getElementById("form-ram");
    const saida = document.getElementById("resultado");
    if (!form || !saida) return;

    const ROTULO_STATUS = { ok: "Aprovado", atencao: "Atenção", critico: "Crítico" };
    const numero1 = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
    const numero2 = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
    const estadoVazio = Array.from(saida.childNodes, (n) => n.cloneNode(true));

    // Tudo é exibido com textContent (nunca innerHTML).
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

    function revelar() {
        saida.focus({ preventScroll: true });
        const painel = saida.closest(".d-instrumento") || saida;
        const reduzir = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const topo = painel.getBoundingClientRect().top;
        if ((topo < 0 || topo > window.innerHeight * 0.55) && typeof painel.scrollIntoView === "function") {
            painel.scrollIntoView({ behavior: reduzir ? "auto" : "smooth", block: "start" });
        }
    }

    function mostrarErro(mensagem, idCampo) {
        saida.replaceChildren(el("p", "d-erro", mensagem));
        if (idCampo) {
            const campo = document.getElementById(idCampo);
            if (campo) {
                campo.setAttribute("aria-invalid", "true");
                campo.focus();
            }
        }
        revelar();
    }

    function lista(titulo, itens, ordenado) {
        const bloco = el("div", "d-bloco");
        bloco.append(el("h4", null, titulo));
        const ul = el(ordenado ? "ol" : "ul", ordenado ? "m-passos" : null);
        itens.forEach((t) => ul.append(el("li", null, t)));
        bloco.append(ul);
        return bloco;
    }

    function tick(percentual, texto) {
        const t = el("span", "m-tick", texto);
        t.style.setProperty("--p", String(percentual));
        return t;
    }

    function renderizar(r) {
        const resumo = el("div", "d-res-resumo");
        const veredito = el("div", `d-veredito ${r.status}`);
        veredito.append(el("span", "d-led"));
        const texto = el("div");
        texto.append(el("p", "d-estado", r.titulo));
        texto.append(el("p", "d-tipo-res", `${numero2.format(r.instalado)} GB instalados, ${numero2.format(r.utilizavel)} GB utilizáveis`));
        veredito.append(texto);
        resumo.append(veredito, el("p", "d-acao-texto d-espaco", r.explicacao));

        const medidas = el("div", "d-res-medidas");
        const regua = el("div", "d-regua");
        regua.setAttribute("role", "img");
        regua.setAttribute(
            "aria-label",
            `Memória utilizável: ${numero2.format(r.utilizavel)} de ${numero2.format(r.instalado)} GB, ${numero1.format(r.percentual)}% da instalada, ${ROTULO_STATUS[r.status]}`
        );
        const cab = el("div", "d-regua-cab");
        cab.append(el("span", "d-regua-nome", "Memória utilizável"));
        cab.append(el("span", "d-regua-valor", `${numero2.format(r.utilizavel)} de ${numero2.format(r.instalado)} GB`));
        const trilho = el("div", "d-trilho m-trilho");
        trilho.style.setProperty("--z1", "80");
        trilho.style.setProperty("--z2", "95");
        const enchimento = el("div", `d-preench ${r.status}`);
        enchimento.style.setProperty("--v", String(Math.min(100, r.percentual)));
        enchimento.style.setProperty("--i", "0");
        trilho.append(enchimento);
        const ticks = el("div", "m-ticks");
        ticks.setAttribute("aria-hidden", "true");
        ticks.append(tick(80, "80%"), tick(95, "95%"));
        const rodape = el("div", "d-regua-rodape");
        rodape.append(
            el("span", r.status, `${numero1.format(r.percentual)}% da instalada (${ROTULO_STATUS[r.status]})`),
            el("span", null, r.perdido > 0 ? `faltam ${numero2.format(r.perdido)} GB` : "nada faltando")
        );
        regua.append(cab, trilho, ticks, rodape);
        medidas.append(regua);

        const extra = el("div", "d-res-extra");
        if (r.causas.length) extra.append(lista("Causas prováveis", r.causas, false));
        if (r.passos.length) extra.append(lista("O que fazer, passo a passo", r.passos, true));

        const grade = el("div", "d-res");
        grade.append(resumo, medidas);
        if (extra.children.length) grade.append(extra);
        saida.replaceChildren(grade);
        revelar();
    }

    form.addEventListener("input", (e) => {
        if (e.target.hasAttribute && e.target.hasAttribute("aria-invalid")) e.target.removeAttribute("aria-invalid");
    });

    form.addEventListener("reset", () => {
        form.querySelectorAll("[aria-invalid]").forEach((c) => c.removeAttribute("aria-invalid"));
        saida.replaceChildren(...estadoVazio.map((n) => n.cloneNode(true)));
    });

    form.addEventListener("submit", (evento) => {
        evento.preventDefault();
        form.querySelectorAll("[aria-invalid]").forEach((c) => c.removeAttribute("aria-invalid"));
        const dados = new FormData(form);

        const pentes = parseInt(dados.get("pentes"), 10);
        const gb = numero(dados.get("gb_pente"));
        if (gb === null) {
            mostrarErro("Informe a capacidade de cada pente em GB (número maior que zero).", "gb_pente");
            return;
        }
        const utilizavel = numero(dados.get("utilizavel"));
        if (utilizavel === null) {
            mostrarErro("Informe a memória utilizável mostrada pelo Windows, em GB.", "utilizavel");
            return;
        }
        const sistema = dados.get("sistema");
        const video = dados.get("video");

        let resultado;
        try {
            resultado = IpaRam.analisarCapacidade(
                pentes, gb, utilizavel,
                sistema === "64" ? true : sistema === "32" ? false : null,
                video === "sim" ? true : video === "nao" ? false : null
            );
        } catch (erro) {
            mostrarErro(erro.message, "utilizavel");
            return;
        }
        try {
            renderizar(resultado);
        } catch (erro) {
            console.error(erro);
            mostrarErro("Não foi possível exibir o resultado. Veja o console do navegador.");
        }
    });
})();
