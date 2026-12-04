// Modelos de artefatos de SDD, inspirados no GitHub Spec Kit (github.com/github/spec-kit)
// e na documentação de personalização de IA do VS Code. Todos editáveis pelo aluno.

export const constitutionTemplate = `# Constituição do projeto

> Princípios inegociáveis. O copiloto consulta este arquivo em toda resposta
> e o comando /speckit-analyze verifica se spec, plano e tarefas respeitam estes itens.
> Atenção: a constituição **orienta** a IA; quem garante o cumprimento é a revisão humana e o CI.

## 1. Qualidade
- Toda funcionalidade nasce de uma spec aprovada em \`specs/NNN-nome/spec.md\`.
- Cada critério de aceitação precisa de pelo menos um teste.
- Mudanças pequenas e revisáveis: um PR por tarefa ou fase.

## 2. Stack e dependências
- Frontend em TypeScript. Não adicionar framework novo sem registrar no plano (seção "Alternativas").
- Preferir APIs nativas do navegador a bibliotecas pequenas.

## 3. Segurança e privacidade
- Nenhum segredo no código. Nenhum dado pessoal enviado para serviços externos.
- O assistente de IA roda **on-premise**; prompts e código não saem da infraestrutura local.

## 4. Acessibilidade e UX
- Seguir WCAG 2.1 AA: contraste, foco visível, navegação por teclado.

## 5. Processo
- Planejar antes de implementar: spec → clarify → plan → tasks → analyze → implement.
- Quando houver ambiguidade, a IA pergunta antes de supor.

## Governança
- Dono: time de arquitetura. Alterações via PR com aprovação de 2 pessoas.
- Versão: 1.0.0 · Ratificada em: AAAA-MM-DD
`;

export const specTemplate = (name = '[NOME DA FUNCIONALIDADE]', desc = '[descrição em linguagem natural]') => `# Spec: ${name}

**Status:** Rascunho · **Branch:** \`NNN-${slug(name)}\` · **Criada em:** ${today()}

> A spec descreve **o quê** e **por quê**. Nada de stack, framework ou banco de dados aqui:
> isso vai para o \`plan.md\`.

## Resumo
${desc}

## Histórias de usuário
- **US1 (P1):** Como [persona], quero [ação] para [benefício].
- **US2 (P2):** Como [persona], quero [ação] para [benefício].

## Critérios de aceitação
- **CA1:** Dado [contexto], quando [ação], então [resultado observável].
- **CA2:** Dado [contexto], quando [ação], então [resultado observável].

## Requisitos funcionais
- **RF-001:** O sistema DEVE [capacidade].
- **RF-002:** O sistema DEVE [capacidade]. [PRECISA ESCLARECER: limite? formato?]

## Requisitos não funcionais
- **RNF-001:** Desempenho: [ex.: resposta em até 200 ms para 95% das ações].
- **RNF-002:** Acessibilidade: WCAG 2.1 AA.

## Casos de borda
- O que acontece quando [entrada vazia / limite excedido / sem rede]?

## Fora de escopo
- [o que conscientemente NÃO será feito agora]

## Entidades principais (se houver dados)
- **[Entidade]:** o que representa, atributos-chave (sem tipos de banco).

## Checklist de revisão
- [ ] Sem detalhes de implementação
- [ ] Requisitos testáveis e sem ambiguidade
- [ ] Nenhum ponto pendente de esclarecimento
- [ ] Escopo cabe em uma entrega (spec com menos de ~300 linhas)
`;

