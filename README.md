# IPA Solutions

**IPA** (*Instructions for Primary Agent*) é uma plataforma online que ajuda pessoas a identificar, entender e resolver problemas em computadores, com um agente de IA que conduz o usuário quando é preciso decidir o que fazer (por exemplo, qual disco comprar para substituir o atual).

Módulo disponível: **Teste de disco** (interpretação de resultados do CrystalDiskMark + estado de saúde do CrystalDiskInfo).
Em breve: tela azul (BSOD), memória RAM, temperatura e energia, software.

## Estrutura

```
ipa/
  frontend/public/     páginas estáticas (dashboard, disco.html, css/, js/)
  backend/
    app/
      main.py          aplicação FastAPI
      config.py        configuração por variáveis de ambiente (IPA_*)
      api/             rotas (disco.py)
      modules/disco/   regras de diagnóstico (Python puro, testável)
      agent/           contrato do agente de IA (prompt + montagem segura)
      security/        rate limit e cabeçalhos
    tests/
  firebase.json  firestore.rules  firestore.indexes.json
  docker-compose.yml  mise.toml  .env.example
  .github/            CI (lint, testes, pip-audit, gitleaks) e Dependabot
```

## Rodando no seu ambiente (WSL2 + Fish)

Mantenha o projeto dentro do filesystem do Linux (`~/projetos`), não em `/mnt/c`.

```fish
cd ~/projetos/ipa
mise install                         # instala Python 3.12 e Node conforme o mise.toml
python -m venv .venv
source .venv/bin/activate.fish
mise run instalar                    # pip install -e 'backend[dev]'
cp .env.example .env
mise run dev                         # API + frontend em http://localhost:8000
```

Outras tarefas: `mise run test`, `mise run lint`, `mise run audit`.
Documentação interativa da API (só em desenvolvimento): http://localhost:8000/docs

### Com Docker

```fish
docker compose up --build
```

### Firebase (emuladores)

```fish
npm i -g firebase-tools
firebase login
firebase emulators:start            # Hosting :5000, Firestore :8080 (exige Java instalado)
```

## Módulos do site

| Página | O que tem | Onde estão as regras e o conteúdo |
|---|---|---|
| `disco.html` | analisador de resultados do CrystalDiskMark | `js/regras.js` (espelho de `backend/app/modules/disco/regras.py`) |
| `bsod.html` | guia de tela azul e chat opcional | `data/solucoes.json` (`modulo: "bsod"`), `js/bsod.js` |
| `ram.html` | verificador de capacidade ("onde foi parar minha memória?") e guia | `js/ram-regras.js`, `data/solucoes.json` (`modulo: "ram"`) |
| `temperatura.html` | analisador de temperatura, calculadora de fonte e guia | `js/termica-regras.js`, `data/solucoes.json` (`modulo: "temperatura"`) |

- O guia de RAM e o de temperatura/energia usam o mesmo componente (`js/guia.js`), lendo o catálogo. Para adicionar um caso, acrescente um bloco em `data/solucoes.json` (campos opcionais: `grupo` e `aviso`) e rode `mise run test`: o `test_catalogo.py` valida a estrutura.
- As regras de RAM e de temperatura/fonte existem só em JavaScript e são testadas em `backend/tests/test_modulos_js.py` com casos de resultado conhecido. **Os limites de temperatura e a margem de potência da fonte são regras gerais** (ver `LIMITES` em `termica-regras.js`); revise com a sua experiência e com as especificações dos fabricantes.
- `backend/tests/test_site.py` confere a fiação do site: arquivos referenciados existem, ids usados pelos scripts existem no HTML e não há estilo ou script inline (a CSP do Firebase os bloqueia).
- Estilo: `css/disco.css` (base) e `css/modulos.css` (componentes dos módulos). O dashboard e a página de tela azul ainda usam o `css/style.css` antigo.

## Assistente simulado e documentação

`agente.html` é um assistente de conversa **baseado em regras** (sem IA generativa, sem rede). Entende frases, busca no catálogo, chama as ferramentas de análise quando há números e mostra o raciocínio de cada resposta. Detalhes, avaliação e limitações em [docs/AGENTE-SIMULADO.md](docs/AGENTE-SIMULADO.md).

