# Segurança do IPA

Nenhum sistema é "totalmente seguro". Este documento lista o que já está implementado e o que precisa ser feito **antes de publicar**.

## Implementado

- [x] Segredos fora do repositório (`.gitignore`, `.env.example`); a chave de IA ficará só no backend.
- [x] Firestore: regras negam tudo por padrão; apenas leitura pública do catálogo `solucoes`.
- [x] Validação de entrada com Pydantic (tipos, limites de valor, campos extras proibidos).
- [x] Limite de requisições por IP (em memória).
- [x] Cabeçalhos de segurança: CSP, HSTS, nosniff, X-Frame-Options, Referrer-Policy e Permissions-Policy (Hosting) e `no-store` na API.
- [x] CORS desligado por padrão (só com origens explícitas).
- [x] `/docs` e `/openapi.json` desligados com `IPA_AMBIENTE=producao`.
- [x] Frontend sem `innerHTML` e sem scripts/estilos inline (compatível com CSP restrita).
- [x] Container sem root, sistema de arquivos somente leitura e sem capabilities extras (compose).
- [x] CI com lint, testes, `pip-audit` e `gitleaks`; Dependabot semanal.
- [x] Prompt do agente trata texto do usuário como dado e neutraliza tentativas de fechar os delimitadores.

- [x] Versão publicada sem backend: sem servidor, sem chaves e sem custo por uso expostos; a análise roda no navegador.

- [x] Agente de IA (local): chave só no backend (`SecretStr`), desligado por padrão, limite por IP, teto diário de chamadas, respostas limitadas em tamanho, erros do provedor sem vazar detalhes, e sem ferramentas (o agente só conversa).
- [x] Agente: texto do usuário e histórico tratados como dado (delimitadores neutralizados e validação rígida do histórico); respostas exibidas como texto puro; conversas não são gravadas.
- Limitação conhecida: o histórico vem do navegador, então um usuário pode forjar turnos do "agente" na própria sessão. Não há ferramentas nem segredos para abusar, e os limites de tamanho, taxa e custo continuam valendo.

## Pendente antes de publicar o agente de IA

- [ ] Firebase App Check e autenticação (pode ser anônima) para limitar abuso.
- [ ] Limite de requisições compartilhado entre instâncias (hoje é por instância) e alerta de orçamento na nuvem, porque o agente de IA gera custo por uso.
- [ ] Segredos em produção via Secret Manager; contas de serviço com privilégio mínimo.
- [ ] Política de privacidade e base legal (LGPD); coletar o mínimo e não registrar dados pessoais em logs.
- [ ] Testes específicos de prompt injection quando o agente estiver implementado.
- [ ] Proteção de branch no GitHub e revisão obrigatória de PRs.
- [ ] Canal para reportar vulnerabilidades (e-mail de contato aqui neste arquivo).

## Reportar uma vulnerabilidade

Informe o contato do projeto aqui antes de publicar.