export const planTemplate = (name = '[NOME DA FUNCIONALIDADE]') => `# Plano de implementação: ${name}

**Spec:** [spec.md](./spec.md) · **Data:** ${today()}

> O plano descreve **como**. Ele muda quando a abordagem técnica muda; a spec permanece estável.

## Contexto técnico
- **Linguagem/versão:** TypeScript 5
- **Dependências principais:** [ex.: React 19]
- **Armazenamento:** [ex.: localStorage]
- **Testes:** [ex.: Vitest + Testing Library]
- **Plataforma alvo:** navegador
- **Restrições:** [ex.: funcionar offline]

## Checagem da constituição
| Princípio | Atende? | Observação |
|---|---|---|
| Spec aprovada antes do código | ✅ | |
| Teste por critério de aceitação | ✅ | |
| Sem dependências novas não justificadas | ⚠️ | justificar abaixo |

## Arquitetura
\`\`\`
src/
  components/   # UI
  services/     # regras de negócio puras (testáveis)
  storage/      # persistência
tests/
\`\`\`

## Decisões e alternativas
| Decisão | Escolha | Alternativas consideradas | Motivo |
|---|---|---|---|
| Estado | [ex.: useReducer] | Redux, Zustand | simplicidade |

## Artefatos gerados nesta fase
- \`research.md\` — pesquisas e decisões técnicas
- \`data-model.md\` — entidades, campos e validações
- \`contracts/\` — contratos de API/eventos
- \`quickstart.md\` — como validar a funcionalidade manualmente

## Sequência de implementação
1. Fase 1 — Setup
2. Fase 2 — Fundamentos (modelos, serviços)
3. Fase 3 — US1 (MVP)
4. Fase 4 — US2
5. Fase 5 — Polimento, acessibilidade, docs

## Premissas e questões em aberto
- [premissa]
`;

export const tasksTemplate = (name = '[NOME DA FUNCIONALIDADE]') => `# Tarefas: ${name}

**Entrada:** spec.md, plan.md · **Formato:** \`[ID] [P?] [História] Descrição\`
- **[P]** = pode rodar em paralelo (arquivos diferentes, sem dependência)
- Cada tarefa: acionável, testável, de horas a 1 dia.

## Fase 1: Setup
- [ ] T001 Criar estrutura de pastas conforme plan.md
- [ ] T002 [P] Configurar lint e formatação

## Fase 2: Fundamentos (bloqueia as histórias)
- [ ] T003 Criar modelo de dados em src/services/model.ts
- [ ] T004 [P] Escrever testes do modelo em tests/model.test.ts

## Fase 3: US1 — MVP 🎯
- [ ] T005 [US1] Escrever testes para CA1 (devem FALHAR primeiro)
- [ ] T006 [US1] Implementar componente principal
- [ ] T007 [US1] Validar CA1 manualmente seguindo quickstart.md

**Checkpoint:** US1 funciona sozinha e pode ser demonstrada.

## Fase 4: US2
- [ ] T008 [US2] ...

## Fase 5: Polimento
- [ ] T009 [P] Acessibilidade (teclado, contraste)
- [ ] T010 [P] Atualizar README

## Dependências
- Fase 2 depende da Fase 1. US1 e US2 dependem da Fase 2.
`;

export const checklistTemplate = (name = '[NOME]') => `# Checklist de qualidade dos requisitos: ${name}

> "Testes unitários para a spec": avalia se os requisitos estão bem escritos,
> não se o código funciona.

## Completude
- [ ] CHK001 Todos os fluxos principais têm critério de aceitação?
- [ ] CHK002 Os estados de erro estão descritos?

## Clareza
- [ ] CHK003 Termos vagos ("rápido", "fácil") foram quantificados?
- [ ] CHK004 Cada requisito tem um único significado possível?

## Consistência
- [ ] CHK005 Spec e constituição não se contradizem?

## Cobertura de cenários
- [ ] CHK006 Casos de borda (vazio, limite, offline) estão cobertos?
`;

export const researchTemplate = (name = '[NOME]') => `# Pesquisa: ${name}

## Decisão 1: [tema]
- **Decisão:** [o que foi escolhido]
- **Motivo:** [por quê]
- **Alternativas avaliadas:** [o que mais foi considerado e por que não]
`;

export const dataModelTemplate = (name = '[NOME]') => `# Modelo de dados: ${name}

## Entidade: [Nome]
| Campo | Tipo | Obrigatório | Validação |
|---|---|---|---|
| id | string | sim | único |

### Transições de estado
- rascunho → ativo → arquivado
`;

export const quickstartTemplate = (name = '[NOME]') => `# Quickstart: ${name}

Como validar a funcionalidade de ponta a ponta:
1. Rode o projeto.
2. Siga o cenário do CA1 e confira o resultado esperado.
3. Rode os testes: todos devem passar.
`;

