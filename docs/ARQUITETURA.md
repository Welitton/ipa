# Arquitetura do IPA Solutions

O **IPA** (*Instructions for Primary Agent*) é um site de diagnóstico de problemas em computadores. O usuário informa números (temperatura, memória, consumo, velocidade do disco) ou descreve um sintoma e recebe uma análise e um passo a passo.

## Visão geral

```mermaid
flowchart LR
    U["Usuário"] --> N["Navegador"]
    subgraph SITE["Site estático (Firebase Hosting)"]
        P["Páginas: disco, RAM, temperatura, tela azul, assistente"]
        R["Regras em JavaScript: regras.js, ram-regras.js, termica-regras.js"]
        G["Guia e catálogo: guia.js, solucoes.json"]
        A["Motor do assistente: agente-motor.js"]
    end
    N --> P
    P --> R
    P --> G
    P --> A
    A --> R
    A --> G
    subgraph BACK["Backend opcional (implementado e testado, não publicado)"]
        B["API FastAPI: limite de uso, validação, teto diário"]
        L["Provedor de IA generativa"]
    end
    N -.-> B
    B -.-> L
```

Linhas contínuas existem e funcionam hoje; as tracejadas são o caminho de evolução (ver "Trabalho futuro" em `AGENTE-SIMULADO.md`).

## Decisões de projeto

| Decisão | Motivo |
|---|---|
| **Site estático, sem servidor** | Custo zero, superfície de ataque mínima e privacidade: os números digitados nunca saem do navegador. |
| **Regras como funções puras** (`regras.js`, `ram-regras.js`, `termica-regras.js`) | Testáveis isoladamente, sem DOM nem rede. As páginas e o assistente reutilizam as mesmas funções. |
| **Catálogo em JSON versionado** (`data/solucoes.json`) | Conteúdo separado do código: adicionar um problema é editar dados. Validado por testes (campos, ids, ausência de HTML). |
| **Espelho Python da análise de disco** com teste de paridade | O backend e o navegador precisam dar o mesmo resultado; o teste compara centenas de combinações nas duas linguagens. |
| **Assistente simulado baseado em regras** | Demonstra a arquitetura de um agente (entendimento, busca, ferramentas, diálogo) de forma determinística, gratuita e reproduzível. |
| **Backend com IA implementado, mas desligado** | Mostra o caminho de produção (chave só no servidor, limites de uso e custo) testado com um cliente simulado, sem gasto. |

## Camadas

1. **Apresentação:** HTML e CSS (`disco.css`, `modulos.css`), sem estilo nem script inline.
2. **Regras de domínio:** funções puras de análise (disco, memória, temperatura, fonte).
3. **Conhecimento:** catálogo de 32 casos (14 de tela azul, 8 de memória RAM, 10 de temperatura e energia), cada um com sintomas, causas, passos e avisos de segurança.
4. **Agente:** motor de diálogo que usa as camadas 2 e 3.

## Esquema do catálogo

```json
{
  "id": "ram-nao-reconhecida",
  "modulo": "ram",
  "grupo": "Instalação",
  "titulo": "Pente de memória não é reconhecido",
  "codigo": null,
  "problema": "...",
  "sintomas": ["..."],
  "causas": ["..."],
  "passos": ["..."],
  "relacionados": ["bsod"],
  "aviso": "Desligue e tire o computador da tomada antes de mexer nos pentes."
}
```

## Segurança

| Medida | Onde |
|---|---|
| Política de segurança de conteúdo (CSP) restritiva, HSTS, `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` | `firebase.json` |
| Nenhum `innerHTML`: todo texto é inserido com `textContent`; links só de uma lista fixa | scripts em `frontend/public/js` |
| Sem estilo, script ou manipulador de evento inline (exigência da CSP), verificado por teste | `tests/test_site.py` |
| Validação de entrada nas regras e nos formulários (faixas, tipos) | regras e scripts de página |
| Firestore com regras que negam tudo por padrão | `firestore.rules` |
| Backend: chave de IA só no servidor, limite por IP, teto diário de chamadas, validação rígida, erros sem vazar detalhes | `backend/app` |
| Segredos fora do Git, varredura de segredos e de dependências no CI | `.gitignore`, `.github/workflows/ci.yml` |

## Testes e CI

Mais de 120 testes automatizados: regras de disco (Python e JavaScript, com teste de paridade), regras de memória, temperatura e fonte (casos com resultado conhecido), validação do catálogo, fiação do site (arquivos, ids e ausência de código inline), API e agente do backend (com cliente simulado) e o motor do assistente (diálogos roteirizados e conjuntos de avaliação). O CI roda lint, testes, auditoria de dependências e busca de segredos.

## Estrutura de pastas

```
frontend/public/     site estático (páginas, css/, js/, data/)
backend/app/         API FastAPI e agente com IA (desligado por padrão)
backend/tests/       testes (inclui tests/data com as consultas de avaliação)
scripts/             avaliar_agente.py, gerar_catalogo_js.py
docs/                esta documentação
firebase.json        hospedagem e cabeçalhos de segurança
```

## Relação com conteúdos de Engenharia da Computação

Sistemas especialistas e IA simbólica (assistente), engenharia de software (testes, integração contínua, separação de camadas), redes e web (HTTP, hospedagem, CSP), segurança da informação, modelagem de dados (catálogo e regras do Firestore) e hardware (as regras de diagnóstico).
