"use strict";

// Agente simulado do IPA: sistema baseado em regras, sem IA generativa e sem rede.
// Pipeline: (1) entendimento (normalização, entidades, intenção) -> (2) recuperação no catálogo
// -> (3) política de diálogo -> (4) resposta por modelos de texto. Quando a frase traz números
// (temperatura, memória, consumo, velocidade), o agente "chama ferramentas": as mesmas funções
// de análise usadas pelas páginas. O campo `rastro` devolvido a cada turno explica o que ele fez.
(function (raiz) {
    const PAGINAS = { bsod: "bsod.html", ram: "ram.html", temperatura: "temperatura.html" };
    const PAGINAS_FERRAMENTA = { disco: "disco.html", bsod: "bsod.html", ram: "ram.html", temperatura: "temperatura.html" };

    const ACEITA = 4.0;      // pontuação mínima para aceitar um caso do catálogo
    const AMBIGUO = 0.85;    // o segundo colocado a esta fração do primeiro gera pergunta de desambiguação
    const CAMPOS = { titulo: 3, sintomas: 2.2, problema: 1.6, grupo: 1, causas: 0.8, passos: 0.4 };

    const STOP = new Set(("a o as os um uma uns umas de da do das dos em na no nas nos por para com sem e ou que se eu meu minha " +
        "meus minhas me mim ele ela isso isto esse essa este esta ao aos mas mais muito muita ja so tem tenho estao foi ser ter sao " +
        "vai fica ficou quando como onde qual quais porque pq pra pro ta to nao nem agora ficando acho estou esta pc depois antes " +
        "quero preciso saber sei vez coisa algo tipo bem fazer faz fiz").split(" "));
    const CURTAS = new Set(["ram", "cpu", "gpu", "ssd", "hdd", "bsod", "xmp", "bios", "tdr", "gb"]);
    const SINONIMOS = {
        ram: "memoria", cpu: "processador", gpu: "video", lerdo: "lento", lentidao: "lento", devagar: "lento",
        congela: "trava", congelando: "trava", congelou: "trava", engasga: "trava", engasgando: "trava",
        aquece: "esquenta", aquecendo: "esquenta", aquecido: "esquenta", aquecimento: "esquenta", quente: "esquenta",
        fervendo: "esquenta", calor: "esquenta", superaquecimento: "esquenta", superaquece: "esquenta", superaquecendo: "esquenta",
        apaga: "desliga", apagando: "desliga", ruido: "barulho", ruidoso: "barulho", cooler: "ventoinha", fan: "ventoinha",
        laptop: "notebook", giga: "gb", gigas: "gb", frame: "quadros", fps: "quadros", partidas: "jogos", partida: "jogos",
        games: "jogos", game: "jogos", queimou: "queimado", queimando: "queimado", fumaca: "queimado", inchou: "inchada",
        inchado: "inchada", estufou: "estufado", reseta: "reinicia", resetando: "reinicia", reiniciou: "reinicia",
        reiniciando: "reinicia", mudei: "troquei", trocando: "troquei", colocando: "troquei",
    };

    const PALAVRAS_NUM = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4 };
    const NUM = "(\\d{1,3}(?:\\.\\d{3})+|\\d+(?:[.,]\\d+)?)";
    const rx = (fonte, flags) => new RegExp(fonte.replace(/NUM/g, NUM), flags || "");

    const RE = {
        reset: /\b(novo problema|outro problema|recomecar|comecar de novo|nova conversa|esquece isso|esquece)\b/,
        saudacao: /^(oi|ola|opa|bom dia|boa tarde|boa noite|e ai|hey|hello)\b/,
        obrigado: /\b(obrigad[oa]|valeu|agradec)/,
        ajuda: /\b(como faco|como fazer|nao sei|nao entendi|explica|detalha)\b/,
        nega: /\b(nao resolveu|nao funcionou|nao deu certo|nao adiantou|continua|persiste|ainda|igual|nada mudou|sem sucesso)\b|^(nao|n)\b/,
        afirma: /\b(resolveu|funcionou|consegui|deu certo|resolvido|voltou ao normal)\b|^(sim|s|ok|claro|pode|quero|vamos|bora|manda)\b/,
        proximo: /\b(proximo|proximos|seguinte|e agora|continuar|mais passos|outro passo|avanca)\b/,
        causas: /\b(causa|causas|por que|motivo|origem)\b/,
        sintomas: /\bsintomas?\b/,
    };

    const PERGUNTA_CONTEXTO = {
        bsod: "Para eu ajudar melhor: o que mudou antes do erro (atualização, driver, peça nova)?",
        ram: "Para eu ajudar melhor: você mexeu na BIOS, no XMP/EXPO ou nos pentes recentemente?",
        temperatura: "Para eu ajudar melhor: isso acontece mais em jogos ou também com o computador parado?",
    };

    const REGRAS_CONTEXTO = [
        { modulo: "bsod", padrao: /atualiz|update|driver|instalei|instalou/, dica: "Como o erro começou depois de uma mudança, o passo mais promissor é desfazer essa mudança (desinstalar a atualização ou o driver recente)." },
        { modulo: "bsod", padrao: /peca nova|hardware novo|memoria nova|ssd novo|troquei|coloquei/, dica: "Hardware novo pode ser a causa: remova a peça nova e teste de novo." },
        { modulo: "bsod", padrao: /jogo|jogando/, dica: "Como acontece em jogos, vale checar também a temperatura e o driver de vídeo." },
        { modulo: "ram", padrao: /xmp|expo|overclock/, dica: "XMP/EXPO e overclock são causas comuns: volte a memória para a velocidade padrão na BIOS e teste de novo." },
        { modulo: "ram", padrao: /bios/, dica: "Se você mexeu na BIOS, desfaça a mudança ou use o Clear CMOS para voltar ao padrão (anotando o que alterou)." },
        { modulo: "ram", padrao: /nova|novo|instalei|troquei|coloquei/, dica: "Como foi depois de mexer nos pentes, comece reencaixando e testando um pente de cada vez." },
        { modulo: "temperatura", padrao: /poeira|limpei|limpeza/, dica: "Se você já limpou e continua quente, o próximo suspeito é a pasta térmica ou o fluxo de ar do gabinete." },
        { modulo: "temperatura", padrao: /jogo|jogando|pesad|render/, dica: "Como acontece sob carga, foque no resfriamento e, se o computador desliga, também na fonte." },
    ];

    // ---------- texto ----------
    function norm(t) {
        return String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    }

    function radicais(texto) {
        const saida = [];
        norm(texto).replace(/[^a-z0-9]+/g, " ").split(" ").filter(Boolean).forEach(function (palavra) {
            if (/^\d/.test(palavra)) return;
            let p = SINONIMOS[palavra] || palavra;
            if (STOP.has(p)) return;
            if (p.length < 3 && !CURTAS.has(p)) return;
            saida.push(p.length > 4 ? p.slice(0, 4) : p);
        });
        return saida;
    }

    function num(s) {
        s = String(s).trim();
        if (/^\d{1,3}(\.\d{3})+$/.test(s)) return parseFloat(s.replace(/\./g, ""));
        return parseFloat(s.replace(",", "."));
    }
    const f0 = (v) => Number(v).toLocaleString("pt-BR", { maximumFractionDigits: 0 });
    const f1 = (v) => Number(v).toLocaleString("pt-BR", { maximumFractionDigits: 1 });
    const frase = (t) => String(t).replace(/[.\s]+$/, "") + ".";

    // ---------- recuperação no catálogo ----------
    function indexar(catalogo) {
        const docs = catalogo.map(function (caso) {
            const mapa = new Map();
            Object.keys(CAMPOS).forEach(function (campo) {
                const valor = caso[campo];
                const texto = Array.isArray(valor) ? valor.join(" ") : valor || "";
                new Set(radicais(texto)).forEach(function (r) {
                    mapa.set(r, Math.max(mapa.get(r) || 0, CAMPOS[campo]));
                });
            });
            return { caso: caso, mapa: mapa };
        });
        const df = new Map();
        docs.forEach(function (d) { d.mapa.forEach(function (_, r) { df.set(r, (df.get(r) || 0) + 1); }); });
        const idf = new Map();
        df.forEach(function (n, r) { idf.set(r, Math.log(1 + docs.length / n)); });
        return { docs: docs, idf: idf };
    }

    function pontuar(indice, texto) {
        const consulta = Array.from(new Set(radicais(texto)));
        return indice.docs.map(function (d) {
            let score = 0;
            consulta.forEach(function (r) {
                if (d.mapa.has(r)) score += indice.idf.get(r) * d.mapa.get(r);
            });
            return { caso: d.caso, score: Math.round(score * 100) / 100 };
        }).filter(function (x) { return x.score > 0; }).sort(function (a, b) { return b.score - a.score; });
    }

    function acharCodigo(catalogo, n) {
        const hex = (v) => v.toLowerCase().replace(/^0x0*/, "0x");
        const codigos = new Set((n.match(/0x[0-9a-f]{1,8}/g) || []).map(hex));
        const nome = n.replace(/[_\s]+/g, " ");
        for (const c of catalogo) if (c.codigo && codigos.has(hex(c.codigo))) return c;
        for (const c of catalogo) if (c.codigo && nome.includes(c.titulo.toLowerCase().replace(/[_\s]+/g, " "))) return c;
        return null;
    }

    // ---------- extração de entidades para as ferramentas ----------
    const COMPONENTES = [
        ["cpu", /\b(cpu|processador)\b/g], ["gpu", /\b(gpu|placa de video|placa grafica)\b/g],
        ["nvme", /\b(nvme|m\.2)\b/g], ["hdd", /\b(hdd|hd|disco rigido|disco mecanico)\b/g], ["sata", /\b(sata|ssd)\b/g],
    ];

    function componentePerto(n, posicao) {
        let melhor = null;
        COMPONENTES.forEach(function (par) {
            par[1].lastIndex = 0;
            let m;
            while ((m = par[1].exec(n)) !== null) {
                const dist = Math.abs(m.index - posicao);
                if (melhor === null || dist < melhor.dist) melhor = { componente: par[0], dist: dist };
            }
        });
        return melhor ? melhor.componente : null;
    }

    function extrairTemperatura(n) {
        const re = /(\d{2,3}(?:[.,]\d)?)\s*(?:°\s*c?|º\s*c?|graus|c\b)/g;
        const medidas = [];
        let m;
        while ((m = re.exec(n)) !== null) {
            const janela = n.slice(Math.max(0, m.index - 40), m.index + m[0].length + 40);
            const repouso = /\b(repouso|ocios[oa]|idle|parado|sem nada aberto|desktop)\b/.test(janela);
            const carga = /\b(carga|jogo|jogando|estresse|stress|full|pesad[oa]s?|render\w*|benchmark|maximo|chega|sobe|atinge|pico)\b/.test(janela);
            medidas.push({
                valor: num(m[1]), posicao: m.index,
                situacao: repouso && !carga ? "repouso" : "carga", assumida: !repouso && !carga,
            });
        }
        if (medidas.length === 0) return null;
        const componente = componentePerto(n, medidas[0].posicao);
        return { componente: componente, medidas: medidas.filter(function (x) { return componentePerto(n, x.posicao) === componente; }) };
    }

    function extrairRam(n) {
        const r = {};
        let m = rx("(\\d|um|uma|dois|duas|tres|quatro)\\s*(?:pentes?|modulos?)\\s*(?:de|com)?\\s*(\\d{1,3})\\s*gb").exec(n) ||
            rx("(\\d)\\s*x\\s*(\\d{1,3})\\s*gb").exec(n);
        if (m) { r.pentes = PALAVRAS_NUM[m[1]] || parseInt(m[1], 10); r.gb = parseInt(m[2], 10); }
        const u = rx("(?:utilizavel|mostra|aparece|reconhece|enxerga|usavel|so usa|so ve)\\D{0,25}?NUM\\s*gb").exec(n) ||
            rx("NUM\\s*gb\\s*(?:utilizavel|usavel)").exec(n);
        if (u) r.util = num(u[1]);
        if (!m) {
            const t = rx("(?:tenho|instalei|instalado|coloquei|total de|tem)\\D{0,15}?(\\d{1,3})\\s*gb").exec(n);
            if (t) r.total = parseInt(t[1], 10);
        }
        return (r.pentes || r.util !== undefined || r.total) ? r : null;
    }

    function extrairFonte(n) {
        const r = {};
        const pega = (...padroes) => {
            for (const p of padroes) { const m = rx(p).exec(n); if (m) return parseInt(m[1], 10); }
            return undefined;
        };
        r.cpu = pega("(?:cpu|processador)\\D{0,25}?(\\d{2,3})\\s*(?:w|watts?)\\b", "(\\d{2,3})\\s*(?:w|watts?)\\s*(?:de|do|da)?\\s*(?:cpu|processador)");
        r.gpu = pega("(?:gpu|placa de video|placa grafica)\\D{0,25}?(\\d{2,4})\\s*(?:w|watts?)\\b", "(\\d{2,4})\\s*(?:w|watts?)\\s*(?:de|do|da)?\\s*(?:gpu|placa de video|placa grafica)");
        r.fonte = pega("fonte\\D{0,25}?(\\d{3,4})\\s*(?:w|watts?)\\b", "(\\d{3,4})\\s*(?:w|watts?)\\s*(?:de|do|da)?\\s*fonte");
        if (r.gpu === undefined && /\b(sem placa de video|video integrado|grafico integrado|integrada)\b/.test(n)) r.gpu = 0;
        return (r.cpu !== undefined || r.gpu !== undefined || r.fonte !== undefined) ? r : null;
    }

    function extrairDisco(n) {
        const re = rx("NUM\\s*(?:mb\\/?s|mbps|mb por segundo)", "g");
        const achados = [];
        let m;
        while ((m = re.exec(n)) !== null) achados.push({ valor: num(m[1]), pos: m.index });
        if (achados.length === 0) return null;
        const perto = (a) => /(anunciad\w*|fabricante|prometid\w*|especificad\w*)\D{0,30}$/.test(n.slice(Math.max(0, a.pos - 35), a.pos));
        const anunciada = achados.find(perto);
        const medida = achados.find((a) => !perto(a)) || achados[0];
        const tipo = /\bsata\b/.test(n) ? "sata" : /\b(hdd|hd|disco rigido)\b/.test(n) ? "hdd" : "desconhecido";
        const escrita = /\b(escrita|gravacao|write)\b/.test(n) && !/\b(leitura|read)\b/.test(n);
        const saude = /(?:saude|smart|crystaldiskinfo)\D{0,25}?\b(bom|cuidado|ruim)\b/.exec(n);
        return {
            tipo: tipo, chave: escrita ? "seq_escrita" : "seq_leitura", valor: medida.valor,
            anunciada: anunciada && anunciada !== medida ? anunciada.valor : null, smart: saude ? saude[1] : null,
        };
    }

    function componenteDoTexto(n) {
        const m = componentePerto(n, 0);
        return m;
    }

    // ---------- fábrica ----------
    function criar(opcoes) {
        const catalogo = opcoes.catalogo;
        const F = opcoes.ferramentas || {};
        const indice = indexar(catalogo);
        const porId = new Map(catalogo.map((c) => [c.id, c]));
        const geral = porId.get("bsod-ao-iniciar") || null;

        function novoEstado() {
            return { caso: null, passo: 0, aguardando: null, opcoes: [], pendente: null, turnos: 0 };
        }

        const linkCaso = (c) => ({ rotulo: "Guia: " + c.titulo, href: PAGINAS[c.modulo] + "#" + c.id });
        const linksFerramentas = (c) => (c.relacionados || []).filter((r) => PAGINAS_FERRAMENTA[r])
            .map((r) => ({ rotulo: "Veja também: " + r, href: PAGINAS_FERRAMENTA[r] }));

        function entregarPassos(e, caso) {
            const ini = e.passo;
            const fim = Math.min(ini + 2, caso.passos.length);
            const linhas = caso.passos.slice(ini, fim).map((p, i) => "Passo " + (ini + i + 1) + ": " + frase(p));
            e.passo = fim;
            e.aguardando = "resposta";
            const restam = caso.passos.length - fim;
            linhas.push(restam > 0
                ? "Faltam " + restam + " passo(s). Isso resolveu? Responda \"sim\", \"não\" ou peça o \"próximo\"."
                : "Esses eram os últimos passos do guia. Isso resolveu?");
            return linhas.join("\n");
        }

        function diagnostico(e, caso) {
            e.caso = caso.id;
            e.passo = 0;
            const partes = [
                "Pelo que você descreveu, parece ser: " + caso.titulo + ".",
                caso.problema,
                caso.causas.length ? "Causa mais comum: " + frase(caso.causas[0]) : "",
                caso.aviso ? "Atenção: " + caso.aviso : "",
                "Vamos tentar, um passo de cada vez.",
                entregarPassos(e, caso),
                PERGUNTA_CONTEXTO[caso.modulo] || "",
            ];
            return partes.filter(Boolean).join("\n");
        }

        function ofertaPassos(e, id) {
            const caso = porId.get(id);
            if (!caso) return "";
            e.caso = id;
            e.passo = 0;
            e.aguardando = "passos";
            return "Quer que eu passe os passos do guia \"" + caso.titulo + "\", um de cada vez? (sim/não)";
        }

        // ---------- ferramentas ----------
        function ferramentaTemperatura(e, dados) {
            const repouso = dados.medidas.find((m) => m.situacao === "repouso");
            const carga = dados.medidas.find((m) => m.situacao === "carga");
            const args = [dados.componente, repouso ? repouso.valor : null, carga ? carga.valor : null];
            const r = F.termica.analisarTemperatura(...args);
            const rotulo = { ok: "dentro do esperado", atencao: "atenção", critico: "crítico" };
            const linhas = r.medidas.map((m) => r.nome + " " + m.rotulo.toLowerCase() + ": " + f1(m.valor) + " °C (" + rotulo[m.status] +
                "; normal até " + m.limite_ok + " °C, atenção até " + m.limite_atencao + " °C).");
            linhas.push(r.texto);
            if (r.nota) linhas.push(r.nota);
            if (dados.medidas.some((m) => m.assumida)) linhas.push("Considerei a medição \"sob carga\"; se foi em repouso, diga \"em repouso\".");
            if (dados.componente === "sata" && !/\bsata\b/.test(dados.texto || "")) linhas.push("Considerei SSD SATA; se for NVMe (M.2), diga \"nvme\".");
            let id = null;
            if (r.status !== "ok") {
                id = dados.componente === "nvme" ? "throttling-desempenho"
                    : dados.componente === "cpu" && r.medidas.some((m) => m.situacao === "repouso" && m.status !== "ok") ? "cpu-alta-em-repouso"
                    : "pc-esquenta-e-desliga";
                linhas.push("Causas mais comuns: " + r.causas.slice(0, 3).join("; ") + ".");
                linhas.push(ofertaPassos(e, id));
            }
            const links = [{ rotulo: "Medir temperatura", href: "temperatura.html#medir" }];
            if (id) links.push(linkCaso(porId.get(id)));
            return { texto: linhas.join("\n"), links: links, ferramenta: { nome: "IpaTermica.analisarTemperatura", args: args, status: r.status } };
        }

        function ferramentaRam(e, d) {
            const args = [d.pentes, d.gb, d.util, null, null];
            const r = F.ram.analisarCapacidade(...args);
            const linhas = [r.titulo + ". " + r.explicacao];
            let id = null;
            if (r.status !== "ok") {
                id = /pente/.test(r.titulo) ? "ram-nao-reconhecida" : "ram-mostra-menos";
                linhas.push("Causas mais comuns: " + r.causas.slice(0, 3).join("; ") + ".");
                linhas.push(ofertaPassos(e, id));
            }
            const links = [{ rotulo: "Onde foi parar minha memória?", href: "ram.html#capacidade" }];
            if (id) links.push(linkCaso(porId.get(id)));
            return { texto: linhas.join("\n"), links: links, ferramenta: { nome: "IpaRam.analisarCapacidade", args: args, status: r.status } };
        }

        function ferramentaFonte(e, d) {
            const args = [d.cpu, d.gpu, d.fonte === undefined ? null : d.fonte];
            const r = F.termica.calcularFonte(...args);
            const linhas = ["Consumo estimado: " + f0(r.estimado) + " W (processador " + f0(d.cpu) + " W + placa de vídeo " + f0(d.gpu) +
                " W + " + r.outros + " W para o resto). Fonte recomendada: " + f0(r.recomendada) + " W."];
            let id = null;
            if (r.status) {
                linhas.push("Sua fonte de " + f0(r.fonte) + " W ficaria com " + f1(r.carga_percentual) + "% de carga. " + r.texto);
                if (r.status !== "ok") { id = "reinicia-sob-carga"; linhas.push(ofertaPassos(e, id)); }
            } else {
                linhas.push("É uma estimativa. Confira também a fonte mínima recomendada pelo fabricante da placa de vídeo.");
            }
            const links = [{ rotulo: "Calcular a fonte", href: "temperatura.html#fonte" }];
            if (id) links.push(linkCaso(porId.get(id)));
            return { texto: linhas.join("\n"), links: links, ferramenta: { nome: "IpaTermica.calcularFonte", args: args, status: r.status } };
        }

        function ferramentaDisco(e, d) {
            const medicoes = {};
            medicoes[d.chave] = d.valor;
            const args = [d.tipo, medicoes, d.anunciada, d.smart];
            const r = F.disco.analisar(...args);
            const rotulo = { ok: "aprovado", atencao: "em atenção", critico: "crítico" };
            const linhas = [r.tipo_nome + (r.tipo_inferido ? " (estimado pela velocidade)" : "") + ": " +
                r.achados.map((a) => a.metrica + " em " + f1(a.percentual) + "% da meta, desempenho " + rotulo[a.status]).join("; ") + "."];
            if (r.acao === "nenhuma") linhas.push("O disco está com desempenho dentro do esperado.");
            if (r.acao === "investigar") linhas.push("O desempenho está abaixo do esperado, mas isso não prova defeito. Causas mais comuns: " + r.causas_provaveis.slice(0, 3).join("; ") + ".");
            if (r.acao === "trocar") linhas.push("O estado de saúde indica problema: faça backup agora e considere trocar o disco.");
            r.notas.forEach((t) => linhas.push(t));
            return {
                texto: linhas.join("\n"), links: [{ rotulo: "Analisar o disco com mais detalhes", href: "disco.html" }],
                ferramenta: { nome: "IpaRegras.analisar", args: args, status: r.status },
            };
        }

        const FALTAS = {
            componente: "Qual componente você mediu: processador, placa de vídeo, SSD NVMe, SSD SATA ou HDD?",
            pentes: "Quantos pentes de memória estão instalados?",
            utilizavel: "Quanto o Windows mostra como memória utilizável (em GB)?",
            gpu: "E a placa de vídeo, quantos watts consome? (diga 0 se usa vídeo integrado)",
            cpu: "Quantos watts consome o processador?",
        };

        // Decide se há uma ferramenta aplicável; devolve resposta, pergunta pendente ou null.
        function tentarFerramentas(e, n, texto, rastro) {
            const disco = extrairDisco(n);
            if (disco) {
                rastro.entidades.disco = disco;
                return { resultado: ferramentaDisco(e, disco) };
            }
            const fonte = extrairFonte(n);
            if (fonte) {
                rastro.entidades.fonte = fonte;
                if (fonte.cpu === undefined) return { pendente: { ferramenta: "fonte", slots: fonte, falta: "cpu" } };
                if (fonte.gpu === undefined) return { pendente: { ferramenta: "fonte", slots: fonte, falta: "gpu" } };
                return { resultado: ferramentaFonte(e, fonte) };
            }
            const ram = extrairRam(n);
            if (ram) {
                rastro.entidades.ram = ram;
                return completarRam(e, ram);
            }
            const temp = extrairTemperatura(n);
            if (temp) {
                temp.texto = n;
                rastro.entidades.temperatura = temp;
                if (!temp.componente) return { pendente: { ferramenta: "temperatura", slots: temp, falta: "componente" } };
                return { resultado: ferramentaTemperatura(e, temp) };
            }
            return null;
        }

        function completarRam(e, s) {
            if (s.pentes === undefined && s.total && s.util !== undefined) return { pendente: { ferramenta: "ram", slots: s, falta: "pentes" } };
            if (s.pentes === undefined) return null;
            if (s.gb === undefined && s.total) s.gb = s.total / s.pentes;
            if (s.gb === undefined) return null;
            if (s.util === undefined) return { pendente: { ferramenta: "ram", slots: s, falta: "utilizavel" } };
            return { resultado: ferramentaRam(e, s) };
        }

        function preencher(e, n) {
            const p = e.pendente;
            const s = p.slots;
            if (p.falta === "componente") {
                const c = componentePerto(n, 0);
                if (!c) return null;
                s.componente = c;
                s.texto = n;
                return { resultado: ferramentaTemperatura(e, s) };
            }
            if (p.falta === "pentes") {
                const m = /\b(\d|um|uma|dois|duas|tres|quatro)\b/.exec(n);
                if (!m) return null;
                s.pentes = PALAVRAS_NUM[m[1]] || parseInt(m[1], 10);
                return completarRam(e, s);
            }
            if (p.falta === "utilizavel") {
                const m = rx("NUM").exec(n);
                if (!m) return null;
                s.util = num(m[1]);
                return completarRam(e, s);
            }
            if (p.falta === "gpu" || p.falta === "cpu") {
                const m = rx("NUM").exec(n);
                const nenhuma = p.falta === "gpu" && /\b(nao tenho|sem|integrad[oa]|nenhuma|zero)\b/.test(n);
                if (!m && !nenhuma) return null;
                s[p.falta] = nenhuma ? 0 : num(m[1]);
                if (s.cpu === undefined) return { pendente: { ferramenta: "fonte", slots: s, falta: "cpu" } };
                if (s.gpu === undefined) return { pendente: { ferramenta: "fonte", slots: s, falta: "gpu" } };
                return { resultado: ferramentaFonte(e, s) };
            }
            return null;
        }

        function dicaDeContexto(caso, n) {
            const regra = REGRAS_CONTEXTO.find((r) => r.modulo === caso.modulo && r.padrao.test(n));
            return regra ? regra.dica : "";
        }

        function responder(estadoAnterior, texto) {
            const e = JSON.parse(JSON.stringify(estadoAnterior || novoEstado()));
            e.turnos += 1;
            const n = norm(texto).replace(/\s+/g, " ").trim();
            const rastro = { entrada: String(texto), radicais: radicais(texto), entidades: {}, intencao: "", candidatos: [], ferramenta: null, politica: "", caso: e.caso };
            const saida = (resposta, links, politica) => {
                rastro.politica = politica;
                rastro.caso = e.caso;
                return { estado: e, resposta: resposta, links: links || [], rastro: rastro };
            };
            const casoAtual = e.caso ? porId.get(e.caso) : null;

            if (n === "") { rastro.intencao = "vazio"; return saida("Pode descrever o problema que você está vendo? Por exemplo: \"o computador desliga sozinho\" ou \"tela azul 0x7B\".", [], "pedir descrição"); }

            if (RE.reset.test(n)) {
                const novo = novoEstado();
                Object.assign(e, novo, { turnos: e.turnos });
                rastro.intencao = "reiniciar";
                return saida("Certo, vamos recomeçar. Qual é o problema agora?", [], "reiniciar a conversa");
            }
            if (RE.saudacao.test(n) && n.split(" ").length <= 4) {
                rastro.intencao = "saudação";
                return saida("Olá! Sou o assistente do IPA (uma simulação baseada em regras, sem IA generativa). Descreva o problema do seu computador, um código de tela azul ou números como temperatura, memória, consumo e velocidade do disco.", [], "saudação");
            }

            // escolha entre casos parecidos
            if (e.aguardando === "escolha" && e.opcoes.length) {
                const d = /^\D*([1-9])\b/.exec(n);
                let escolhido = d ? e.opcoes[parseInt(d[1], 10) - 1] : null;
                if (!escolhido) {
                    const r = pontuar(indice, texto).filter((x) => e.opcoes.includes(x.caso.id));
                    if (r.length && r[0].score >= ACEITA) escolhido = r[0].caso.id;
                }
                if (escolhido && porId.get(escolhido)) {
                    rastro.intencao = "escolher caso";
                    e.opcoes = [];
                    const caso = porId.get(escolhido);
                    return saida(diagnostico(e, caso), [linkCaso(caso)].concat(linksFerramentas(caso)), "caso escolhido pelo usuário");
                }
                e.aguardando = null;
                e.opcoes = [];
            }

            // pergunta pendente de uma ferramenta
            if (e.pendente) {
                const r = preencher(e, n);
                if (r && r.resultado) {
                    rastro.intencao = "completar ferramenta";
                    rastro.ferramenta = r.resultado.ferramenta;
                    e.pendente = null;
                    return saida(r.resultado.texto, r.resultado.links, "dado faltante recebido; ferramenta executada");
                }
                if (r && r.pendente) { e.pendente = r.pendente; return saida(FALTAS[r.pendente.falta], [], "pedir dado faltante"); }
                e.pendente = null;
            }

            // ferramentas a partir de números na frase
            const t = tentarFerramentas(e, n, texto, rastro);
            if (t && t.resultado) {
                rastro.intencao = "usar ferramenta";
                rastro.ferramenta = t.resultado.ferramenta;
                return saida(t.resultado.texto, t.resultado.links, "números reconhecidos; ferramenta executada");
            }
            if (t && t.pendente) {
                rastro.intencao = "usar ferramenta (faltam dados)";
                e.pendente = t.pendente;
                return saida(FALTAS[t.pendente.falta], [], "pedir dado faltante");
            }

            const codigoNovo = acharCodigo(catalogo, n);

            // continuação da conversa sobre um caso
            if (casoAtual) {
                const nao = !RE.ajuda.test(n) && RE.nega.test(n);
                const sim = RE.afirma.test(n) && !RE.nega.test(n);
                if (RE.obrigado.test(n)) { rastro.intencao = "agradecimento"; e.aguardando = null; return saida("Por nada! Se o problema voltar ou surgir outro, é só descrever.", [], "encerrar"); }
                if (e.aguardando === "passos") {
                    if (sim) { rastro.intencao = "aceitar passos"; return saida(entregarPassos(e, casoAtual), [linkCaso(casoAtual)], "entregar passos do guia"); }
                    if (nao) { rastro.intencao = "recusar passos"; e.aguardando = null; e.caso = null; return saida("Tudo bem. Se quiser, descreva outro problema ou abra o guia.", [linkCaso(casoAtual)], "encerrar oferta"); }
                }
                if (e.aguardando === "resposta" && sim && !RE.proximo.test(n)) {
                    rastro.intencao = "problema resolvido";
                    e.aguardando = null; e.caso = null;
                    return saida("Que bom que resolveu! Dica: anote o que funcionou. Se voltar a acontecer, descreva de novo.", [], "encerrar: resolvido");
                }
                if (RE.ajuda.test(n)) {
                    rastro.intencao = "pedir ajuda no passo";
                    const atual = Math.max(1, e.passo);
                    return saida("Sem problema. O passo " + atual + " é: " + frase(casoAtual.passos[atual - 1]) + "\nO guia tem o caso completo, com sintomas e causas, para você acompanhar.", [linkCaso(casoAtual)], "reexplicar passo atual");
                }
                if (RE.sintomas.test(n)) { rastro.intencao = "listar sintomas"; return saida("Sintomas típicos de \"" + casoAtual.titulo + "\":\n- " + casoAtual.sintomas.join("\n- "), [linkCaso(casoAtual)], "listar sintomas"); }
                if (RE.causas.test(n)) { rastro.intencao = "listar causas"; return saida("Causas prováveis de \"" + casoAtual.titulo + "\":\n- " + casoAtual.causas.join("\n- "), [linkCaso(casoAtual)], "listar causas"); }
                if ((nao || RE.proximo.test(n) || (e.aguardando === "resposta" && sim)) && n.split(" ").length <= 6) {
                    rastro.intencao = nao ? "não resolveu" : "pedir próximo";
                    if (e.passo >= casoAtual.passos.length) {
                        e.aguardando = null; e.caso = null;
                        const extra = linksFerramentas(casoAtual);
                        return saida("Você já passou por todos os passos do guia. O que eu sugiro agora:\n- registrar o que foi testado e o resultado;\n" +
                            "- usar as ferramentas do IPA para medir (veja os links);\n- se houver cheiro de queimado, bateria inchada ou risco elétrico, parar de usar e procurar assistência técnica.",
                            extra, "escalar: guia esgotado");
                    }
                    return saida(entregarPassos(e, casoAtual), [linkCaso(casoAtual)], "entregar próximos passos");
                }
                if (!codigoNovo || codigoNovo.id === casoAtual.id) {
                    const dicaCtx = dicaDeContexto(casoAtual, n);
                    if (dicaCtx) {
                        rastro.intencao = "informação de contexto";
                        const prox = e.passo < casoAtual.passos.length ? "\nVamos aos próximos passos:\n" + entregarPassos(e, casoAtual) : "";
                        return saida(dicaCtx + prox, [linkCaso(casoAtual)], "regra de contexto aplicada");
                    }
                }
            } else if (RE.obrigado.test(n)) {
                rastro.intencao = "agradecimento";
                return saida("Por nada! Se precisar, é só descrever o problema.", [], "encerrar");
            }

            // recuperação no catálogo
            const codigo = codigoNovo;
            if (codigo) {
                rastro.intencao = "código reconhecido";
                rastro.candidatos = [{ id: codigo.id, titulo: codigo.titulo, score: 99 }];
                return saida(diagnostico(e, codigo), [linkCaso(codigo)].concat(linksFerramentas(codigo)), "código de erro encontrado no catálogo");
            }
            const ranking = pontuar(indice, texto);
            rastro.candidatos = ranking.slice(0, 3).map((x) => ({ id: x.caso.id, titulo: x.caso.titulo, score: x.score }));
            const melhor = ranking[0];
            const limite = casoAtual ? ACEITA * 1.6 : ACEITA;
            if (!melhor || melhor.score < limite) {
                if (casoAtual) {
                    rastro.intencao = "informação de contexto";
                    const dica = dicaDeContexto(casoAtual, n);
                    const prox = e.passo < casoAtual.passos.length ? "\nVamos aos próximos passos:\n" + entregarPassos(e, casoAtual) : "";
                    return saida((dica || "Entendi, obrigado pela informação.") + prox, [linkCaso(casoAtual)], dica ? "regra de contexto aplicada" : "registrar contexto");
                }
                rastro.intencao = "não entendido";
                return saida("Não encontrei um caso parecido no catálogo. Tente descrever o sintoma (por exemplo: \"desliga sozinho\", \"está lento\", \"tela azul\") ou informe números, como \"minha CPU chega a 92 graus\", \"2 pentes de 8 GB e o Windows mostra 7,9 GB\" ou \"fonte de 450W com CPU de 125W e placa de vídeo de 200W\".",
                    [{ rotulo: "Tela azul", href: "bsod.html" }, { rotulo: "Memória RAM", href: "ram.html" }, { rotulo: "Temperatura e energia", href: "temperatura.html" }],
                    "pontuação abaixo do limite: pedir mais detalhes");
            }
            if (casoAtual && melhor.caso.id === casoAtual.id) {
                rastro.intencao = "informação de contexto";
                const dica = dicaDeContexto(casoAtual, n);
                const prox = e.passo < casoAtual.passos.length ? "\nVamos aos próximos passos:\n" + entregarPassos(e, casoAtual) : "";
                return saida((dica || "Entendi.") + prox, [linkCaso(casoAtual)], dica ? "regra de contexto aplicada" : "registrar contexto");
            }
            const segundo = ranking[1];
            if (segundo && segundo.score >= ACEITA && segundo.score >= melhor.score * AMBIGUO) {
                rastro.intencao = "descrever problema (ambíguo)";
                const opcoesLista = ranking.filter((x) => x.score >= ACEITA && x.score >= melhor.score * AMBIGUO).slice(0, 3);
                e.aguardando = "escolha";
                e.opcoes = opcoesLista.map((x) => x.caso.id);
                return saida("Seu relato se encaixa em mais de um caso. Qual se parece mais com o seu?\n" +
                    opcoesLista.map((x, i) => (i + 1) + ") " + x.caso.titulo).join("\n") + "\nResponda com o número.", [], "empate entre casos: pedir desambiguação");
            }
            rastro.intencao = casoAtual ? "novo problema" : "descrever problema";
            const prefixo = casoAtual ? "Isso parece um problema diferente do anterior.\n" : "";
            return saida(prefixo + diagnostico(e, melhor.caso), [linkCaso(melhor.caso)].concat(linksFerramentas(melhor.caso)), "melhor caso do catálogo acima do limite");
        }

        return { novoEstado: novoEstado, responder: responder, pontuar: (t) => pontuar(indice, t) };
    }

    const EXEMPLOS = [
        "Meu processador chega a 92 graus nos jogos",
        "Tenho 2 pentes de 8 GB e o Windows mostra 7,9 GB",
        "Fonte de 450W, CPU de 125W e placa de vídeo de 200W",
        "Meu SSD NVMe lê 796 MB/s",
        "Deu tela azul com 0x7B",
        "O computador desliga sozinho quando jogo",
    ];

    raiz.IpaAgente = { criar: criar, EXEMPLOS: EXEMPLOS, ACEITA: ACEITA };
})(typeof window !== "undefined" ? window : globalThis);
