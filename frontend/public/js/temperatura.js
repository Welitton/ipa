(function () {
    "use strict";

    const formTemp = document.getElementById("form-temp");
    const saidaTemp = document.getElementById("resultado-temp");
    const formFonte = document.getElementById("form-fonte");
    const saidaFonte = document.getElementById("resultado-fonte");
    if (!formTemp || !saidaTemp || !formFonte || !saidaFonte) return;

    const ROTULO_STATUS = { ok: "Aprovado", atencao: "Atenção", critico: "Crítico" };
    const TITULO_TEMP = { ok: "Temperaturas normais", atencao: "Temperatura em atenção", critico: "Temperatura crítica" };
    const TITULO_FONTE = { ok: "Fonte com folga", atencao: "Fonte no limite", critico: "Fonte insuficiente" };
    const inteiro = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
    const decimal1 = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
    const vazios = new Map([
        [saidaTemp, Array.from(saidaTemp.childNodes, (n) => n.cloneNode(true))],
        [saidaFonte, Array.from(saidaFonte.childNodes, (n) => n.cloneNode(true))],
    ]);

    // Tudo é exibido com textContent (nunca innerHTML).
    function el(tag, classe, texto) {
        const e = document.createElement(tag);
        if (classe) e.className = classe;
        if (texto !== undefined) e.textContent = texto;
        return e;
    }

    // "" -> null (campo vazio); texto inválido -> NaN; senão, o número.
    function ler(valor) {
        const bruto = String(valor ?? "").trim();
        if (bruto === "") return null;
        const n = parseFloat(bruto.replace(",", "."));
        return Number.isFinite(n) ? n : NaN;
    }

    function revelar(saida) {
        saida.focus({ preventScroll: true });
        const painel = saida.closest(".d-instrumento") || saida;
        const reduzir = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const topo = painel.getBoundingClientRect().top;
        if ((topo < 0 || topo > window.innerHeight * 0.55) && typeof painel.scrollIntoView === "function") {
            painel.scrollIntoView({ behavior: reduzir ? "auto" : "smooth", block: "start" });
        }
    }

    function mostrarErro(saida, mensagem, idCampo) {
        saida.replaceChildren(el("p", "d-erro", mensagem));
        if (idCampo) {
            const campo = document.getElementById(idCampo);
            if (campo) {
                campo.setAttribute("aria-invalid", "true");
                campo.focus();
            }
        }
        revelar(saida);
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

    // Régua com zonas: z1 e z2 são posições em % da régua; valor também em %.
    function regua(nome, valorTexto, rotuloAria, status, z1, z2, valorPct, indice, ticks, rodape, invertida) {
        const bloco = el("div", "d-regua");
        bloco.setAttribute("role", "img");
        bloco.setAttribute("aria-label", rotuloAria);
        const cab = el("div", "d-regua-cab");
        cab.append(el("span", "d-regua-nome", nome), el("span", "d-regua-valor", valorTexto));
        const trilho = el("div", invertida ? "d-trilho m-trilho invertido" : "d-trilho m-trilho");
        trilho.style.setProperty("--z1", String(z1));
        trilho.style.setProperty("--z2", String(z2));
        const enchimento = el("div", `d-preench ${status}`);
        enchimento.style.setProperty("--v", String(Math.max(0, Math.min(100, valorPct))));
        enchimento.style.setProperty("--i", String(indice));
        trilho.append(enchimento);
        const marcas = el("div", "m-ticks");
        marcas.setAttribute("aria-hidden", "true");
        ticks.forEach((t) => marcas.append(tick(t[0], t[1])));
        const pe = el("div", "d-regua-rodape");
        pe.append(el("span", status, rodape[0]), el("span", null, rodape[1]));
        bloco.append(cab, trilho, marcas, pe);
        return bloco;
    }

    function montar(saida, resumo, medidas, extra) {
        const grade = el("div", "d-res");
        grade.append(resumo, medidas);
        if (extra && extra.children.length) grade.append(extra);
        saida.replaceChildren(grade);
        revelar(saida);
    }

    function veredito(classeStatus, titulo, subtitulo) {
        const v = el("div", classeStatus ? `d-veredito ${classeStatus}` : "d-veredito");
        v.append(el("span", "d-led"));
        const t = el("div");
        t.append(el("p", "d-estado", titulo));
        if (subtitulo) t.append(el("p", "d-tipo-res", subtitulo));
        v.append(t);
        return v;
    }

    // ---------- temperatura ----------
    function renderizarTemperatura(r) {
        const resumo = el("div", "d-res-resumo");
        resumo.append(veredito(r.status, TITULO_TEMP[r.status], r.nome), el("p", "d-acao-texto d-espaco", r.texto));
        if (r.nota) resumo.append(el("p", "d-nota", r.nota));

        const medidas = el("div", "d-res-medidas");
        const faixa = r.escala_max - r.escala_min;
        const pct = (v) => ((v - r.escala_min) / faixa) * 100;
        r.medidas.forEach((m, i) => {
            medidas.append(regua(
                m.rotulo, `${decimal1.format(m.valor)} °C`,
                `${r.nome}, ${m.rotulo.toLowerCase()}: ${decimal1.format(m.valor)} graus, ${ROTULO_STATUS[m.status]}`,
                m.status, pct(m.limite_ok), pct(m.limite_atencao), pct(m.valor), i,
                [[pct(m.limite_ok), String(m.limite_ok)], [pct(m.limite_atencao), String(m.limite_atencao)]],
                [`${ROTULO_STATUS[m.status]}`, `normal até ${m.limite_ok} °C, atenção até ${m.limite_atencao} °C`],
                true
            ));
        });

        const extra = el("div", "d-res-extra");
        if (r.causas.length) extra.append(lista("Causas prováveis", r.causas, false));
        if (r.passos.length) extra.append(lista("O que fazer, passo a passo", r.passos, true));
        montar(saidaTemp, resumo, medidas, extra);
    }

    formTemp.addEventListener("input", (e) => {
        if (e.target.hasAttribute && e.target.hasAttribute("aria-invalid")) e.target.removeAttribute("aria-invalid");
    });
    formTemp.addEventListener("reset", () => {
        formTemp.querySelectorAll("[aria-invalid]").forEach((c) => c.removeAttribute("aria-invalid"));
        saidaTemp.replaceChildren(...vazios.get(saidaTemp).map((n) => n.cloneNode(true)));
    });
    formTemp.addEventListener("submit", (evento) => {
        evento.preventDefault();
        formTemp.querySelectorAll("[aria-invalid]").forEach((c) => c.removeAttribute("aria-invalid"));
        const dados = new FormData(formTemp);
        const repouso = ler(dados.get("t_repouso"));
        const carga = ler(dados.get("t_carga"));
        if (Number.isNaN(repouso)) return mostrarErro(saidaTemp, "A temperatura em repouso não é um número válido.", "t_repouso");
        if (Number.isNaN(carga)) return mostrarErro(saidaTemp, "A temperatura sob carga não é um número válido.", "t_carga");
        let resultado;
        try {
            resultado = IpaTermica.analisarTemperatura(dados.get("componente"), repouso, carga);
        } catch (erro) {
            return mostrarErro(saidaTemp, erro.message, repouso === null ? "t_carga" : "t_repouso");
        }
        try {
            renderizarTemperatura(resultado);
        } catch (erro) {
            console.error(erro);
            mostrarErro(saidaTemp, "Não foi possível exibir o resultado. Veja o console do navegador.");
        }
    });

    // ---------- fonte ----------
    function renderizarFonte(r) {
        const resumo = el("div", "d-res-resumo");
        resumo.append(veredito(
            r.status,
            r.status ? TITULO_FONTE[r.status] : "Estimativa de consumo",
            r.fonte ? `Fonte atual: ${inteiro.format(r.fonte)} W` : null
        ));
        resumo.append(el("p", "d-acao-texto d-espaco", r.texto || "Informe a potência da fonte atual para saber se ela aguenta esse conjunto."));

        const medidas = el("div", "d-res-medidas");
        const leituras = el("div", "m-leituras");
        [["Consumo estimado", r.estimado], ["Fonte recomendada", r.recomendada]].forEach((par) => {
            const caixa = el("div", "m-leitura");
            caixa.append(el("span", null, par[0]));
            const forte = el("strong", null, inteiro.format(par[1]));
            forte.append(el("small", null, "W"));
            caixa.append(forte);
            leituras.append(caixa);
        });
        medidas.append(leituras);
        if (r.carga_percentual !== null) {
            const ESCALA = 120;
            const z1 = (65 / ESCALA) * 100;
            const z2 = (85 / ESCALA) * 100;
            const caixa = el("div", "d-reguas");
            caixa.append(regua(
                "Carga na fonte atual", `${decimal1.format(r.carga_percentual)}%`,
                `Carga na fonte atual: ${decimal1.format(r.carga_percentual)} por cento, ${ROTULO_STATUS[r.status]}`,
                r.status, z1, z2, (Math.min(r.carga_percentual, ESCALA) / ESCALA) * 100, 0,
                [[z1, "65%"], [z2, "85%"]],
                [ROTULO_STATUS[r.status], `${inteiro.format(r.estimado)} W de ${inteiro.format(r.fonte)} W`],
                true
            ));
            medidas.append(caixa);
        }

        const extra = el("div", "d-res-extra");
        const notas = el("div", "d-bloco");
        notas.append(el("h4", null, "Como ler este resultado"));
        const ul = el("ul");
        r.notas.forEach((t) => ul.append(el("li", null, t)));
        notas.append(ul);
        extra.append(notas);
        montar(saidaFonte, resumo, medidas, extra);
    }

    formFonte.addEventListener("input", (e) => {
        if (e.target.hasAttribute && e.target.hasAttribute("aria-invalid")) e.target.removeAttribute("aria-invalid");
    });
    formFonte.addEventListener("reset", () => {
        formFonte.querySelectorAll("[aria-invalid]").forEach((c) => c.removeAttribute("aria-invalid"));
        saidaFonte.replaceChildren(...vazios.get(saidaFonte).map((n) => n.cloneNode(true)));
    });
    formFonte.addEventListener("submit", (evento) => {
        evento.preventDefault();
        formFonte.querySelectorAll("[aria-invalid]").forEach((c) => c.removeAttribute("aria-invalid"));
        const dados = new FormData(formFonte);
        const cpu = ler(dados.get("cpu_w"));
        const gpu = ler(dados.get("gpu_w"));
        const fonte = ler(dados.get("fonte_w"));
        if (cpu === null || Number.isNaN(cpu)) return mostrarErro(saidaFonte, "Informe o consumo do processador em watts.", "cpu_w");
        if (gpu === null || Number.isNaN(gpu)) return mostrarErro(saidaFonte, "Informe o consumo da placa de vídeo em watts (0 se usa vídeo integrado).", "gpu_w");
        if (Number.isNaN(fonte)) return mostrarErro(saidaFonte, "A potência da fonte atual não é um número válido.", "fonte_w");
        let resultado;
        try {
            resultado = IpaTermica.calcularFonte(cpu, gpu, fonte);
        } catch (erro) {
            const campo = /processador/.test(erro.message) ? "cpu_w" : /placa de v/.test(erro.message) ? "gpu_w" : "fonte_w";
            return mostrarErro(saidaFonte, erro.message, campo);
        }
        try {
            renderizarFonte(resultado);
        } catch (erro) {
            console.error(erro);
            mostrarErro(saidaFonte, "Não foi possível exibir o resultado. Veja o console do navegador.");
        }
    });
})();
