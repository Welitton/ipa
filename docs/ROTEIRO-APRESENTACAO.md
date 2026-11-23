# Roteiro de apresentação (cerca de 10 minutos)

## Antes de apresentar

- [ ] Extraia o projeto no computador da apresentação. As páginas abrem com **dois cliques em `frontend/public/index.html`**, sem servidor e sem internet (o catálogo é lido de `data/solucoes.js`).
- [ ] Se for usar o site publicado, faça o `firebase deploy --only hosting` **antes** e teste o endereço no dia.
- [ ] Deixe abertas, em abas: `index.html`, `disco.html`, `ram.html`, `temperatura.html`, `agente.html`.
- [ ] Aumente o zoom do navegador (110 a 125%) para o projetor e feche notificações.
- [ ] Plano B: prints das telas nos slides e o projeto em um pendrive.
- [ ] Ensaie as frases da seção "Demonstração" exatamente como estão.

## Linha do tempo

| Tempo | Etapa | O que mostrar |
|---|---|---|
| 1 min | Problema | Soluções para problemas de PC ficam espalhadas em fóruns; o usuário comum não sabe interpretar benchmark, temperatura ou tela azul. |
| 1 min | Visão geral | `index.html`: quatro módulos e o assistente. Site estático, sem dados enviados a servidor. |
| 1,5 min | Disco | `disco.html`: tipo "Não sei", leitura 540 MB/s e a nota sobre o teto do SATA; depois 796 MB/s em NVMe e a régua em zona crítica; a diferença entre velocidade baixa e disco defeituoso (saúde). |
| 1,5 min | RAM e temperatura | `ram.html`: 2 pentes de 8 GB e 7,9 GB utilizáveis. `temperatura.html`: CPU a 92 °C sob carga e a calculadora de fonte. |
| 3 min | **Assistente** | Conversa abaixo, com o painel "Raciocínio do agente" visível. |
| 1 min | Arquitetura e segurança | `docs/ARQUITETURA.md`: diagrama, CSP, testes e CI. |
| 1 min | Avaliação e limitações | Tabela de `docs/AGENTE-SIMULADO.md` e os dois erros do conjunto de teste. |

## Demonstração do assistente (frases exatas)

Em `agente.html`, mantenha marcado "Mostrar o que o agente fez em cada resposta".

| # | Digite | O que acontece | Ponto a destacar |
|---|---|---|---|
| 1 | `Meu processador chega a 92 graus nos jogos` | Chama `IpaTermica.analisarTemperatura`; resultado **crítico** (normal até 80 °C, atenção até 90 °C); oferece o guia "O computador esquenta e desliga sozinho". | O agente **extraiu o componente e o número** da frase e chamou a ferramenta. |
| 2 | `sim` | Entrega os passos 1 e 2. | Diálogo guiado por uma máquina de estados. |
| 3 | `não resolveu` | Entrega os passos 3 e 4. | "Não resolveu" não é confundido com "resolveu". |
| 4 | `Tenho 2 pentes de 8 GB e o Windows mostra 7,9 GB` | Chama `IpaRam.analisarCapacidade`: "um pente parece não estar sendo reconhecido", faltam cerca de 8,1 GB. | Raciocínio por regra, não por texto pronto. |
| 5 | `Minha CPU consome 125W e a fonte é de 450W` | O agente **pergunta** a potência da placa de vídeo. Responda `200`. | Dado faltante: pergunta pendente. Resultado: consumo estimado 425 W, fonte recomendada 700 W, fonte atual a 94,4% de carga (insuficiente). |
| 6 | `Meu SSD NVMe lê 796 MB/s` | Estima o tipo "SSD NVMe PCIe 3.0" pela velocidade e classifica o desempenho como crítico (26,5% da meta). | Mesma regra da página de disco. |
| 7 | `Deu tela azul com 0x7B` | Reconhece o código: INACCESSIBLE_BOOT_DEVICE. Depois digite `depois de uma atualização do windows`. | Regra de contexto: sugere desfazer a mudança. |
| 8 | `O computador desliga sozinho quando jogo` | Sem números, busca no catálogo e diagnostica "O computador esquenta e desliga sozinho". | Painel "Busca no catálogo": pontuação por caso. |

**Demonstração honesta de limitação (opcional, recomendo):** digite `O computador não dá sinal de vida`. O agente não encontra caso parecido e **pede mais detalhes** em vez de inventar. Mostre que ele prefere recusar a responder errado, e que isso aparece nos resultados da avaliação (0% de diagnósticos errados no conjunto de teste).

Use "Nova conversa" entre as demonstrações e "Copiar transcrição" para guardar a conversa e o raciocínio para o relatório.

## Perguntas prováveis da banca

**Isso usa inteligência artificial?**
O assistente é uma simulação baseada em regras, sem modelo de linguagem, e a própria tela diz isso. Ele aplica técnicas de IA simbólica (sistema especialista com base de conhecimento, busca ponderada e máquina de estados). O código para integrar um modelo de linguagem existe no repositório (`backend/app/agent`), é testado com um cliente simulado e está desligado.

**Por que não usou um modelo de linguagem de verdade?**
Custo, privacidade, reprodutibilidade e prazo. Um modelo exige servidor, chave de API e controle de gasto. Para a demonstração, as regras dão comportamento previsível e explicável. O plano de evolução é manter o catálogo como fonte verificada e usar o modelo apenas para conversar em cima dele.

**Como garante que as respostas estão corretas?**
Todo conteúdo vem de um catálogo revisado, não é gerado. O catálogo é um texto-base que precisa de revisão técnica contínua, e os limites de temperatura e de potência são regras gerais (variam por modelo). Os testes garantem a estrutura e o comportamento, não a verdade técnica de cada passo.

**Como mediram a qualidade?**
Dois conjuntos de frases (24 e 20), um para ajustar e outro só para medir. Resultado: 96% e 90% no ranking, 0% de diagnósticos errados. As limitações (conjuntos pequenos, escritos pelos próprios autores) estão em `AGENTE-SIMULADO.md`.

**E se o usuário escrever algo fora do escopo, ou tentar enganar o agente?**
Sem evidência suficiente, ele pede mais detalhes. O texto do usuário é só dado de busca: não executa nada além das funções de análise, que validam as entradas. Há um teste para o caso de uma instrução embutida na frase.

**Qual a segurança do site?**
Site estático com CSP restritiva, sem código inline, texto sempre inserido como texto (sem `innerHTML`), regras do banco que negam tudo e nenhum dado de usuário enviado ou guardado.

**Quais são as limitações?**
Vocabulário limitado ao catálogo, sem tolerância a erros de digitação, catálogo pequeno (32 casos), avaliação em escala reduzida e um caso de falso positivo quando só uma palavra coincide.

## Declaração de uso de ferramentas

Verifique a política da sua instituição sobre o uso de ferramentas de IA generativa em trabalhos e declare o que for exigido. Modelo de texto para adaptar:

> Este projeto foi desenvolvido com o auxílio de uma ferramenta de IA generativa (Claude, da Anthropic) na geração e na revisão de código, testes e documentação. [Descreva aqui o que você mesmo fez: definição do problema e dos requisitos, revisão técnica do conteúdo do catálogo, testes em máquinas reais, decisões de projeto, etc.]
