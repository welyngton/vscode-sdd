import { blueprints, genericBlueprint, type Blueprint } from '../content/examples';
import {
  checklistTemplate,
  constitutionTemplate,
  dataModelTemplate,
  planTemplate,
  quickstartTemplate,
  researchTemplate,
  slug,
  specTemplate,
  tasksTemplate,
  today,
} from '../content/templates';
import { useStore } from '../state/store';

export interface CmdOutput {
  /** Resposta (texto que o modo simulado vai "gerar"). */
  text: string;
  files?: Record<string, string>;
  /** Quando há um modelo real conectado, o comando pede ao LLM para escrever o artefato. */
  llm?: { instruction: string; writeTo?: string; codeBlocks?: boolean };
  open?: string;
  feature?: string;
  /** Comando bloqueado por um "portão" de SDD. */
  blocked?: boolean;
}

export interface SlashCommand {
  name: string;
  description: string;
  hint?: string;
  phase?: number;
  run: (args: string) => CmdOutput;
}

const MARKER = /\[PRECISA ESCLARECER:[^\]]*\]/g;

// ---------- leitura de estado ----------

function files() {
  return useStore.getState().files;
}

function feature(): string | null {
  return useStore.getState().activeFeature;
}

function featurePath(f: string, name: string) {
  return `specs/${f}/${name}`;
}

export function blueprintFromSpec(spec: string): Blueprint {
  const id = /<!-- blueprint: (\S+) -->/.exec(spec)?.[1];
  const bp = blueprints.find((b) => b.id === id);
  if (bp) return bp;
  const summary = /## Resumo\s*\n+([^\n]+)/.exec(spec)?.[1] ?? 'nova funcionalidade';
  return genericBlueprint(summary.replace(/\.$/, ''));
}

export function answersFromSpec(spec: string): string[] {
  return [...spec.matchAll(/→ R: (.+)/g)].map((m) => m[1].trim());
}

function nextFeatureNumber() {
  const nums = Object.keys(files())
    .map((p) => /^specs\/(\d{3})-/.exec(p)?.[1])
    .filter(Boolean)
    .map(Number);
  return String((nums.length ? Math.max(...nums) : 0) + 1).padStart(3, '0');
}

// ---------- renderização dos artefatos a partir de um blueprint ----------

export function renderSpec(bp: Blueprint, branch: string, answers: string[] | null) {
  let i = 0;
  const functional = bp.functional.map((rf) =>
    rf.replace(MARKER, () => {
      const a = answers?.[i++];
      return a ? `(esclarecido: ${a})` : `[PRECISA ESCLARECER: ${bp.questions[i - 1]?.q ?? 'detalhe'}]`;
    }),
  );
  const clar = answers
    ? `\n## Esclarecimentos\n\n### Sessão ${today()}\n${bp.questions.map((q, k) => `- P: ${q.q} → R: ${answers[k] ?? q.options[q.recommended]}`).join('\n')}\n`
    : '';
  return `<!-- blueprint: ${bp.id} -->
# Spec: ${bp.title}

**Status:** ${answers ? 'Esclarecida' : 'Rascunho'} · **Branch:** \`${branch}\` · **Criada em:** ${today()}

> Esta spec descreve **o quê** e **por quê**. Stack e arquitetura ficam no \`plan.md\`.

## Resumo

${bp.summary}

## Histórias de usuário
${bp.stories.map((s) => `- **${s.split(':')[0]}:**${s.slice(s.indexOf(':') + 1)}`).join('\n')}

## Critérios de aceitação
${bp.criteria.map((s) => `- **${s.split(':')[0]}:**${s.slice(s.indexOf(':') + 1)}`).join('\n')}

## Requisitos funcionais
${functional.map((s) => `- **${s.split(':')[0]}:**${s.slice(s.indexOf(':') + 1)}`).join('\n')}

## Requisitos não funcionais
${bp.nonFunctional.map((s) => `- **${s.split(':')[0]}:**${s.slice(s.indexOf(':') + 1)}`).join('\n')}

## Casos de borda
${bp.edges.map((e) => `- ${e}`).join('\n')}

## Fora de escopo
${bp.outOfScope.map((e) => `- ${e}`).join('\n')}

## Entidades principais
${bp.entities.map((e) => `- ${e}`).join('\n')}
${clar}
## Checklist de revisão
- [x] Sem detalhes de implementação
- [${answers ? 'x' : ' '}] Nenhum ponto pendente de esclarecimento
- [x] Critérios de aceitação testáveis (Dado / Quando / Então)
- [x] Escopo cabe em uma entrega
`;
}

