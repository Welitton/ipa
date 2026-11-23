(function () {
    "use strict";

    // Interface do assistente simulado. O motor (agente-motor.js) é puro; aqui só há DOM.
    const conversa = document.getElementById("conversa");
    const sugestoes = document.getElementById("sugestoes");
    const form = document.getElementById("form-chat");
    const campo = document.getElementById("mensagem");
    const botao = document.getElementById("enviar");
    const rastroEl = document.getElementById("rastro");
    const alternar = document.getElementById("mostrar-rastro");
    if (!conversa || !form || !rastroEl) return;

    const reduzir = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const BOAS_VINDAS = "Olá! Sou o assistente do IPA, uma simulação baseada em regras (sem IA generativa). Descreva o problema do seu computador, um código de tela azul ou números como temperatura, memória, consumo e velocidade do disco.";
    const estadoVazioRastro = Array.from(rastroEl.childNodes, (n) => n.cloneNode(true));

    let agente = null;
    let estado = null;
    let transcricao = [];
    let ultimoRastro = null;

    // Tudo é exibido com textContent (nunca innerHTML).
    function el(tag, classe, texto) {
        const e = document.createElement(tag);
        if (classe) e.className = classe;
        if (texto !== undefined) e.textContent = texto;
        return e;
    }

    function linkSeguro(href) {
        return /^[a-z]+\.html(#[a-z0-9-]+)?$/.test(href);
    }

    function adicionar(papel, texto, links) {
        const caixa = el("div", `c-msg ${papel}`);
        texto.split("\n").forEach((linha) => caixa.append(el("p", null, linha)));
        const validos = (links || []).filter((l) => linkSeguro(l.href));
        if (validos.length) {
            const area = el("div", "c-links");
            validos.forEach((l) => {
                const a = el("a", "c-link", l.rotulo);
                a.href = l.href;
                area.append(a);
            });
            caixa.append(area);
        }
        conversa.append(caixa);
        caixa.scrollIntoView && caixa.scrollIntoView({ block: "nearest" });
        return caixa;
    }

    function digitando() {
        const caixa = el("div", "c-msg agente c-digitando");
        caixa.setAttribute("aria-label", "O assistente está respondendo");
        caixa.append(el("span"), el("span"), el("span"));
        conversa.append(caixa);
        return caixa;
    }

    // ---------- painel de raciocínio ----------
    function secao(titulo, ...filhos) {
        const s = el("div", "c-rastro-sec");
        s.append(el("h4", null, titulo), ...filhos);
        return s;
    }

    function resumo(valor) {
        const texto = JSON.stringify(valor, (chave, v) => (chave === "texto" || chave === "posicao" ? undefined : v));
        return texto.length > 170 ? texto.slice(0, 167) + "..." : texto;
    }

    function mostrarRastro(r) {
        const t = r.rastro;
        ultimoRastro = r;

        const radicais = el("p", "c-chips");
        (t.radicais.length ? t.radicais : ["(nenhum)"]).forEach((x) => radicais.append(el("span", "c-chip", x)));
        const entidades = Object.keys(t.entidades);
        const entendimento = secao(
            "1. Entendimento",
            el("p", null, `Intenção reconhecida: ${t.intencao || "-"}`),
            el("p", "c-rotulo-pequeno", "Radicais extraídos"),
            radicais,
            el("p", "c-mono", entidades.length ? entidades.map((k) => `${k}: ${resumo(t.entidades[k])}`).join("\n") : "Nenhum número ou código reconhecido.")
        );

        let busca;
        if (t.candidatos.length) {
            const maximo = Math.max(...t.candidatos.map((c) => c.score));
            const lista = el("ul", "c-candidatos");
            t.candidatos.forEach((c) => {
                const li = el("li");
                li.append(el("span", null, c.titulo), el("span", "c-mono", c.score >= 99 ? "código exato" : `pontuação ${c.score}`));
                const barra = el("div", "c-barra");
                const enchimento = el("div", "c-barra-fill");
                enchimento.style.setProperty("--v", String(maximo > 0 ? (c.score / maximo) * 100 : 0));
                barra.append(enchimento);
                li.append(barra);
                lista.append(li);
            });
            busca = secao("2. Busca no catálogo", lista);
        } else {
            busca = secao("2. Busca no catálogo", el("p", null, "Não houve busca neste turno."));
        }

        const acao = t.ferramenta
            ? secao("3. Ferramenta chamada", el("p", "c-mono", `${t.ferramenta.nome}(${resumo(t.ferramenta.args).slice(1, -1)})`), el("p", null, `Resultado: ${t.ferramenta.status}`))
            : secao("3. Ferramenta chamada", el("p", null, "Nenhuma neste turno."));

        const e = r.estado;
        const politica = secao(
            "4. Decisão",
            el("p", null, `Regra aplicada: ${t.politica || "-"}`),
            el("p", "c-mono", `caso: ${e.caso || "nenhum"}\npasso: ${e.passo}\naguardando: ${e.aguardando || "nada"}`)
        );

        rastroEl.replaceChildren(entendimento, busca, acao, politica);
    }

    function textoTranscricao() {
        return transcricao.map((t) => {
            if (t.papel === "usuario") return `Usuário: ${t.texto}`;
            const meta = t.rastro ? `\n[Raciocínio: intenção = ${t.rastro.intencao}; regra = ${t.rastro.politica}; ferramenta = ${t.rastro.ferramenta ? t.rastro.ferramenta.nome : "nenhuma"}]` : "";
            return `Assistente: ${t.texto}${meta}`;
        }).join("\n\n");
    }

    // ---------- conversa ----------
    function reiniciar() {
        estado = agente.novoEstado();
        transcricao = [];
        ultimoRastro = null;
        conversa.replaceChildren();
        adicionar("agente", BOAS_VINDAS);
        transcricao.push({ papel: "agente", texto: BOAS_VINDAS });
        rastroEl.replaceChildren(...estadoVazioRastro.map((n) => n.cloneNode(true)));
        document.getElementById("area-transcricao").hidden = true;
    }

    function enviar(texto) {
        const limpo = texto.trim();
        if (limpo === "" || !agente) return;
        adicionar("usuario", limpo);
        transcricao.push({ papel: "usuario", texto: limpo });
        campo.value = "";
        botao.disabled = true;
        const resposta = agente.responder(estado, limpo);
        estado = resposta.estado;
        const indicador = digitando();
        const atraso = reduzir ? 0 : 400 + Math.min(700, resposta.resposta.length * 2);
        window.setTimeout(() => {
            indicador.remove();
            adicionar("agente", resposta.resposta, resposta.links);
            transcricao.push({ papel: "agente", texto: resposta.resposta, rastro: resposta.rastro });
            mostrarRastro(resposta);
            botao.disabled = false;
            campo.focus({ preventScroll: true });
        }, atraso);
    }

    async function obterCatalogo() {
        if (window.IPA_CATALOGO) return window.IPA_CATALOGO;
        const resposta = await fetch("data/solucoes.json");
        if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
        return resposta.json();
    }

    async function iniciar() {
        try {
            const dados = await obterCatalogo();
            agente = IpaAgente.criar({
                catalogo: dados.solucoes,
                ferramentas: { ram: IpaRam, termica: IpaTermica, disco: IpaRegras },
            });
        } catch (erro) {
            console.error(erro);
            conversa.append(el("p", "d-erro", "Não foi possível carregar o catálogo. Abra o site por um servidor (por exemplo, py -m http.server) ou pelo endereço publicado."));
            botao.disabled = true;
            return;
        }
        IpaAgente.EXEMPLOS.forEach((exemplo) => {
            const b = el("button", "c-sugestao", exemplo);
            b.type = "button";
            b.addEventListener("click", () => enviar(exemplo));
            sugestoes.append(b);
        });
        reiniciar();
    }

    form.addEventListener("submit", (evento) => {
        evento.preventDefault();
        enviar(campo.value);
    });
    campo.addEventListener("keydown", (evento) => {
        if (evento.key === "Enter" && !evento.shiftKey) {
            evento.preventDefault();
            enviar(campo.value);
        }
    });
    document.getElementById("novo").addEventListener("click", () => agente && reiniciar());
    alternar.addEventListener("change", () => {
        rastroEl.hidden = !alternar.checked;
    });
    document.getElementById("copiar").addEventListener("click", async () => {
        const texto = textoTranscricao();
        try {
            await navigator.clipboard.writeText(texto);
            document.getElementById("copiar").textContent = "Copiado";
            window.setTimeout(() => { document.getElementById("copiar").textContent = "Copiar transcrição"; }, 1500);
        } catch {
            const area = document.getElementById("area-transcricao");
            const caixa = document.getElementById("transcricao");
            caixa.value = texto;
            area.hidden = false;
            caixa.focus();
            caixa.select();
        }
    });

    iniciar();
})();
