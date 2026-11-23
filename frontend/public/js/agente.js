"use strict";

const URL_STATUS = "/api/agente/status";
const URL_CONVERSA = "/api/agente/bsod";
const MAX_HISTORICO = 6; // 3 perguntas e 3 respostas (o servidor aceita no máximo 6 turnos)

const cartao = document.getElementById("agente");
const form = document.getElementById("form-agente");
const campo = document.getElementById("agente-msg");
const botao = document.getElementById("agente-enviar");
const conversa = document.getElementById("agente-conversa");

let historico = [];

// Tudo é exibido com textContent (nunca innerHTML): a resposta da IA é tratada como texto puro.
function bolha(papel, texto, detalhe) {
    const div = document.createElement("div");
    div.className = `msg ${papel}`;
    const p = document.createElement("p");
    p.textContent = texto;
    div.append(p);
    if (detalhe) {
        const pequeno = document.createElement("small");
        pequeno.textContent = detalhe;
        div.append(pequeno);
    }
    conversa.append(div);
    div.scrollIntoView({ block: "nearest" });
}

async function agenteDisponivel() {
    if (location.protocol === "file:") return false; // aberto direto do disco: não há servidor para consultar
    try {
        const resposta = await fetch(URL_STATUS);
        if (!resposta.ok) return false;
        const dados = await resposta.json();
        return dados.ativo === true;
    } catch {
        return false; // sem backend (versão estática): o cartão simplesmente não aparece
    }
}

async function mensagemDeErro(resposta) {
    if (resposta.status === 429) {
        try {
            const dados = await resposta.json();
            if (typeof dados.detail === "string") return dados.detail;
        } catch { /* usa a mensagem padrão */ }
        return "Muitas perguntas seguidas. Aguarde um instante.";
    }
    if (resposta.status === 422) return "Mensagem inválida. Use até 1000 caracteres.";
    return "O agente não está disponível agora. Tente novamente mais tarde.";
}

async function enviar(evento) {
    evento.preventDefault();
    const texto = campo.value.trim();
    if (texto === "") return;

    bolha("usuario", texto);
    campo.value = "";
    botao.disabled = true;
    try {
        let resposta;
        try {
            resposta = await fetch(URL_CONVERSA, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ mensagem: texto, historico: historico.slice(-MAX_HISTORICO) }),
            });
        } catch {
            bolha("erro", "Sem conexão com o servidor do IPA.");
            return;
        }
        if (!resposta.ok) {
            bolha("erro", await mensagemDeErro(resposta));
            return;
        }
        const dados = await resposta.json();
        const detalhe = dados.caso
            ? `Caso do catálogo: ${dados.caso.titulo}`
            : "Código não identificado no catálogo verificado";
        bolha("agente", String(dados.resposta), detalhe);
        historico.push({ papel: "usuario", texto }, { papel: "agente", texto: String(dados.resposta) });
        historico = historico.slice(-MAX_HISTORICO);
    } catch (erro) {
        console.error(erro);
        bolha("erro", "Não foi possível exibir a resposta.");
    } finally {
        botao.disabled = false;
        campo.focus();
    }
}

form.addEventListener("submit", enviar);
agenteDisponivel().then((ativo) => {
    cartao.hidden = !ativo;
});