export function renderPlan(bp: Blueprint, answers: string[]) {
  return `# Plano de implementação: ${bp.title}

**Spec:** [spec.md](./spec.md) · **Data:** ${today()}

## Resumo técnico
${bp.summary} A abordagem prioriza regras de negócio puras (testáveis) separadas da interface.

## Contexto técnico
${bp.stack.map((s) => `- **${s.label}:** ${s.value}`).join('\n')}
- **Plataforma alvo:** navegador moderno

## Checagem da constituição
| Princípio | Atende? | Observação |
|---|---|---|
| Spec aprovada antes do código | ✅ | spec.md esclarecida |
| Teste por critério de aceitação | ✅ | ver tests/ |
| Sem dependências novas não justificadas | ✅ | só APIs nativas |
| Acessibilidade WCAG 2.1 AA | ✅ | foco visível, aria-live |
| IA on-premise, nenhum dado sai da máquina | ✅ | sem serviços externos |

## Estrutura
\`\`\`
${bp.structure}
\`\`\`

## Decisões e alternativas
| Decisão | Escolha | Alternativas | Motivo |
|---|---|---|---|
${bp.decisions.map((d) => `| ${d.decision} | ${d.choice} | ${d.alternatives} | ${d.why} |`).join('\n')}

## Decisões vindas do clarify
${bp.questions.map((q, i) => `- ${q.q} → **${answers[i] ?? q.options[q.recommended]}**`).join('\n')}

## Sequência
${bp.phases.map((p, i) => `${i + 1}. ${p.title}`).join('\n')}

## Artefatos desta fase
- [research.md](./research.md) · [data-model.md](./data-model.md) · [quickstart.md](./quickstart.md) · [contracts/](./contracts/README.md)
`;
}

export function renderTasks(bp: Blueprint, done = false) {
  let out = `# Tarefas: ${bp.title}\n\n**Entrada:** spec.md, plan.md · **Formato:** \`[ID] [P?] [História] Descrição\`\n\n`;
  for (const p of bp.phases) {
    out += `## ${p.title}\n${p.items.map((t) => `- [${done ? 'x' : ' '}] ${t}`).join('\n')}\n`;
    if (p.checkpoint) out += `\n**Checkpoint:** ${p.checkpoint}\n`;
    out += '\n';
  }
  out += `## Dependências\n- Cada fase depende da anterior. Tarefas [P] da mesma fase podem ser feitas em paralelo.\n`;
  return out;
}

// ---------- comandos ----------

function needSpec(cmd: string): CmdOutput | null {
  const f = feature();
  if (!f || !files()[featurePath(f, 'spec.md')])
    return {
      blocked: true,
      text: `⛔ **${cmd}** precisa de uma spec ativa.\n\nComece com \`/speckit-specify <descrição da funcionalidade>\`. Em SDD, cada etapa usa o artefato da etapa anterior como entrada.`,
    };
  return null;
}

