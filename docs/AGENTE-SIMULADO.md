# O agente simulado

## O que é, e o que não é

O assistente (`agente.html`) é um **sistema baseado em regras**. Ele **não usa um modelo de linguagem** e não envia nada para a rede. Simula o comportamento de um agente com ferramentas: entende a frase, consulta uma base de conhecimento, chama funções de análise e conduz o diálogo. Todo texto que ele produz vem de modelos de resposta e do catálogo verificado, nunca é "gerado".

Isso é intencional: para um trabalho acadêmico, torna o comportamento **determinístico, explicável e reproduzível**. A tela mostra o raciocínio de cada resposta.

## Pipeline

```mermaid
flowchart TD
    T["Texto do usuário"] --> N["1. Entendimento: normalização, radicais, sinônimos, entidades, intenção"]
    N --> F{"Há números com unidade?"}
    F -- sim --> W["3a. Ferramenta: temperatura, memória, fonte ou disco"]
    F -- não --> C{"Há código de erro?"}
    C -- sim --> K["Caso do catálogo pelo código"]
    C -- não --> B["2. Busca no catálogo: pontuação por palavras em comum"]
    B --> D{"Evidência suficiente?"}
    D -- "não" --> M["Pede mais detalhes"]
    D -- "empate" --> Q["Pergunta qual caso se parece mais"]
    D -- "sim" --> K
    W --> O["4. Política de diálogo e modelos de resposta"]
    K --> O
    M --> O
    Q --> O
    O --> R["Resposta, links e rastro do raciocínio"]
```

### 1. Entendimento

- **Normalização:** minúsculas e sem acentos.
- **Radicais:** cada palavra é reduzida aos 4 primeiros caracteres (depois de trocar sinônimos, como "quente" por "esquenta" e "ram" por "memória"), o que permite casar "travando" com "trava". Palavras muito comuns são descartadas.
- **Entidades:** expressões regulares reconhecem códigos (`0x7B`), temperaturas (`92 graus`), memória (`2 pentes de 8 GB`), potências (`125W`) e velocidades (`796 MB/s`).
- **Intenção:** listas de padrões reconhecem "sim", "não resolveu", "próximo", "causas", "recomeçar" etc. A negação é testada antes da afirmação, para que "não resolveu" não seja lido como "resolveu".

### 2. Busca no catálogo

Cada caso é indexado por campo, com pesos: título 3, sintomas 2,2, problema 1,6, grupo 1, causas 0,8 e passos 0,4. A pontuação de um caso para uma consulta é a soma, sobre os radicais da consulta presentes no caso, de `idf(radical) x peso do melhor campo`. O IDF (`ln(1 + N / df)`) dá mais valor a palavras raras. Regras de decisão:

- pontuação abaixo de 4,0: **não responde um diagnóstico**; pede mais detalhes;
- segundo colocado com pelo menos 85% da pontuação do primeiro: **pergunta** qual caso se parece mais (até 3 opções);
- código de erro exato (`0x7B` ou `CRITICAL_PROCESS_DIED`): resolve direto, sem pontuação.

### 3. Ferramentas

Quando a frase traz números, o agente chama a mesma função que a página correspondente usa. Se faltar um dado, pergunta (por exemplo, quantos pentes, ou quantos watts consome a placa de vídeo) e guarda a pergunta pendente.

| Frase | Chamada |
|---|---|
| "meu processador chega a 92 graus nos jogos" | `IpaTermica.analisarTemperatura("cpu", null, 92)` |
| "2 pentes de 8 GB e o Windows mostra 7,9 GB" | `IpaRam.analisarCapacidade(2, 8, 7.9, null, null)` |
| "CPU de 125W, placa de vídeo de 200W, fonte de 450W" | `IpaTermica.calcularFonte(125, 200, 450)` |
| "meu SSD NVMe lê 796 MB/s" | `IpaRegras.analisar("desconhecido", { seq_leitura: 796 })` |

### 4. Política de diálogo