- [docs/ARQUITETURA.md](docs/ARQUITETURA.md): visão geral, decisões, segurança e testes.
- [docs/ROTEIRO-APRESENTACAO.md](docs/ROTEIRO-APRESENTACAO.md): roteiro de apresentação com as frases de demonstração e as perguntas prováveis da banca.
- `mise run avaliar`: mede o agente nos conjuntos de consultas (`backend/tests/data`).
- `mise run catalogo`: regera `data/solucoes.js` depois de editar o `solucoes.json`. Essa cópia permite abrir o site com dois cliques, sem servidor; um teste falha se ela ficar desatualizada.
- O agente com IA generativa (`backend/app/agent`) continua no repositório, testado com cliente simulado e desligado por padrão.

## Versão publicada (somente frontend)

A primeira versão online roda **só no Firebase Hosting**, sem backend: a análise de disco é feita no navegador por `frontend/public/js/regras.js`, um espelho de `backend/app/modules/disco/regras.py`.

- Ao mudar as regras, altere os **dois** arquivos. O teste `backend/tests/test_paridade_js.py` compara as saídas e falha no CI se divergirem.
- O backend Python continua no repositório e será usado quando o agente de IA entrar (a chave da API de IA não pode ir para o navegador).
- Publicar: `firebase deploy --only hosting`. Teste antes com `firebase emulators:start --only hosting` (http://localhost:5000) e confira o console do navegador por erros de CSP.

## Catálogo de soluções (módulo de tela azul)

O conteúdo do módulo de tela azul fica em `frontend/public/data/solucoes.json`, lido no navegador por `js/bsod.js`. Para adicionar um problema, acrescente um bloco ao JSON e rode `mise run test`: o teste `backend/tests/test_catalogo.py` valida ids, campos, formato do código e a ausência de HTML. O conteúdo é sempre exibido como texto (nunca como HTML) e os links para ferramentas vêm de uma tabela fixa no `bsod.js`, não do catálogo.

## Agente de IA (versão local)

No módulo de tela azul há um chat opcional. O backend identifica o código na mensagem (`0x7B`, `CRITICAL_PROCESS_DIED`...), busca o caso no catálogo verificado e pede ao modelo de IA que responda **com base nele**. Se o código não está no catálogo, o agente avisa isso.

- Desligado por padrão. Para ligar, no `.env`: `IPA_AGENTE_ATIVO=true` e `IPA_LLM_API_KEY=<sua chave>` (crie a chave no painel do provedor e **defina um limite de gasto mensal lá**). Depois `mise run instalar` e `mise run dev`.
- O cartão do chat só aparece quando `/api/agente/status` responde `ativo: true`. Na versão estática (Firebase Hosting sem backend) ele não aparece.
- Controles de custo: respostas limitadas (`IPA_AGENTE_MAX_TOKENS`), limite por IP (`IPA_AGENTE_RATE_MAX`), teto diário (`IPA_AGENTE_LIMITE_DIARIO`) e o interruptor `IPA_AGENTE_ATIVO`.
- Os testes usam um cliente simulado: `mise run test` não chama a API nem gasta nada.
- Código: `backend/app/agent/` (catálogo, prompt, cliente) e `backend/app/api/agente.py`.

## Como o diagnóstico decide

- Cada métrica medida é comparada com a meta do tipo de disco (≥ 85% ok, ≥ 70% atenção, abaixo disso crítico).
- Se o usuário não sabe o tipo, o IPA estima pela leitura sequencial (indício, não certeza) e pede confirmação.
- **Velocidade baixa sozinha não manda trocar o disco.** A ação `trocar` só aparece quando o estado de saúde (SMART) está "Ruim". Velocidade baixa gera `investigar` (slot, cabo, temperatura).
- Quando a ação é `investigar` ou `trocar`, a API devolve `perguntas_agente`: é daí que o agente de IA parte.

## Pontos de atenção

- As metas de **HDD** e de **NVMe PCIe 4.0** em `backend/app/modules/disco/regras.py` são valores iniciais (placeholders). Calibre com testes reais antes de publicar.
- O agente de IA ainda **não chama nenhuma API**: `agent/prompt.py` define apenas o prompt de sistema e a montagem segura da mensagem.
- Licença: ainda não definida (decida entre código proprietário ou aberto antes de publicar o repositório).

## Próximos passos

1. Calibrar as metas com testes reais e cadastrar o catálogo de soluções no Firestore (coleção `solucoes`).
2. Implementar o agente (chamada à API de IA pelo backend, com a chave via Secret Manager).
3. Publicar: Hosting para o frontend e um serviço para o backend (ex.: Cloud Run, com um rewrite `/api/**` no `firebase.json`). Confira os requisitos de plano e faturamento na documentação oficial.
4. Fechar os itens pendentes do [SECURITY.md](SECURITY.md).
