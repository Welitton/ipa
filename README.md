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