```mermaid
stateDiagram-v2
    [*] --> Livre
    Livre --> AguardandoResposta: caso diagnosticado, 2 passos entregues
    Livre --> AguardandoPassos: ferramenta indicou problema, oferece o guia
    Livre --> AguardandoEscolha: empate entre casos
    AguardandoEscolha --> AguardandoResposta: usuário escolhe
    AguardandoPassos --> AguardandoResposta: "sim"
    AguardandoPassos --> Livre: "não"
    AguardandoResposta --> AguardandoResposta: "não resolveu" ou "próximo": mais 2 passos
    AguardandoResposta --> Livre: "resolveu"
    AguardandoResposta --> Livre: passos esgotados, sugere assistência técnica
    AguardandoResposta --> AguardandoResposta: informação de contexto, aplica regra
```

Regras de contexto ligam o que o usuário conta ao passo mais promissor (por exemplo, "depois de uma atualização" leva a "desfaça a mudança").

## Rule-based x modelo de linguagem

| | Este agente (regras) | Modelo de linguagem |
|---|---|---|
| Custo | zero | por uso |
| Privacidade | nada sai do navegador | texto enviado a um terceiro |
| Reprodutibilidade | total (mesma entrada, mesma saída) | variável |
| Risco de inventar | nenhum: só devolve o catálogo | existe; exige ancoragem e limites |
| Cobertura de linguagem | só o vocabulário do catálogo e dos sinônimos | alta |
| Explicabilidade | total (rastro por resposta) | baixa |

## Avaliação

**Método.** Dois conjuntos de frases curtas com o caso esperado (`backend/tests/data`): *desenvolvimento* (24 consultas), usado para ajustar o motor, e *teste* (20 consultas), escrito depois com outras palavras e **não usado para ajustar**. Depois da primeira medição no conjunto de teste, a lógica de busca foi mantida congelada. Para reproduzir: `mise run avaliar`.

**Resultados.**

| Conjunto | Consultas | Top-1 (ranking) | Top-3 (ranking) | Diagnóstico direto correto | Direto ou desambiguação correta | Diagnóstico errado |
|---|---|---|---|---|---|---|
| desenvolvimento | 24 | 96% | 100% | 96% | 100% | 0% |
| teste (não usado no ajuste) | 20 | 90% | 90% | 75% | 90% | 0% |

Desfecho da primeira resposta no conjunto de teste: 15 corretos; 3 perguntaram qual caso se parecia mais, com o esperado entre as opções; 1 perguntou, sem o esperado entre as opções; 1 pediu mais detalhes; **0 diagnósticos errados**.

**Análise dos erros (conjunto de teste).**

- "um programa vai comendo a ram aos poucos" (esperado: vazamento de memória): o catálogo diz "o uso de memória cresce", e "comendo" não é sinônimo cadastrado.
- "o computador não dá sinal de vida" (esperado: o computador não liga): nenhuma palavra em comum com o caso. O agente pediu mais detalhes em vez de arriscar.
- Três frases sobre memória empataram entre dois casos de memória e geraram a pergunta de desambiguação, o comportamento previsto.

**Ameaças à validade.** Conjuntos pequenos; as frases foram escritas pelos mesmos autores do catálogo; catálogo de apenas 32 casos; frases curtas e bem comportadas, diferentes do texto real de usuários. Os números são **indicativos, não conclusivos**.

## Limitações conhecidas

- **Vocabulário:** sem sinônimo cadastrado ou palavra em comum com o catálogo, não entende. Não tolera erros de digitação.
- **Falso positivo com pouca evidência:** uma única palavra coincidente (por exemplo, "administrador", que aparece nos passos de alguns casos) pode fazer o agente devolver um caso sem relação. Os testes garantem que ele não executa ferramentas nem muda de comportamento por isso, mas a resposta é irrelevante.
- **Sem noção semântica de negação** ("não é a CPU") nem de contexto longo.
- **Extração por expressões regulares:** cobre as formas de falar previstas.
- **Conteúdo do catálogo** escrito como texto-base e precisa de revisão técnica antes de uso real.

## Trabalho futuro

1. Trocar o motor por um modelo de IA atrás do backend já implementado, mantendo o catálogo como fonte verificada (recuperação e resposta ancorada).
2. Substituir a pontuação por palavras por *embeddings* para cobrir vocabulário diferente.
3. Avaliar com usuários reais e com um conjunto maior de consultas, escritas por outras pessoas.
4. Ampliar e revisar o catálogo; calibrar os limites de temperatura e potência com dados de fabricantes.
5. Registrar, com consentimento e sem dados pessoais, as consultas não entendidas para guiar a evolução do catálogo.