export const speckitCommands: SlashCommand[] = [
  {
    name: 'speckit-constitution',
    phase: 0,
    description: 'Cria ou atualiza os princípios inegociáveis do projeto',
    hint: 'princípios (ex.: testes obrigatórios, sem dependências novas)',
    run: (args) => {
      const path = '.specify/memory/constitution.md';
      const current = files()[path] ?? constitutionTemplate;
      if (!args.trim())
        return {
          text: `📜 A constituição está em \`${path}\` e já é enviada ao copiloto como contexto.\n\nPara adicionar princípios, rode por exemplo:\n\`/speckit-constitution todo código precisa de teste; não usar bibliotecas pagas\`\n\nDica: princípios bons são **específicos e verificáveis**. "Código de qualidade" não ajuda; "cobertura mínima de 80%" ajuda.`,
          open: path,
        };
      const items = args.split(/;|\n/).map((s) => s.trim()).filter(Boolean);
      const add = `\n## Princípios adicionados em ${today()}\n${items.map((s) => `- ${s.charAt(0).toUpperCase() + s.slice(1)}`).join('\n')}\n`;
      const updated = current.replace(/\n## Governança/, add + '\n## Governança');
      return {
        text: `📜 Constituição atualizada com ${items.length} princípio(s):\n${items.map((s) => `- ${s}`).join('\n')}\n\nA partir de agora, \`/speckit-plan\` e \`/speckit-analyze\` vão checar esses itens.`,
        files: { [path]: updated.includes(add) ? updated : current + add },
        open: path,
        llm: {
          instruction: `Atualize a constituição abaixo incorporando estes princípios: ${args}. Mantenha as seções existentes, deixe cada princípio específico e verificável. Responda SOMENTE com o markdown completo do arquivo.\n\n${current}`,
          writeTo: path,
        },
      };
    },
  },
  {
    name: 'speckit-specify',
    phase: 1,
    description: 'Cria a spec (o quê e por quê) de uma funcionalidade',
    hint: 'descreva a funcionalidade',
    run: (args) => {
      const desc = args.trim();
      if (!desc)
        return {
          blocked: true,
          text: '✍️ Descreva a funcionalidade depois do comando. Um bom pedido diz **para quem**, **o que** e **o que está fora do escopo**.\n\nExemplo:\n`/speckit-specify lista de tarefas pessoal no navegador, sem login, com filtros abertas/concluídas; fora de escopo: datas`',
        };
      const words = desc.split(/\s+/).length;
      const bp =
        blueprints.find((b) => desc === b.goodPrompt || desc === b.badPrompt || desc.toLowerCase().includes(b.title.toLowerCase())) ??
        genericBlueprint(desc);
      const num = nextFeatureNumber();
      const dir = `${num}-${slug(bp.id === 'generico' ? bp.title : bp.id)}`;
      const spec = renderSpec(bp, dir, null);
      const markers = (spec.match(MARKER) ?? []).length;
      const tip =
        words < 8
          ? `\n\n⚠️ **Seu pedido tem só ${words} palavras.** Com pouco contexto, a IA preenche lacunas com suposições. Veja quantos \`[PRECISA ESCLARECER]\` surgiram. Compare com o Prompt Lab (menu Aprender).`
          : '';
      return {
        feature: dir,
        open: featurePath(dir, 'spec.md'),
        files: {
          [featurePath(dir, 'spec.md')]: spec,
          [featurePath(dir, 'checklists/requirements.md')]: checklistTemplate(bp.title),
        },
        text: `📝 Criei a spec em \`specs/${dir}/spec.md\` (branch \`${dir}\`).\n\n- ${bp.stories.length} histórias de usuário\n- ${bp.criteria.length} critérios de aceitação\n- ${bp.functional.length} requisitos funcionais\n- **${markers} ponto(s) para esclarecer**\n\nRepare: a spec não fala de framework nem de banco. Isso é decidido no plano.\n\n**Próximo passo:** \`/speckit-clarify\` para resolver as ambiguidades antes de planejar.${tip}`,
        llm: {
          instruction: `Escreva a spec da funcionalidade descrita abaixo seguindo EXATAMENTE este modelo (em português). Foque no quê e no porquê, sem stack técnica. Marque até 3 dúvidas com [PRECISA ESCLARECER: pergunta]. Responda SOMENTE com o markdown do arquivo.\n\nFuncionalidade: ${desc}\n\nModelo:\n${specTemplate(bp.title, desc)}`,
          writeTo: featurePath(dir, 'spec.md'),
        },
      };
    },
  },
  {
    name: 'speckit-clarify',
    phase: 2,
    description: 'Faz perguntas sobre ambiguidades e atualiza a spec',
    hint: '"aceitar" ou respostas: 1=A 2=B',
    run: (args) => {
      const gate = needSpec('/speckit-clarify');
      if (gate) return gate;
      const f = feature()!;
      const path = featurePath(f, 'spec.md');
      const spec = files()[path];
      const bp = blueprintFromSpec(spec);
      if (!spec.match(MARKER))
        return { text: '✅ A spec não tem pontos pendentes. Pode seguir para `/speckit-plan`.', open: path };
      const a = args.trim().toLowerCase();
      if (!a) {
        const qs = bp.questions
          .map(
            (q, i) =>
              `**${i + 1}. ${q.q}**\n${q.options.map((o, k) => `   ${String.fromCharCode(65 + k)}) ${o}${k === q.recommended ? '  ⭐ recomendado' : ''}`).join('\n')}`,
          )
          .join('\n\n');
        return {
          text: `🔍 Encontrei ${bp.questions.length} ambiguidade(s) na spec:\n\n${qs}\n\nResponda com \`/speckit-clarify 1=A 2=B\` (ou texto livre: \`1=30 itens\`), ou \`/speckit-clarify aceitar\` para usar as recomendações.\n\nPor que isso importa: cada dúvida não resolvida vira uma **suposição** da IA no código.`,
          open: path,
        };
      }
      const answers = bp.questions.map((q, i) => {
        if (a === 'aceitar' || a === 'aceito') return q.options[q.recommended];
        const m = new RegExp(`(?:^|\\s)${i + 1}\\s*=\\s*([^\\s].*?)(?=\\s+\\d+\\s*=|$)`).exec(args.trim());
        if (!m) return q.options[q.recommended];
        const v = m[1].trim();
        if (/^[a-e]$/i.test(v)) return q.options[v.toUpperCase().charCodeAt(0) - 65] ?? q.options[q.recommended];
        return v;
      });
      return {
        text: `✅ Spec atualizada com as respostas:\n${bp.questions.map((q, i) => `- ${q.q} → **${answers[i]}**`).join('\n')}\n\nAs respostas ficam registradas na seção **Esclarecimentos** da spec, para quem chegar depois entender as decisões.\n\n**Próximo passo:** \`/speckit-plan\`.`,
        files: { [path]: renderSpec(bp, f, answers) },
        open: path,
      };
    },
  },
  {
    name: 'speckit-plan',
    phase: 3,
    description: 'Gera o plano técnico (como): stack, arquitetura, pesquisa e modelo de dados',
    hint: 'restrições técnicas (opcional)',
    run: (args) => {
      const gate = needSpec('/speckit-plan');
      if (gate) return gate;
      const f = feature()!;
      const spec = files()[featurePath(f, 'spec.md')];
      const { sdd } = useStore.getState();
      if (sdd.enabled && sdd.requireClarify && MARKER.test(spec)) {
        MARKER.lastIndex = 0;
        return {
          blocked: true,
          text: '⛔ A spec ainda tem `[PRECISA ESCLARECER]`. Rode `/speckit-clarify` antes de planejar.\n\n(Você pode desligar este portão em **Parâmetros SDD → Exigir clarify antes do plano**, mas planejar em cima de suposições costuma gerar retrabalho.)',
        };
      }
      MARKER.lastIndex = 0;
      const bp = blueprintFromSpec(spec);
      const answers = answersFromSpec(spec);
      const extra = args.trim() ? `\n## Restrições informadas\n- ${args.trim()}\n` : '';
      const plan = renderPlan(bp, answers) + extra;
      return {
        open: featurePath(f, 'plan.md'),
        files: {
          [featurePath(f, 'plan.md')]: plan,
          [featurePath(f, 'research.md')]: researchTemplate(bp.title).replace('[tema]', bp.decisions[0]?.decision ?? 'stack').replace('[o que foi escolhido]', bp.decisions[0]?.choice ?? '').replace('[por quê]', bp.decisions[0]?.why ?? '').replace('[o que mais foi considerado e por que não]', bp.decisions[0]?.alternatives ?? ''),
          [featurePath(f, 'data-model.md')]: dataModelTemplate(bp.title).replace('[Nome]', bp.entities[0]?.split(':')[0] ?? 'Entidade'),
          [featurePath(f, 'quickstart.md')]: quickstartTemplate(bp.title).replace('Siga o cenário do CA1', `Siga o cenário: ${bp.criteria[0]?.split(': ').slice(1).join(': ') ?? 'CA1'}`),
          [featurePath(f, 'contracts/README.md')]: `# Contratos\n\nEsta funcionalidade não expõe API externa. As "interfaces" são as funções puras descritas em plan.md.\n`,
        },
        text: `🗺️ Plano criado em \`specs/${f}/plan.md\` com:\n- contexto técnico e stack (${bp.stack.map((s) => s.value.split(' ')[0]).join(', ')})\n- **checagem da constituição** ✅\n- decisões e alternativas consideradas\n- research.md, data-model.md, quickstart.md e contracts/\n\nRevise o plano: é muito mais barato mudar uma linha aqui do que refatorar código depois.\n\n**Próximo passo:** \`/speckit-checklist\` (opcional) ou \`/speckit-tasks\`.`,
        llm: {
          instruction: `Com base na spec e na constituição (no contexto), escreva o plano técnico seguindo o modelo abaixo. ${args ? 'Restrições: ' + args : ''} Responda SOMENTE com o markdown.\n\nSpec:\n${spec}\n\nModelo:\n${planTemplate(bp.title)}`,
          writeTo: featurePath(f, 'plan.md'),
        },
      };
    },
  },
  {
    name: 'speckit-checklist',
    phase: 4,
    description: 'Gera um checklist de qualidade dos requisitos ("testes unitários da spec")',
    run: () => {
      const gate = needSpec('/speckit-checklist');
      if (gate) return gate;
      const f = feature()!;
      const spec = files()[featurePath(f, 'spec.md')];
      const has = (re: RegExp) => (re.test(spec) ? 'x' : ' ');
      const list = `# Checklist de qualidade dos requisitos

> Avalia se os requisitos estão bem escritos (não se o código funciona).
> Marcado automaticamente pelo copiloto; revise e ajuste.

## Completude
- [${has(/Critérios de aceitação[\s\S]*CA1/)}] CHK001 Há critérios de aceitação para o fluxo principal?
- [${has(/Casos de borda\n- /)}] CHK002 Casos de borda estão listados?
- [${has(/Fora de escopo\n- (?!\[)/)}] CHK003 O que está fora do escopo está explícito?

## Clareza
- [${spec.match(MARKER) ? ' ' : 'x'}] CHK004 Nenhum [PRECISA ESCLARECER] pendente?
- [${has(/\d+\s?(ms|s|caracteres|tarefas|minutos|%)/)}] CHK005 Termos vagos foram quantificados (números, limites)?

## Consistência
- [${has(/Dado .* quando .* então/i)}] CHK006 Critérios no formato Dado / Quando / Então?
- [${/react|vue|angular|postgres|mysql|framework/i.test(spec) ? ' ' : 'x'}] CHK007 A spec não menciona tecnologia (isso é do plano)?

## Acessibilidade
- [${has(/WCAG|teclado|aria/i)}] CHK008 Requisitos de acessibilidade presentes?
`;
      MARKER.lastIndex = 0;
      const unchecked = (list.match(/- \[ \]/g) ?? []).length;
      return {
        files: { [featurePath(f, 'checklists/requirements.md')]: list },
        open: featurePath(f, 'checklists/requirements.md'),
        text: `☑️ Checklist gerado: **${8 - unchecked}/8** itens atendidos.${unchecked ? `\n\n${unchecked} item(ns) pendente(s). O \`/speckit-implement\` vai avisar se houver itens abertos.` : ''}\n\n**Próximo passo:** \`/speckit-tasks\`.`,
      };
    },
  },
  {
    name: 'speckit-tasks',
    phase: 5,
    description: 'Quebra o plano em tarefas ordenadas por dependência',
    run: () => {
      const gate = needSpec('/speckit-tasks');
      if (gate) return gate;
      const f = feature()!;
      if (!files()[featurePath(f, 'plan.md')])
        return { blocked: true, text: '⛔ Ainda não há `plan.md`. Rode `/speckit-plan` primeiro: as tarefas são derivadas do plano.' };
      const bp = blueprintFromSpec(files()[featurePath(f, 'spec.md')]);
      const tasks = renderTasks(bp);
      const n = (tasks.match(/- \[ \]/g) ?? []).length;
      return {
        files: { [featurePath(f, 'tasks.md')]: tasks },
        open: featurePath(f, 'tasks.md'),
        text: `📋 ${n} tarefas em ${bp.phases.length} fases em \`specs/${f}/tasks.md\`.\n\n- \`[P]\` marca tarefas que podem rodar em paralelo\n- \`[US1]\` liga a tarefa à história de usuário\n- cada fase termina num **checkpoint** testável\n\n**Próximo passo:** \`/speckit-analyze\` para checar consistência antes de implementar.`,
        llm: {
          instruction: `Gere tasks.md a partir da spec e do plano abaixo, seguindo o modelo. Responda SOMENTE com o markdown.\n\nSpec:\n${files()[featurePath(f, 'spec.md')]}\n\nPlano:\n${files()[featurePath(f, 'plan.md')]}\n\nModelo:\n${tasksTemplate(bp.title)}`,
          writeTo: featurePath(f, 'tasks.md'),
        },
      };
    },
  },
  {
    name: 'speckit-analyze',
    phase: 6,
    description: 'Relatório (só leitura) de inconsistências entre spec, plano e tarefas',
    run: () => {
      const gate = needSpec('/speckit-analyze');
      if (gate) return gate;
      const f = feature()!;
      const fs = files();
      const spec = fs[featurePath(f, 'spec.md')] ?? '';
      const plan = fs[featurePath(f, 'plan.md')] ?? '';
      const tasks = fs[featurePath(f, 'tasks.md')] ?? '';
      const constitution = fs['.specify/memory/constitution.md'] ?? '';
      const rows: [string, string, string][] = [];
      if (!plan) rows.push(['ALTA', 'Cobertura', 'plan.md não existe']);
      if (!tasks) rows.push(['ALTA', 'Cobertura', 'tasks.md não existe']);
      const markers = spec.match(MARKER) ?? [];
      if (markers.length) rows.push(['ALTA', 'Ambiguidade', `${markers.length} [PRECISA ESCLARECER] na spec`]);
      const stories = [...new Set([...spec.matchAll(/\b(US\d+)\b/g)].map((m) => m[1]))];
      for (const us of stories) if (tasks && !tasks.includes(`[${us}]`)) rows.push(['MÉDIA', 'Cobertura', `${us} não tem nenhuma tarefa associada`]);
      const cas = [...new Set([...spec.matchAll(/\b(CA\d+)\b/g)].map((m) => m[1]))];
      const testFiles = Object.entries(fs).filter(([p]) => p.startsWith('tests/')).map(([, c]) => c).join('\n');
      for (const ca of cas) if (testFiles && !testFiles.includes(ca)) rows.push(['MÉDIA', 'Testes', `${ca} não aparece em nenhum teste`]);
      if (/react|vue|angular/i.test(plan) && /sem framework|APIs nativas/i.test(constitution) && !/Alternativas/i.test(plan))
        rows.push(['CRÍTICA', 'Constituição', 'Framework adicionado sem justificativa']);
      if (/react|vue|angular|postgres|mysql/i.test(spec)) rows.push(['BAIXA', 'Separação', 'A spec menciona tecnologia; mova para o plano']);
      if (/\b(rápido|fácil|intuitivo|robusto)\b/i.test(spec)) rows.push(['BAIXA', 'Clareza', 'Termos vagos na spec (rápido, fácil, intuitivo...)']);
      const report =
        `# Relatório de análise · ${f}\n\n| Severidade | Categoria | Achado |\n|---|---|---|\n` +
        (rows.length ? rows.map((r) => `| ${r[0]} | ${r[1]} | ${r[2]} |`).join('\n') : '| — | — | Nenhum problema encontrado ✅ |') +
        `\n\n**Métricas:** ${stories.length} histórias · ${cas.length} critérios · ${(tasks.match(/- \[[ x]\]/g) ?? []).length} tarefas\n`;
      return {
        text: `🔎 Análise concluída (somente leitura, nenhum arquivo alterado além do relatório):\n\n${report}\n${rows.some((r) => r[0] === 'ALTA' || r[0] === 'CRÍTICA') ? '⚠️ Corrija os itens ALTA/CRÍTICA **na origem** (spec ou plano) antes de implementar.' : '**Próximo passo:** `/speckit-implement`.'}`,
        files: { [featurePath(f, 'analysis.md')]: report },
      };
    },
  },
  {
    name: 'speckit-implement',
    phase: 7,
    description: 'Executa as tarefas do tasks.md e gera o código',
    hint: 'fase ou IDs (ex.: T001-T005)',
    run: (args) => {
      const gate = needSpec('/speckit-implement');
      if (gate) return gate;
      const f = feature()!;
      const fs = files();
      const { sdd } = useStore.getState();
      if (sdd.enabled && sdd.planBeforeImplement && !fs[featurePath(f, 'tasks.md')])
        return {
          blocked: true,
          text: '⛔ **Planeje antes de implementar.** Não há `tasks.md` para esta funcionalidade.\n\nSequência: `/speckit-plan` → `/speckit-tasks` → `/speckit-implement`.\n\nSem plano, a IA decide arquitetura, stack e escopo sozinha, e você só descobre na revisão do código.',
        };
      const checklist = fs[featurePath(f, 'checklists/requirements.md')] ?? '';
      const open = (checklist.match(/- \[ \] CHK/g) ?? []).length;
      const spec = fs[featurePath(f, 'spec.md')];
      const bp = blueprintFromSpec(spec);
      const answers = answersFromSpec(spec);
      const code = bp.files(answers);
      const warn = open ? `\n\n⚠️ O checklist de requisitos tem ${open} item(ns) aberto(s). Segui mesmo assim, mas vale revisar.` : '';
      return {
        files: { ...code, [featurePath(f, 'tasks.md')]: renderTasks(bp, true) },
        open: 'index.html',
        text: `🛠️ Implementação ${args ? `(${args}) ` : ''}concluída. Arquivos criados/alterados:\n${Object.keys(code)
          .map((p) => `- \`${p}\``)
          .join('\n')}\n\nTodas as tarefas foram marcadas como feitas em tasks.md.${bp.id === 'generico' ? '\n\nℹ️ No modo simulado, ideias livres geram um **esqueleto**. Conecte um modelo local para gerar o código completo.' : ''}${warn}\n\n▶️ Abra a pré-visualização com **Ctrl+Shift+V** ou digite \`preview\` no terminal.\n\n**Próximo passo:** \`/speckit-converge\` para conferir se o código cobre a spec.`,
        llm: {
          instruction: `Implemente as tarefas ${args || 'de tasks.md'} seguindo spec, plano e constituição. Gere arquivos completos em JavaScript puro (sem build), HTML e CSS, que rodem direto no navegador a partir de index.html. Para CADA arquivo use um bloco de código com o caminho no cabeçalho, assim:\n\`\`\`js title=src/app.js\n...\n\`\`\`\n\nSpec:\n${spec}\n\nPlano:\n${fs[featurePath(f, 'plan.md')] ?? ''}\n\nTarefas:\n${fs[featurePath(f, 'tasks.md')] ?? ''}`,
          codeBlocks: true,
        },
      };
    },
  },
  {
    name: 'speckit-converge',
    phase: 8,
    description: 'Compara o código com spec/plano/tarefas e aponta o que falta',
    run: () => {
      const gate = needSpec('/speckit-converge');
      if (gate) return gate;
      const f = feature()!;
      const fs = files();
      const tasks = fs[featurePath(f, 'tasks.md')] ?? '';
      const pending = (tasks.match(/- \[ \] .+/g) ?? []).map((t) => t.replace('- [ ] ', ''));
      const spec = fs[featurePath(f, 'spec.md')] ?? '';
      const cas = [...new Set([...spec.matchAll(/\b(CA\d+)\b/g)].map((m) => m[1]))];
      const code = Object.entries(fs).filter(([p]) => p.startsWith('src/') || p.startsWith('tests/')).map(([, c]) => c).join('\n');
      const missing = cas.filter((c) => !code.includes(c));
      if (!pending.length && !missing.length)
        return { text: `🎯 **Converged.** Todas as tarefas estão feitas e todos os ${cas.length} critérios de aceitação aparecem no código/testes.\n\nParabéns: o ciclo SDD desta funcionalidade está completo. Commit e PR!` };
      const add = missing.map((c, i) => `- [ ] T9${String(i + 1).padStart(2, '0')} Cobrir ${c} com teste e implementação`).join('\n');
      return {
        text: `🔁 Ainda não convergiu:\n${pending.length ? `- ${pending.length} tarefa(s) pendente(s)\n` : ''}${missing.length ? `- critérios sem cobertura: ${missing.join(', ')}\n` : ''}\nAdicionei novas tarefas ao tasks.md. Rode \`/speckit-implement\` e depois \`/speckit-converge\` de novo.`,
        files: missing.length ? { [featurePath(f, 'tasks.md')]: tasks + `\n## Convergência (${today()})\n${add}\n` } : undefined,
      };
    },
  },
];
