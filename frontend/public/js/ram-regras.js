"use strict";

// Regras do verificador de capacidade de memória (módulo Memória RAM).
// Funções puras, testadas em backend/tests/test_modulos_js.py.
(function (raiz) {
    const MAX_PENTES = 8;
    const MAX_GB_PENTE = 256;

    function arredondar1(valor) {
        return Math.round(valor * 10) / 10;
    }

    function formatar(valor) {
        return arredondar1(valor).toLocaleString("pt-BR", { maximumFractionDigits: 1 });
    }

    /**
     * @param {number} pentes          quantidade de pentes instalados
     * @param {number} gbPorPente      capacidade de cada pente, em GB
     * @param {number} utilizavelGb    memória utilizável informada pelo Windows, em GB
     * @param {boolean|null} sistema64 true = 64 bits, false = 32 bits, null = não sabe
     * @param {boolean|null} videoIntegrado true/false/null (não sabe)
     */
    function analisarCapacidade(pentes, gbPorPente, utilizavelGb, sistema64, videoIntegrado) {
        if (!Number.isInteger(pentes) || pentes < 1 || pentes > MAX_PENTES) {
            throw new Error("Informe a quantidade de pentes (de 1 a " + MAX_PENTES + ").");
        }
        if (!(gbPorPente > 0 && gbPorPente <= MAX_GB_PENTE)) {
            throw new Error("Informe a capacidade de cada pente em GB (até " + MAX_GB_PENTE + ").");
        }
        const instalado = pentes * gbPorPente;
        if (!(utilizavelGb > 0)) {
            throw new Error("Informe a memória utilizável mostrada pelo Windows, em GB.");
        }
        if (utilizavelGb > instalado * 1.02) {
            throw new Error("A memória utilizável não pode ser maior que a instalada. Confira os valores.");
        }

        const perdido = Math.max(0, instalado - utilizavelGb);
        const razao = Math.min(1, utilizavelGb / instalado);
        const base = {
            instalado: instalado,
            utilizavel: utilizavelGb,
            perdido: arredondar1(perdido),
            percentual: arredondar1(razao * 100),
        };

        if (razao >= 0.95) {
            return Object.assign(base, {
                status: "ok",
                titulo: "Memória completa",
                explicacao: "O Windows está usando praticamente toda a memória instalada. Uma pequena diferença é normal, porque parte fica reservada para o hardware.",
                causas: [],
                passos: [],
            });
        }

        if (sistema64 === false && instalado > 4 && utilizavelGb <= 4.1) {
            return Object.assign(base, {
                status: "critico",
                titulo: "Limite do Windows de 32 bits",
                explicacao: "O Windows de 32 bits só consegue usar cerca de 3 a 4 GB, mesmo com mais memória instalada.",
                causas: ["Windows de 32 bits (limite de endereçamento de memória)"],
                passos: [
                    "Confirme em Configurações, Sistema, Sobre, o campo Tipo de sistema",
                    "Se o processador for de 64 bits, faça backup e instale a versão de 64 bits do Windows",
                    "Depois da instalação, confira se toda a memória aparece",
                ],
            });
        }

        if (pentes >= 2 && Math.abs(perdido - gbPorPente) <= 0.2 * gbPorPente) {
            return Object.assign(base, {
                status: "critico",
                titulo: "Um pente parece não estar sendo reconhecido",
                explicacao: "Faltam cerca de " + formatar(perdido) + " GB, valor parecido com o de um pente (" + formatar(gbPorPente) + " GB). É provável que um dos pentes não esteja sendo reconhecido.",
                causas: [
                    "Pente mal encaixado ou em slot que não está funcionando",
                    "Pente ou slot com defeito",
                    "Memória incompatível com a placa-mãe",
                    "Contatos sujos ou oxidados",
                ],
                passos: [
                    "Desligue e tire da tomada, depois reencaixe cada pente até as travas fecharem",
                    "Teste um pente de cada vez, em slots diferentes, para achar o culpado",
                    "Entre na BIOS e veja quantos pentes aparecem",
                    "Limpe os contatos com álcool isopropílico e um pano que não solte fiapos",
                    "Se um pente ou slot continuar falhando, troque o pente ou procure assistência",
                ],
            });
        }

        if (razao >= 0.8 && videoIntegrado !== false) {
            return Object.assign(base, {
                status: "atencao",
                titulo: "Parte da memória está reservada",
                explicacao: "Uma parte da memória está reservada para o hardware, geralmente para o vídeo integrado. Isso é comum em computadores sem placa de vídeo dedicada e costuma ser normal.",
                causas: [
                    "Memória compartilhada com o vídeo integrado",
                    "Reserva definida na BIOS (UMA Frame Buffer Size)",
                    "Reserva para outros dispositivos do sistema",
                ],
                passos: [
                    "No Gerenciador de Tarefas, aba Desempenho, Memória, veja o valor de Reservada para hardware",
                    "Na BIOS, procure a opção de memória do vídeo integrado e reduza, se quiser",
                    "Se você usa placa de vídeo dedicada, o vídeo integrado pode ser desativado na BIOS",
                ],
            });
        }

        const semIntegrado = videoIntegrado === false;
        return Object.assign(base, {
            status: "critico",
            titulo: "Falta memória",
            explicacao: semIntegrado && razao >= 0.8
                ? "Sem vídeo integrado, uma diferença desse tamanho não é normal. Vale investigar."
                : "Falta uma parte grande da memória. Isso indica um problema de reconhecimento ou de limite, não uma reserva normal.",
            causas: [
                "Opção Memória máxima marcada no msconfig",
                "Limite de memória da placa-mãe ou do processador",
                "Pente, slot ou módulo com defeito",
                "Memória não totalmente reconhecida pela BIOS",
            ],
            passos: [
                "Abra o msconfig, aba Inicialização, Opções avançadas, e desmarque Memória máxima se estiver marcada",
                "Entre na BIOS e confira quanta memória ela reconhece",
                "Teste os pentes um de cada vez, em slots diferentes",
                "Consulte o limite de memória da placa-mãe e do processador no site do fabricante",
                "Atualize a BIOS, seguindo com cuidado as instruções do fabricante",
            ],
        });
    }

    raiz.IpaRam = { analisarCapacidade: analisarCapacidade };
})(typeof window !== "undefined" ? window : globalThis);
