// Trilha de aprendizado de SDD e boas práticas de IA.
// Fontes: GitHub Spec Kit (github.github.com/spec-kit), blog Microsoft for Developers
// "Diving Into Spec-Driven Development With GitHub Spec Kit", módulo Microsoft Learn
// "Implementar o desenvolvimento orientado por especificações usando o GitHub Spec Kit",
// documentação de personalização de IA do VS Code (code.visualstudio.com/docs/copilot/customization).

export interface Lesson {
  id: string;
  title: string;
  body: string;
  /** Comandos sugeridos para praticar no chat/terminal. */
  tryIt?: { label: string; cmd: string; where?: 'chat' | 'open' | 'tab' }[];
}

export interface QuizQuestion {
  q: string;
  options: string[];
  answer: number;
  explain: string;
}

export interface Module {
  id: string;
  icon: string;
  title: string;
  summary: string;
  lessons: Lesson[];
  quiz: QuizQuestion[];
}

export const modules: Module[] = [
  {
    id: 'm1',
    icon: '🧭',
    title: '1. Fundamentos de SDD',
    summary: 'O que é Spec-Driven Development, por que planejar antes de implementar e como isso muda o trabalho com IA.',
    lessons: [
      {
        id: 'm1-l1',
        title: 'O problema do "vibe coding"',
        body: `## O problema do "vibe coding"

Com assistentes de IA ficou fácil pedir "faz um app de tarefas" e receber centenas de linhas de código em segundos. O problema é o que **não** foi dito:

- Para quem é? Precisa de login? Os dados ficam salvos onde?
- Qual o limite? O que acontece com entrada vazia?
- Qual stack? Pode adicionar bibliotecas?

A IA **preenche cada lacuna com uma suposição**. Algumas acertam, outras não, e você só descobre revisando o código. Quando não existe uma especificação, **o código vira a especificação de fato**: a única fonte de verdade é algo caro de ler e difícil de mudar.

> "Sem uma spec, a base de código se torna a especificação de fato." (Microsoft for Developers, sobre o Spec Kit)

### Sintomas comuns
- Código que funciona, mas resolve o problema errado.
- Cada conversa com a IA "esquece" decisões anteriores.
- Retrabalho: refatorar 500 linhas porque uma premissa estava errada.
- Times em que produto, front, back e design supõem coisas diferentes.`,
      },
      {
        id: 'm1-l2',
        title: 'O que é Spec-Driven Development',
        body: `## O que é Spec-Driven Development (SDD)

SDD inverte a relação: **a especificação é o artefato principal e o código serve a ela**.

- Specs são **documentos vivos**, versionados junto com o código ("controle de versão do seu pensamento").
- Specs precisam ser **precisas o bastante para serem executáveis**: uma IA consegue gerar plano, tarefas e código a partir delas.
- Depurar muitas vezes significa **corrigir a spec**; refatorar pode significar **reorganizar specs**.
- A mesma spec pode gerar **várias implementações** (ex.: protótipos com stacks diferentes) porque ela não fala de tecnologia.

### O que SDD **não** é
- Não é documentação exaustiva nem cascata (waterfall).
- Não é burocracia: specs são curtas, focadas numa funcionalidade, e evoluem.

### As 4 fases
\`\`\`
Specify (o quê / por quê) → Plan (como) → Tasks (passos) → Implement (código verificado contra a spec)
\`\`\``,
      },
      {
        id: 'm1-l3',
        title: 'Planejar antes de implementar',
        body: `## Por que planejar antes de implementar

Compare o custo de corrigir um erro em cada fase:

| Onde o erro é descoberto | O que você precisa mudar | Custo |
|---|---|---|
| Na spec | uma frase | minutos |
| No plano | uma linha da tabela de decisões | minutos |
| Nas tarefas | reordenar itens | minutos |
| No código | dezenas de arquivos + testes | horas ou dias |

Com IA isso fica ainda mais forte: gerar código é barato, mas **revisar** código é caro. Revisar uma spec de 1 página é muito mais rápido do que revisar 800 linhas.

### Planejar também dá contexto
Spec e plano viram **contexto reutilizável**. Cada pedido seguinte ("implemente T005") já carrega as decisões tomadas, e a IA para de "esquecer".

### Neste app
O parâmetro **Planejar antes de implementar** (em Parâmetros SDD) bloqueia \`/speckit-implement\` enquanto não existir \`tasks.md\`. Tente pedir código direto no chat para ver o que acontece.`,
        tryIt: [{ label: 'Pedir código sem planejar', cmd: 'crie um app de tarefas', where: 'chat' }],
      },
      {
        id: 'm1-l4',
        title: 'Projeto novo × projeto existente',
        body: `## Greenfield × brownfield

**Projeto novo (greenfield)**
- A constituição é a principal proteção: define stack, testes, padrões.
- A IA pode criar a estrutura com mais liberdade.
- Faça commit depois de spec, plano e tarefas para poder voltar atrás.

**Projeto existente (brownfield)**
- A constituição deve dizer, antes de tudo, **"não quebre o que funciona"**: travar arquitetura e dependências.
- Na spec, cite os **pontos de integração reais** (arquivos de configuração, rotas, componentes existentes).
- No plano, deixe as restrições explícitas: "sem frameworks novos", "use o sistema de menus atual".
- Rode \`/speckit-analyze\` antes de implementar e, depois, o comando real do projeto (ex.: \`npm test\`).
- Para iniciar o Spec Kit num repositório existente: \`specify init . --integration copilot\` (versões antigas: \`--ai copilot\`).

### Outros cenários
- **Refatoração:** spec descreve o comportamento que deve ser preservado.
- **Exploração:** uma spec, vários planos alternativos para comparar.`,
        tryIt: [{ label: 'Rodar specify init no terminal', cmd: 'specify init . --integration copilot', where: 'chat' }],
      },
    ],
    quiz: [
      {
        q: 'Em SDD, qual é a fonte de verdade de uma funcionalidade?',
        options: ['O código', 'A especificação (spec)', 'O histórico de commits', 'A conversa com a IA'],
        answer: 1,
        explain: 'A spec é o artefato principal; o código serve a ela e é verificado contra ela.',
      },
      {
        q: 'O que acontece quando pedimos código para a IA sem especificar detalhes?',
        options: ['Ela recusa', 'Ela preenche as lacunas com suposições', 'Ela sempre pergunta antes', 'Nada, o resultado é igual'],
        answer: 1,
        explain: 'Cada lacuna vira uma suposição silenciosa, que só aparece na revisão do código.',
      },
      {
        q: 'Em um projeto existente (brownfield), a constituição deve priorizar:',
        options: ['Adotar o framework mais novo', 'Não quebrar o que já funciona: travar arquitetura e dependências', 'Reescrever tudo', 'Remover os testes'],
        answer: 1,
        explain: 'Em brownfield a constituição registra padrões e restrições existentes.',
      },
      {
        q: 'Qual a ordem das 4 fases do SDD?',
        options: ['Plan → Specify → Implement → Tasks', 'Specify → Plan → Tasks → Implement', 'Tasks → Specify → Plan → Implement', 'Implement → Specify → Plan → Tasks'],
        answer: 1,
        explain: 'Primeiro o quê/por quê, depois o como, então os passos e por fim o código.',
      },
    ],
  },
  {
    id: 'm2',
    icon: '🧰',
    title: '2. GitHub Spec Kit na prática',
    summary: 'Instalação, estrutura de pastas e cada comando do Spec Kit, do constitution ao converge.',
    lessons: [
      {
        id: 'm2-l1',
        title: 'Instalação e estrutura',
        body: `## Instalando o Spec Kit

O Spec Kit é open source (github.com/github/spec-kit) e tem duas partes: a **CLI \`specify\`** (Python) e um conjunto de **templates + scripts**.

\`\`\`bash
# pré-requisitos: Git, Python 3.11+, uv
uv tool install specify-cli
specify init meu-projeto --integration copilot   # versões antigas: --ai copilot
cd meu-projeto
specify check
\`\`\`

- Num repositório existente: \`specify init . --integration copilot\` (use \`--force\` se ele avisar que vai sobrescrever).
- Scripts auxiliares vêm em \`sh\`, \`ps\` (PowerShell) ou \`py\`: \`--script sh|ps|py\`.
- **Abra no VS Code a pasta do projeto** (não a pasta pai), senão os comandos não aparecem no chat.

### Estrutura criada
\`\`\`
.specify/
  memory/constitution.md       # princípios do projeto
  scripts/                     # criar feature, preparar plano...
  templates/                   # spec, plan, tasks, checklist
.github/
  prompts/ ou skills/          # comandos /speckit-* para o Copilot
specs/
  001-nome-da-feature/
    spec.md  plan.md  tasks.md
    research.md  data-model.md  quickstart.md
    contracts/  checklists/
\`\`\`

Este workspace já vem com essa estrutura. Experimente \`specify check\` no terminal (Ctrl+\`).`,
        tryIt: [
          { label: 'Abrir a constituição', cmd: '.specify/memory/constitution.md', where: 'open' },
          { label: 'Abrir o template de spec', cmd: '.specify/templates/spec-template.md', where: 'open' },
        ],
      },
      {
        id: 'm2-l2',
        title: 'Os comandos, um a um',
        body: `## Comandos do Spec Kit

| Comando | Fase | O que faz |
|---|---|---|
| \`/speckit-constitution\` | 0 | Cria/atualiza os princípios inegociáveis. Uma vez por projeto. |
| \`/speckit-specify\` | 1 | Cria a spec a partir de uma descrição: **o quê e por quê**, sem stack. |
| \`/speckit-clarify\` | 2 | Faz perguntas sobre ambiguidades e grava as respostas na spec. |
| \`/speckit-plan\` | 3 | Gera o plano técnico: stack, arquitetura, research, data-model, contracts, quickstart. |
| \`/speckit-checklist\` | 4 | "Testes unitários para os requisitos": checa qualidade da spec. |
| \`/speckit-tasks\` | 5 | Gera \`tasks.md\` em fases, ordenado por dependência, com \`[P]\` para paralelo. |
| \`/speckit-analyze\` | 6 | Relatório **somente leitura** de conflitos e lacunas entre spec, plano e tarefas. |
| \`/speckit-implement\` | 7 | Executa as tarefas (pode limitar: \`T001-T005\` ou uma fase). |
| \`/speckit-converge\` | 8 | Compara código × spec e adiciona tarefas até "Converged". |

### Caminho curto e caminho completo
- **Curto:** specify → plan → tasks → implement → converge
- **Completo:** constitution → specify → clarify → plan → checklist → tasks → analyze → implement → converge

### Sobre os nomes
O Spec Kit evoluiu: começou com \`/specify\`, \`/plan\`, \`/tasks\`; depois \`/speckit.specify\`; nas versões atuais, no Copilot, são skills \`/speckit-specify\`. Este app aceita \`/speckit.x\` e \`/speckit-x\`.`,
      },
      {
        id: 'm2-l3',
        title: 'Mão na massa: o ciclo completo',
        body: `## Pratique o ciclo completo

Siga no chat do copiloto (clique nos comandos para preenchê-los):

1. \`/speckit-constitution todo critério de aceitação precisa de teste; sem bibliotecas externas\`
2. \`/speckit-specify Timer Pomodoro\`
3. \`/speckit-clarify\`: leia as perguntas e responda com \`/speckit-clarify aceitar\` ou \`/speckit-clarify 1=B 2=A 3=A\`
4. \`/speckit-plan\`
5. \`/speckit-checklist\`
6. \`/speckit-tasks\`
7. \`/speckit-analyze\`
8. \`/speckit-implement\`
9. \`/speckit-converge\`

Depois: \`npm test\` no terminal e **Ctrl+Shift+V** para ver o resultado rodando.

### Observe
- Cada comando lê o artefato da etapa anterior. Tente rodar \`/speckit-plan\` antes do clarify: o portão bloqueia.
- Abra os arquivos em \`specs/\` e edite à vontade: a IA usa o que estiver lá.
- Faça um commit (Ctrl+Shift+G) depois de cada artefato.`,
        tryIt: [
          { label: '/speckit-specify Timer Pomodoro', cmd: '/speckit-specify Timer Pomodoro', where: 'chat' },
          { label: '/speckit-clarify', cmd: '/speckit-clarify', where: 'chat' },
        ],
      },
      {
        id: 'm2-l4',
        title: 'Boas práticas do fluxo',
        body: `## Boas práticas

- **Prompt inicial bem detalhado:** quanto melhor a descrição no \`specify\`, menos ajustes depois. Diga o que quer **e o que não quer**.
- **Revise cada saída antes do próximo passo.** Os artefatos são markdown simples: edite à mão quando precisar.
- **Spec sem stack.** Tecnologia vai no plano. Se a spec fala de React ou Postgres, mova para o plano.
- **Rode \`analyze\` antes de implementar** e corrija na origem (spec ou plano), não no código.
- **Implemente por fase** em funcionalidades grandes: \`/speckit-implement Fase 3\`.
- **Itens marcados no checklist** são julgamento de qualidade dos requisitos, **não prova** de que o código funciona.
- **Leve aprendizados de volta para a spec** como novos critérios de aceitação.
- **Customize os templates** em \`.specify/templates/\`: eles são um exemplo, não uma regra fixa.
- Scripts do Spec Kit pedem permissão para rodar: aprove só em repositórios confiáveis.`,
      },
    ],
    quiz: [
      {
        q: 'Qual comando faz perguntas sobre ambiguidades da spec?',
        options: ['/speckit-analyze', '/speckit-clarify', '/speckit-checklist', '/speckit-converge'],
        answer: 1,
        explain: 'clarify identifica pontos vagos, faz perguntas e grava as respostas na seção de esclarecimentos.',
      },
      {
        q: 'O /speckit-analyze...',
        options: ['Reescreve o código', 'Gera a spec', 'É somente leitura: aponta inconsistências entre spec, plano e tarefas', 'Faz deploy'],
        answer: 2,
        explain: 'É um relatório: você decide o que corrigir, na origem.',
      },
      {
        q: 'Onde fica a constituição do projeto?',
        options: ['README.md', '.specify/memory/constitution.md', 'package.json', '.vscode/settings.json'],
        answer: 1,
        explain: 'Os templates e a memória do projeto ficam em .specify/.',
      },
      {
        q: 'Os comandos não aparecem no chat do VS Code. Causa mais provável?',
        options: ['Falta internet', 'A pasta aberta é a pasta pai, não a raiz do projeto', 'O modelo é pequeno', 'Falta o README'],
        answer: 1,
        explain: 'Abra a raiz que contém .github/ e .specify/, ou rode specify init . --force.',
      },
      {
        q: 'Itens marcados [x] no checklist de requisitos significam:',
        options: ['Que o código passou nos testes', 'Um julgamento sobre a qualidade dos requisitos', 'Que o deploy foi feito', 'Nada'],
        answer: 1,
        explain: 'O checklist testa a spec ("testes unitários para requisitos"), não o código.',
      },
    ],
  },
  {
    id: 'm3',
    icon: '📄',
    title: '3. Artefatos: constituição, spec, plano e tarefas',
    summary: 'Como escrever cada artefato com qualidade, com exemplos bons e ruins.',
    lessons: [
      {
        id: 'm3-l1',
        title: 'Constituição',
        body: `## Constituição

Princípios **inegociáveis** que toda spec, plano e código devem respeitar. Seções típicas:

- **Stack e dependências** (ex.: "TypeScript; sem novas libs sem justificativa no plano")
- **Qualidade e testes** (ex.: "cada critério de aceitação tem teste")
- **Segurança e privacidade** (ex.: "nenhum segredo no código; IA on-premise")
- **Desempenho**, **acessibilidade** (WCAG 2.1 AA), **conformidade**
- **Governança**: quem é dono, como muda, versão

### Ruim × bom
| Ruim (vago) | Bom (verificável) |
|---|---|
| "Código de qualidade" | "Cobertura mínima de 80% em src/services" |
| "Seguro" | "Segredos só via variáveis de ambiente; nunca no repositório" |
| "Rápido" | "p95 abaixo de 200 ms" |

**Importante:** a constituição **orienta** a IA e é checada no \`analyze\` e na revisão. Ela não é "aplicada automaticamente": quem garante é o processo (revisão + CI).`,
        tryIt: [{ label: 'Abrir a constituição', cmd: '.specify/memory/constitution.md', where: 'open' }],
      },
      {
        id: 'm3-l2',
        title: 'Spec: o quê e por quê',
        body: `## Spec

Seções recomendadas: **Resumo**, **Histórias de usuário** (com prioridade P1/P2), **Critérios de aceitação**, **Requisitos funcionais**, **Não funcionais**, **Casos de borda**, **Fora de escopo**, **Entidades**.

### Critérios de aceitação: Dado / Quando / Então
- ❌ "O login deve funcionar bem."
- ✅ "**Dado** um e-mail cadastrado e senha correta, **quando** clico em Entrar, **então** vejo o painel em até 2 s."

### Regras de ouro
- **Específica e mensurável** (números, limites, formatos).
- **Terminologia consistente** (não alterne "usuário", "cliente", "membro").
- **Erros explícitos**: o que acontece quando dá errado?
- **Escopo pequeno**: acima de ~300 linhas, divida em mais de uma spec.
- **Sem "como"**: nada de framework, banco ou endpoint.
- Marque dúvidas com \`[PRECISA ESCLARECER: ...]\` em vez de inventar.`,
        tryIt: [{ label: 'Abrir o template de spec', cmd: '.specify/templates/spec-template.md', where: 'open' }],
      },
      {
        id: 'm3-l3',
        title: 'Plano: o como',
        body: `## Plano técnico (plan.md)

Contém:
- **Contexto técnico**: linguagem, dependências, armazenamento, testes, plataforma, restrições.
- **Checagem da constituição**: tabela princípio × atende?
- **Estrutura** de pastas.
- **Decisões e alternativas consideradas** (por que A e não B).
- **Sequência** de implementação.
- **Premissas e questões em aberto**.

E artefatos de apoio: \`research.md\` (pesquisas), \`data-model.md\` (entidades e validações), \`contracts/\` (APIs/eventos), \`quickstart.md\` (como validar).

### Separação de responsabilidades
- A **spec** é estável: muda quando o negócio muda.
- O **plano** muda quando a abordagem técnica muda.
- Mantenha o plano em sincronia com o código (documento vivo).

Dê contexto ao \`/speckit-plan\`: "usamos Postgres 16 e Azure; sem novos serviços".`,
        tryIt: [{ label: 'Abrir o template de plano', cmd: '.specify/templates/plan-template.md', where: 'open' }],
      },
      {
        id: 'm3-l4',
        title: 'Tarefas',
        body: `## Tarefas (tasks.md)

Boas tarefas são **acionáveis, testáveis, independentes** e cabem em **horas ou 1 dia**.

\`\`\`
## Fase 3: US1 (MVP) 🎯
- [ ] T005 [US1] Escrever testes do CA1 (devem falhar primeiro)
- [ ] T006 [P] [US1] Componente de formulário em src/form.js
\`\`\`

- \`T005\`: ID estável (dá para pedir \`/speckit-implement T005-T008\`).
- \`[P]\`: pode rodar em paralelo (arquivos diferentes).
- \`[US1]\`: rastreabilidade até a história.
- **Checkpoint** no fim de cada fase: algo demonstrável.

### Revise
- Toda história tem tarefa? Todo critério tem teste?
- A ordem respeita dependências?
- Alguma tarefa é grande demais ("implementar o sistema")? Quebre.
- Tarefa bloqueada? Marque e explique o motivo.`,
        tryIt: [{ label: 'Abrir o template de tarefas', cmd: '.specify/templates/tasks-template.md', where: 'open' }],
      },
    ],
    quiz: [
      {
        q: 'Qual critério de aceitação está melhor escrito?',
        options: ['O sistema deve ser rápido', 'Dado um carrinho com 3 itens, quando aplico o cupom X, então o total cai 10%', 'Usar React para o carrinho', 'Funcionar bem no celular'],
        answer: 1,
        explain: 'Dado/Quando/Então, com valores concretos e resultado observável.',
      },
      {
        q: '"Usar PostgreSQL 16" deve ficar em qual artefato?',
        options: ['spec.md', 'plan.md', 'tasks.md', 'README.md'],
        answer: 1,
        explain: 'Tecnologia é "como": vai para o plano. A spec fala só do quê e por quê.',
      },
      {
        q: 'O que significa [P] numa tarefa?',
        options: ['Prioridade alta', 'Pode ser feita em paralelo', 'Pendente', 'Produção'],
        answer: 1,
        explain: 'Tarefas [P] não dependem umas das outras e mexem em arquivos diferentes.',
      },
      {
        q: 'Uma spec com 600 linhas deve...',
        options: ['Ser mantida assim', 'Ser dividida em specs menores', 'Virar código direto', 'Ir para o plano'],
        answer: 1,
        explain: 'Specs pequenas são mais fáceis de revisar e de a IA seguir com precisão.',
      },
    ],
  },
  {
    id: 'm4',
    icon: '🎛️',
    title: '4. Personalizando a IA no VS Code',
    summary: 'Instructions, prompt files, agentes, skills, MCP e hooks: quando usar cada um.',
    lessons: [
      {
        id: 'm4-l1',
        title: 'Mapa das personalizações',
        body: `## Mapa das personalizações

| Tipo | Arquivo | Quando entra no contexto | Use para |
|---|---|---|---|
| Instruções do projeto | \`.github/copilot-instructions.md\` ou \`AGENTS.md\` | **sempre** | convenções gerais, comandos de build |
| Instruções por arquivo | \`.github/instructions/*.instructions.md\` (\`applyTo\`) | quando o arquivo casa com o glob | regras de testes, de CSS, de uma pasta |
| Prompt files | \`.github/prompts/*.prompt.md\` | quando você chama \`/nome\` | tarefas repetitivas com um prompt pronto |
| Agentes personalizados | \`.github/agents/*.agent.md\` | quando você escolhe o agente | um papel (planejador, revisor) com ferramentas próprias |
| Skills | \`.github/skills/<nome>/SKILL.md\` | sob demanda (nome+descrição sempre; corpo quando combina) | fluxos com passos, scripts e arquivos de apoio |
| MCP | \`.vscode/mcp.json\` | quando a ferramenta é chamada | acessar APIs, bancos, docs internos |
| Hooks | configuração do agente | em eventos (antes/depois de ferramenta etc.) | automações determinísticas (lint, bloqueios) |

**Regra prática:** convenção → *instructions*. Fluxo sob demanda → *skill*. Papel → *agente*. Serviço externo → *MCP*. Ação automática → *hook*.

Valide uma personalização abrindo **um chat novo**: estar no contexto não garante obediência.`,
      },
      {
        id: 'm4-l2',
        title: 'Instructions',
        body: `## Instructions

### Sempre ativas
\`.github/copilot-instructions.md\` (ou \`AGENTS.md\`, formato aberto compartilhado entre ferramentas). Não precisam de frontmatter.

### Por padrão de arquivo
\`\`\`markdown
---
applyTo: "**/*.test.ts"
description: Convenções para arquivos de teste
---
- Use Arrange / Act / Assert.
- Cada CA da spec aparece no nome de um teste.
\`\`\`

### Dicas
- **Curtas e objetivas.** Tudo aqui ocupa a janela de contexto em **toda** conversa.
- Uma regra por linha, no imperativo.
- Não repita o que o linter já garante.
- Instruções não se aplicam ao autocompletar inline enquanto você digita, só ao chat/agente.

Abra \`src/main.ts\` e rode \`/contexto\` no chat: a instrução \`typescript.instructions.md\` aparece porque o \`applyTo\` casa.`,
        tryIt: [
          { label: 'Abrir src/main.ts', cmd: 'src/main.ts', where: 'open' },
          { label: '/contexto', cmd: '/contexto', where: 'chat' },
        ],
      },
      {
        id: 'm4-l3',
        title: 'Prompt files e agentes',
        body: `## Prompt files

Prompts reutilizáveis, chamados com \`/nome\` no chat.

\`\`\`markdown
---
description: Cria uma spec a partir de uma descrição
agent: agent
---
Crie a spec usando .specify/templates/spec-template.md.
Funcionalidade: \${input:funcionalidade:descreva a funcionalidade}
\`\`\`

- \`\${input:nome:dica}\` pede um valor; \`#file\` referencia o arquivo aberto.

## Agentes personalizados (.agent.md)

Definem um **papel**: instruções + ferramentas permitidas + modelo + *handoffs* para outro agente.

\`\`\`markdown
---
description: Planejador. Gera planos, nunca edita código.
tools: ['search', 'fetch']
handoffs:
  - label: Implementar
    agent: agent
---
\`\`\`

Ótimo para separar "quem planeja" de "quem implementa".`,
        tryIt: [
          { label: '/especificar (prompt file)', cmd: '/especificar app de receitas', where: 'chat' },
          { label: 'Abrir o agente planejador', cmd: '.github/agents/planejador.agent.md', where: 'open' },
        ],
      },
      {
        id: 'm4-l4',
        title: 'Skills',
        body: `## Skills

Uma skill é uma **pasta** com \`SKILL.md\` e, se quiser, scripts, modelos e exemplos.

\`\`\`
.github/skills/escrever-spec/
  SKILL.md
  exemplo-bom.md
\`\`\`

\`\`\`markdown
---
name: escrever-spec            # obrigatório: minúsculas, números, hífens; igual ao nome da pasta (máx. 64)
description: Escreve ou revisa uma spec. Use quando... # obrigatório (máx. 1024): é o que faz a skill ser achada
argument-hint: descreva a funcionalidade             # opcional
user-invocable: true                                  # opcional: aparece no menu /
disable-model-invocation: false                       # opcional: true = só manual
---
\`\`\`

### Carregamento progressivo
1. Sempre: só **nome + descrição** (barato).
2. Quando a tarefa combina: o **corpo** do SKILL.md.
3. Só se necessário: os **arquivos referenciados**.

Por isso a **descrição** é a parte mais importante: diga o que faz **e quando usar**.

O editor deste app valida o frontmatter em tempo real. Crie uma skill pela barra **Personalização da IA** e veja os avisos.`,
        tryIt: [
          { label: 'Abrir skill escrever-spec', cmd: '.github/skills/escrever-spec/SKILL.md', where: 'open' },
          { label: '/escrever-spec', cmd: '/escrever-spec lista de compras', where: 'chat' },
        ],
      },
      {
        id: 'm4-l5',
        title: 'MCP e hooks',
        body: `## MCP (Model Context Protocol)

Servidores MCP dão **ferramentas** ao agente: consultar banco, ler docs internos, abrir tickets.

\`\`\`json
{
  "servers": {
    "docs-internos": { "type": "http", "url": "http://intranet.local/mcp" },
    "banco-local": { "type": "stdio", "command": "npx", "args": ["-y", "@exemplo/mcp-postgres"] }
  }
}
\`\`\`

Em ambiente on-premise, prefira servidores MCP **internos** e revise as permissões de cada ferramenta.

## Hooks

Comandos que rodam em **eventos do agente** (antes/depois de usar uma ferramenta, ao terminar). São determinísticos: bons para rodar lint, formatar, ou bloquear comandos perigosos. Use quando a regra **não pode** depender de a IA "lembrar".`,
        tryIt: [{ label: 'Abrir .vscode/mcp.json', cmd: '.vscode/mcp.json', where: 'open' }],
      },
    ],
    quiz: [
      {
        q: 'Você quer que TODA conversa siga "responda em português e use pnpm". Use:',
        options: ['Uma skill', 'copilot-instructions.md / AGENTS.md', 'Um servidor MCP', 'Um hook'],
        answer: 1,
        explain: 'Convenções sempre ativas vão nas instruções do projeto.',
      },
      {
        q: 'Qual campo do SKILL.md decide se a skill será encontrada?',
        options: ['argument-hint', 'description', 'tools', 'applyTo'],
        answer: 1,
        explain: 'O modelo vê nome + descrição primeiro; a descrição diz o que faz e quando usar.',
      },
      {
        q: 'Regras só para arquivos de teste ficam melhor em:',
        options: ['*.instructions.md com applyTo: "**/*.test.ts"', 'README.md', 'mcp.json', 'constitution.md'],
        answer: 0,
        explain: 'applyTo aplica a instrução só quando o arquivo casa com o padrão.',
      },
      {
        q: 'Para a IA consultar o banco de dados interno, use:',
        options: ['Uma instrução', 'Um servidor MCP', 'Um prompt file', 'A constituição'],
        answer: 1,
        explain: 'MCP expõe ferramentas externas ao agente.',
      },
      {
        q: 'O nome da skill na pasta .github/skills/gerar-testes/ deve ser:',
        options: ['Gerar Testes', 'gerar_testes', 'gerar-testes', 'qualquer um'],
        answer: 2,
        explain: 'Minúsculas, números e hífens, igual ao nome da pasta.',
      },
    ],
  },
  {
    id: 'm5',
    icon: '💬',
    title: '5. Prompts, contexto e tokens',
    summary: 'Anatomia de um bom prompt, janela de contexto, tokens e tokens por segundo.',
    lessons: [
      {
        id: 'm5-l1',
        title: 'Anatomia de um bom prompt',
        body: `## Anatomia de um bom prompt

1. **Objetivo**: o que e para quem.
2. **Contexto**: arquivos, spec, estado atual.
3. **Critérios de aceitação**: como saber que ficou certo.
4. **Restrições**: o que NÃO fazer.
5. **Formato de saída**: diff, lista, markdown, só código.

### Exemplo
❌ "arruma o login"

✅ "Em \`src/login.ts\`, a validação aceita e-mail sem '@'. Corrija para rejeitar e-mails inválidos e senhas com menos de 8 caracteres, mostrando a mensagem abaixo do campo. Não adicione bibliotecas. Escreva 3 testes (e-mail inválido, senha curta, caso válido). Responda só com o diff."

### Técnicas úteis
- **Peça para perguntar**: "se faltar informação, pergunte antes".
- **Peça um plano primeiro**: "liste os passos e espere minha confirmação".
- **Dê exemplos** do formato que espera (few-shot).
- **Um pedido por vez**: tarefas grandes viram uma lista (tasks.md!).
- **Referencie em vez de colar**: \`#file\`, spec, constituição.

Compare prompts lado a lado no **Prompt Lab**.`,
        tryIt: [{ label: 'Abrir o Prompt Lab', cmd: 'lab://prompt', where: 'tab' }],
      },
      {
        id: 'm5-l2',
        title: 'Contexto e janela de contexto',
        body: `## Contexto

Tudo o que o modelo "vê" numa chamada:

\`\`\`
[prompt de sistema] + [instructions] + [constituição] + [índice de skills]
+ [skills carregadas] + [spec ativa] + [arquivo aberto] + [histórico] + [sua pergunta]
\`\`\`

- O que **não está** no contexto, o modelo **não sabe**. Ele não lembra de conversas anteriores.
- A **janela de contexto** é o limite (ex.: 8k, 32k, 128k tokens), somando entrada **e** saída.
- Mais contexto = mais memória de GPU (KV cache) e **prefill** mais lento.
- Contexto demais ou irrelevante **dilui a atenção**: o modelo erra mais.

### Boas práticas
- Mantenha instructions curtas.
- Use skills (carregamento progressivo) para conhecimento grande.
- Comece conversa nova (\`/limpar\`) ao trocar de assunto.
- Coloque decisões em arquivos (spec, plano), não só no chat.

Veja a barra de contexto embaixo do chat e rode \`/contexto\`.`,
        tryIt: [
          { label: '/contexto', cmd: '/contexto', where: 'chat' },
          { label: 'Abrir Parâmetros SDD', cmd: 'sdd://params', where: 'tab' },
        ],
      },
      {
        id: 'm5-l3',
        title: 'Tokens',
        body: `## O que é um token

Modelos não leem letras nem palavras: leem **tokens**, pedaços de texto definidos pelo tokenizador do modelo.

- Em inglês, ~4 caracteres por token. Em **português**, costuma ser um pouco mais (acentos e palavras longas quebram mais).
- Código tem muitos símbolos: \`{ } ( ) ;\` costumam ser tokens próprios.
- Cada modelo tem seu tokenizador: o mesmo texto gera contagens diferentes.

### Por que importa
- **Limite**: a janela de contexto é medida em tokens.
- **Velocidade**: o tempo de resposta cresce com tokens gerados.
- **Custo**: em servidores compartilhados, tokens = uso de GPU.

Veja como o texto é dividido no **laboratório de tokens**.`,
        tryIt: [{ label: 'Abrir laboratório de tokens', cmd: 'lab://tokens', where: 'tab' }],
      },
      {
        id: 'm5-l4',
        title: 'Tokens por segundo',
        body: `## Tokens por segundo (tokens/s)

Mede a **velocidade de geração**. Uma resposta tem duas fases:

1. **Prefill**: o modelo lê o prompt inteiro. Resulta no **tempo até o primeiro token (TTFT)**. Cresce com o tamanho do contexto.
2. **Decode**: gera um token por vez. Aqui se mede o **tokens/s**.

\`\`\`
tempo total ≈ TTFT + (tokens gerados ÷ tokens/s)
\`\`\`

Ex.: resposta de 600 tokens a 20 tokens/s ≈ 30 s. A 60 tokens/s ≈ 10 s.

### O que influencia (on-premise)
- **Tamanho do modelo** (7B é bem mais rápido que 70B).
- **Quantização** (Q4 é mais rápido e usa menos memória que FP16, com pequena perda de qualidade).
- **GPU / VRAM** e largura de banda de memória.
- **Contexto** longo deixa o prefill mais lento.
- **Concorrência**: vários usuários no mesmo servidor (vLLM faz batching para isso).

### Na prática
- < 10 tokens/s: lento para chat.
- 15–30 tokens/s: confortável para leitura.
- 50+ tokens/s: parece instantâneo.

No modo simulado, mude a velocidade em **Configurações do copiloto** e compare.`,
        tryIt: [
          { label: 'Configurar velocidade', cmd: 'copiloto://settings', where: 'tab' },
          { label: 'Perguntar sobre tokens/s', cmd: 'O que são tokens por segundo?', where: 'chat' },
        ],
      },
    ],
    quiz: [
      {
        q: 'O que é TTFT?',
        options: ['Total de tokens', 'Tempo até o primeiro token', 'Tipo de tokenizador', 'Temperatura'],
        answer: 1,
        explain: 'É o tempo de prefill: o modelo lê o prompt antes de começar a responder.',
      },
      {
        q: 'Uma resposta de 900 tokens a 30 tokens/s leva cerca de:',
        options: ['3 s', '30 s', '300 s', '0,3 s'],
        answer: 1,
        explain: '900 ÷ 30 = 30 segundos (mais o TTFT).',
      },
      {
        q: 'Qual elemento NÃO faz parte de um bom prompt?',
        options: ['Objetivo claro', 'Critérios de aceitação', 'Restrições', 'Deixar tudo em aberto para a IA decidir'],
        answer: 3,
        explain: 'Deixar em aberto gera suposições. Seja explícito no que importa.',
      },
      {
        q: 'Mais contexto sempre melhora a resposta?',
        options: ['Sim, sempre', 'Não: contexto irrelevante dilui a atenção e deixa mais lento', 'Só em inglês', 'Só com temperatura alta'],
        answer: 1,
        explain: 'Contexto relevante ajuda; contexto em excesso atrapalha.',
      },
      {
        q: 'O que mais acelera a geração em infraestrutura local?',
        options: ['Aumentar a temperatura', 'Usar um modelo menor/quantizado numa GPU adequada', 'Escrever prompts em maiúsculas', 'Aumentar a janela de contexto'],
        answer: 1,
        explain: 'Tamanho do modelo, quantização e hardware dominam os tokens/s.',
      },
    ],
  },
  {
    id: 'm6',
    icon: '👥',
    title: '6. SDD em equipe e CI/CD',
    summary: 'Branch por spec, revisão de spec antes do código e validação no pipeline.',
    lessons: [
      {
        id: 'm6-l1',
        title: 'Fluxo em equipe',
        body: `## SDD em equipe

### Constituição compartilhada
- Tem **donos** nomeados; muda por PR, com acordo do time; versionada com o código.
- Pode existir em níveis: **organização** + **time**.

### Uma branch por spec
\`\`\`
branch 001-upload → spec → revisão → plano → revisão → tarefas → implementação (commits) → PR → merge
\`\`\`

### Revisões
- **Revise a spec antes do código**: é onde produto, design, front e back alinham premissas.
- **Code review guiado por spec**: os critérios de aceitação viram checklist objetivo do PR.
- Mantenha \`plan.md\` sincronizado com o código.

### Pessoas
- Defina um **dono por spec** e faça rodízio para espalhar conhecimento.
- Conflito entre specs? A **constituição arbitra**; registre a decisão.
- Onboarding: constituição → specs principais → planos → tarefas pequenas.`,
      },
      {
        id: 'm6-l2',
        title: 'CI/CD guiado por spec',
        body: `## Validando specs no pipeline

Exemplos de verificações (scripts escritos pelo time, não fazem parte do Spec Kit):

\`\`\`yaml
# .github/workflows/spec.yml
name: spec-check
on: pull_request
jobs:
  spec:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Spec tem as seções obrigatórias
        run: |
          for f in specs/*/spec.md; do
            for s in "## Resumo" "## Critérios de aceitação" "## Requisitos funcionais"; do
              grep -q "$s" "$f" || { echo "::error file=$f::faltando $s"; exit 1; }
            done
            ! grep -q "PRECISA ESCLARECER" "$f" || { echo "::error file=$f::spec com pendências"; exit 1; }
          done
      - name: Todo CA tem teste
        run: node scripts/check-ca-coverage.mjs
\`\`\`

### Outras ideias
- Gerar issues a partir de \`tasks.md\`.
- Template de PR com link para a spec e checklist dos critérios.
- Métrica: % de critérios de aceitação com teste.
- Auditoria de *drift*: código mudou e a spec não?
- Versionar specs com tags e manter um changelog.`,
      },
      {
        id: 'm6-l3',
        title: 'IA responsável e on-premise',
        body: `## Boas práticas de uso de IA

- **Você é o autor**: revise tudo o que a IA gera, como revisaria um colega.
- **Testes primeiro** para o que importa: critérios de aceitação viram testes.
- **Mudanças pequenas**: PRs pequenos são revisáveis.
- **Nada de segredos** em prompts, instructions ou specs.
- **Rastreabilidade**: commits e PRs ligados à spec e às tarefas.

### Por que on-premise
- Código e dados **não saem** da sua infraestrutura.
- Controle de **modelo, versão e custos**.
- Conformidade (LGPD, contratos com clientes).

### Cuidados
- Modelos locais menores erram mais: SDD compensa dando **contexto estruturado**.
- Monitore uso e desempenho (tokens/s, fila).
- Revise licenças dos modelos.`,
      },
    ],
    quiz: [
      {
        q: 'Quando a spec deve ser revisada pelo time?',
        options: ['Depois do merge', 'Antes do código', 'Nunca', 'Só se der bug'],
        answer: 1,
        explain: 'Revisar a spec antes alinha premissas e evita retrabalho.',
      },
      {
        q: 'Uma boa verificação de CI para SDD é:',
        options: ['Bloquear specs com [PRECISA ESCLARECER]', 'Apagar specs antigas', 'Desligar testes', 'Ignorar o plano'],
        answer: 0,
        explain: 'Spec com pendências não deveria virar código.',
      },
      {
        q: 'Qual é uma vantagem de rodar o assistente on-premise?',
        options: ['Não precisa revisar o código', 'Código e prompts não saem da infraestrutura da empresa', 'É sempre mais rápido que a nuvem', 'Dispensa SDD'],
        answer: 1,
        explain: 'Privacidade e controle; revisão e boas práticas continuam necessárias.',
      },
    ],
  },
];