export const copilotInstructions = `# Instruções do projeto para o copiloto

Estas instruções são **sempre** incluídas no contexto do chat (equivalente ao
\`.github/copilot-instructions.md\` ou \`AGENTS.md\` no VS Code).

## Sobre o projeto
- Aplicação web em TypeScript, executada só no navegador.

## Como trabalhar
- Siga Spec-Driven Development: não escreva código sem spec e plano aprovados.
- Antes de implementar, liste as tarefas e peça confirmação.
- Faça mudanças pequenas e explique o porquê de cada uma.
- Não adicione dependências novas sem justificar.
- Responda em português do Brasil.

## Estilo de código
- Funções pequenas e puras quando possível.
- Nomes descritivos, sem abreviações obscuras.
`;

export const agentsMd = `# AGENTS.md

Formato aberto e compartilhado entre ferramentas de IA (Copilot, Codex, outros).
O VS Code lê este arquivo como instrução sempre ativa, assim como
\`.github/copilot-instructions.md\`.

- Comando de build: \`npm run build\`
- Comando de testes: \`npm test\`
- Siga a constituição em \`.specify/memory/constitution.md\`.
`;

export const testsInstructions = `---
applyTo: "**/*.test.ts"
description: Convenções para arquivos de teste
---
# Testes
- Use o padrão Arrange / Act / Assert.
- Um comportamento por teste; nome descreve o comportamento esperado.
- Cada critério de aceitação da spec (CA1, CA2...) deve aparecer no nome de um teste.
`;

export const tsInstructions = `---
applyTo: "src/**/*.ts,src/**/*.tsx"
description: Convenções de TypeScript
---
# TypeScript
- \`strict: true\`. Evite \`any\`; prefira \`unknown\` com validação.
- Exporte tipos das entidades a partir de \`src/services/model.ts\`.
`;

export const skillSpec = `---
name: escrever-spec
description: Escreve ou revisa uma spec de funcionalidade (spec.md) seguindo o template do projeto. Use quando o usuário descrever uma funcionalidade nova ou pedir para melhorar uma spec.
argument-hint: descreva a funcionalidade em uma frase
---
# Skill: escrever uma spec

1. Leia a constituição em \`.specify/memory/constitution.md\`.
2. Use o modelo [spec-template.md](../../../.specify/templates/spec-template.md).
3. Foque em **o quê** e **por quê**; nunca cite framework ou banco.
4. Marque toda dúvida com \`[PRECISA ESCLARECER: pergunta]\` (no máximo 3).
5. Escreva critérios de aceitação no formato Dado / Quando / Então.
6. Termine com o checklist de revisão preenchido.
`;

export const skillReview = `---
name: revisar-codigo
description: Revisa um trecho de código comparando com a spec, o plano e a constituição. Use quando o usuário pedir revisão, code review ou análise de qualidade.
---
# Skill: revisão guiada por spec

1. Identifique a spec e as tarefas relacionadas ao arquivo.
2. Para cada critério de aceitação, diga se o código atende, não atende ou não testa.
3. Aponte violações da constituição.
4. Sugira no máximo 5 melhorias, da mais importante para a menos importante.
`;

export const promptSpecify = `---
description: Cria uma spec a partir de uma descrição em linguagem natural
agent: agent
---
Crie a spec da funcionalidade abaixo usando \`.specify/templates/spec-template.md\`.
Foque no quê e no porquê. Marque ambiguidades com [PRECISA ESCLARECER].

Funcionalidade: \${input:funcionalidade:descreva a funcionalidade}
`;

export const promptReview = `---
description: Revisa o arquivo aberto contra a spec
---
Revise #file com a skill \`revisar-codigo\`. Liste problemas por severidade.
`;

export const agentPlanner = `---
description: Agente planejador. Gera planos e tarefas, nunca edita código.
tools: ['search', 'fetch', 'usages']
model: qwen2.5-coder:7b
handoffs:
  - label: Implementar
    agent: agent
    prompt: Implemente as tarefas aprovadas no tasks.md.
---
# Modo Planejador

Você é um arquiteto. Sua tarefa é produzir **planos**, não código.
- Leia spec.md e a constituição.
- Gere plan.md e tasks.md.
- Se algo estiver ambíguo, pergunte antes de planejar.
`;

export const mcpJson = `{
  "servers": {
    "docs-internos": {
      "type": "http",
      "url": "http://intranet.local/mcp"
    },
    "banco-local": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@exemplo/mcp-postgres", "postgres://localhost/app"]
    }
  }
}
`;

export function slug(s: string) {
  return (
    s
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40) || 'funcionalidade'
  );
}

export function today() {
  return new Date().toISOString().slice(0, 10);
}
