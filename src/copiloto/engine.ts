import { useStore } from '../state/store';
import { streamChat, explainFetchError, type LlmMessage } from './client';
import { buildContext, systemPromptFrom, listPromptFiles, listSkills } from './context';
import { speckitCommands, type CmdOutput } from './speckit';
import { countTokens } from './tokens';

let controller: AbortController | null = null;
const uid = () => Math.random().toString(36).slice(2, 10);

export function stopGeneration() {
  controller?.abort();
}

export interface ChatCommandInfo {
  name: string;
  description: string;
  hint?: string;
  kind: 'speckit' | 'prompt' | 'skill' | 'builtin';
}

export function availableCommands(): ChatCommandInfo[] {
  const { files } = useStore.getState();
  return [
    ...speckitCommands.map((c) => ({ name: c.name, description: c.description, hint: c.hint, kind: 'speckit' as const })),
    ...listPromptFiles(files).map((p) => ({ name: p.name, description: p.description || 'Prompt file', kind: 'prompt' as const })),
    ...listSkills(files).map((s) => ({ name: s.name, description: s.description.slice(0, 90), kind: 'skill' as const })),
    { name: 'contexto', description: 'Mostra o que está sendo enviado ao modelo e quantos tokens ocupa', kind: 'builtin' },
    { name: 'ajuda', description: 'Lista os comandos e explica o fluxo SDD', kind: 'builtin' },
    { name: 'limpar', description: 'Limpa a conversa (libera janela de contexto)', kind: 'builtin' },
  ];
}

function stripFences(s: string) {
  const m = /^\s*```(?:markdown|md)?\s*\n([\s\S]*?)\n```\s*$/.exec(s);
  return m ? m[1] : s.trim() + '\n';
}

export function parseCodeBlocks(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  const re = /```[\w-]*[ \t]+(?:title|file|path)=["']?([^\s"'`]+)["']?[^\n]*\n([\s\S]*?)```/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) out[m[1].replace(/^\.?\//, '')] = m[2];
  // alternativa: comentário na primeira linha "// arquivo: caminho"
  const re2 = /```[\w-]*\n(?:\/\/|<!--|\/\*|#)\s*(?:arquivo|file):\s*([^\s*>-]+)[^\n]*\n([\s\S]*?)```/g;
  while ((m = re2.exec(text))) if (!out[m[1]]) out[m[1]] = m[2];
  return out;
}

let quietMode = false;

function applyOutput(out: CmdOutput) {
  const s = useStore.getState();
  if (out.feature) s.setActiveFeature(out.feature);
  if (out.files) {
    s.writeFiles(out.files);
    s.log(`copiloto escreveu ${Object.keys(out.files).length} arquivo(s): ${Object.keys(out.files).join(', ')}`);
  }
  if (out.open && !quietMode) s.openFile(out.open);
}

export async function sendMessage(raw: string, opts: { quiet?: boolean } = {}) {
  quietMode = !!opts.quiet;
  try {
    await handleMessage(raw);
  } finally {
    quietMode = false;
  }
}

async function handleMessage(raw: string) {
  const text = raw.trim();
  if (!text) return;
  const s = useStore.getState();
  s.pushChat({ id: uid(), role: 'user', content: text });

  // ---- comandos com barra ----
  if (text.startsWith('/')) {
    const [cmdRaw, ...rest] = text.slice(1).split(/\s+/);
    const cmd = cmdRaw.toLowerCase().replace('speckit.', 'speckit-');
    const args = text.slice(1 + cmdRaw.length).trim();
    if (cmd === 'limpar') {
      s.clearChat();
      s.log('Conversa limpa.');
      return;
    }
    if (cmd === 'ajuda') return respondLocal(helpText());
    if (cmd === 'contexto') return respondLocal(contextReport(args || 'exemplo'));
    const sk = speckitCommands.find((c) => c.name === cmd);
    if (sk) {
      const out = sk.run(args);
      return runCommandOutput(out, text);
    }
    const pf = listPromptFiles(s.files).find((p) => p.name === cmd);
    if (pf) {
      const body = pf.body.replace(/\$\{input:[^:}]+(?::[^}]*)?\}/g, args || '(sem argumento)').replace(/#file/g, s.activeTab ?? 'arquivo aberto');
      s.log(`Prompt file ${pf.path} expandido.`);
      return chatTurn(body, `📎 Prompt \`${pf.path}\` expandido:\n\n> ${body.trim().split('\n').join('\n> ')}\n\n`);
    }
    const skill = listSkills(s.files).find((k) => k.name === cmd);
    if (skill) {
      s.log(`Skill ${skill.name} carregada (${countTokens(skill.body)} tokens).`);
      return chatTurn(`Use a skill ${skill.name}:\n${skill.body}\n\nPedido: ${args || 'aplique ao arquivo aberto'}`, `🧩 Skill **${skill.name}** carregada no contexto.\n\n`);
    }
    void rest;
    return respondLocal(`Comando \`/${cmdRaw}\` não encontrado. Digite \`/ajuda\` para ver a lista.`);
  }

  return chatTurn(text);
}

async function runCommandOutput(out: CmdOutput, userText: string) {
  const { copiloto } = useStore.getState();
  if (out.blocked || copiloto.provider === 'simulado' || !out.llm) {
    await streamReply({ simulated: out.text, onDone: () => applyOutput(out) });
    return;
  }
  // Modelo real: pede ao LLM para escrever o artefato.
  const llm = out.llm;
  await streamReply({
    prompt: llm.instruction,
    userText,
    onDone: (generated) => {
      const files: Record<string, string> = { ...(llm.codeBlocks ? {} : out.files ?? {}) };
      if (llm.writeTo) files[llm.writeTo] = stripFences(generated);
      if (llm.codeBlocks) Object.assign(files, parseCodeBlocks(generated));
      applyOutput({ ...out, files, text: '' });
      if (llm.codeBlocks && !Object.keys(files).length)
        useStore.getState().log('Nenhum bloco de código com caminho foi encontrado na resposta.');
    },
  });
}

async function respondLocal(text: string) {
  await streamReply({ simulated: text, instant: true });
}

async function chatTurn(prompt: string, prefix = '') {
  const { copiloto } = useStore.getState();
  if (copiloto.provider === 'simulado') return streamReply({ simulated: prefix + simulatedAnswer(prompt) });
  return streamReply({ prompt, prefix });
}

interface ReplyOpts {
  simulated?: string;
  prompt?: string;
  userText?: string;
  prefix?: string;
  instant?: boolean;
  onDone?: (text: string) => void;
}

async function streamReply(opts: ReplyOpts) {
  const s = useStore.getState();
  const id = uid();
  s.pushChat({ id, role: 'assistant', content: '' });
  controller = new AbortController();
  const parts = buildContext(opts.prompt ?? opts.userText ?? '');
  const messages: LlmMessage[] = [{ role: 'system', content: systemPromptFrom(parts) }];
  // o último item do histórico é a mensagem do usuário; quando enviamos um prompt próprio ela é substituída
  const history = opts.prompt ? s.chat.slice(-9, -1) : s.chat.slice(-8);
  for (const m of history) if (m.role !== 'system' && !m.error && m.content) messages.push({ role: m.role as 'user' | 'assistant', content: m.content });
  if (opts.prompt) messages.push({ role: 'user', content: opts.prompt });
  const prefix = opts.prefix ?? '';
  try {
    if (opts.instant) {
      useStore.getState().updateChat(id, { content: opts.simulated ?? '' });
      opts.onDone?.(opts.simulated ?? '');
      return;
    }
    const cfg = opts.simulated !== undefined ? { ...s.copiloto, provider: 'simulado' as const } : s.copiloto;
    const { text, stats } = await streamChat({
      config: cfg,
      messages,
      signal: controller.signal,
      simulated: () => opts.simulated ?? '',
      onToken: (_c, soFar) => useStore.getState().updateChat(id, { content: prefix + soFar }),
    });
    useStore.getState().updateChat(id, { content: prefix + text, stats });
    useStore.getState().log(`Resposta: ${stats.tokens} tokens em ${stats.seconds.toFixed(1)} s (${stats.tps.toFixed(1)} tokens/s), prompt ${stats.promptTokens} tokens.`);
    opts.onDone?.(text);
  } catch (e) {
    if ((e as Error).name === 'AbortError') {
      useStore.getState().updateChat(id, { content: (useStore.getState().chat.find((m) => m.id === id)?.content ?? '') + '\n\n⏹️ *Geração interrompida.*' });
      return;
    }
    const msg = explainFetchError(e, s.copiloto);
    useStore.getState().updateChat(id, { content: '❌ ' + msg, error: true });
    useStore.getState().log('Erro do copiloto: ' + msg.split('\n')[0]);
  } finally {
    controller = null;
  }
}

function helpText() {
  return `## Comandos do copiloto

**Fluxo Spec Kit** (na ordem):
${speckitCommands.map((c) => `- \`/${c.name}\` — ${c.description}`).join('\n')}

**Outros:**
- \`/contexto\` — mostra o que vai para o modelo e quantos tokens ocupa
- \`/limpar\` — limpa a conversa
- \`/<prompt>\` — qualquer arquivo em \`.github/prompts/\`
- \`/<skill>\` — qualquer skill em \`.github/skills/\`

**Atalhos:** Ctrl+Shift+P paleta · Ctrl+P abrir arquivo · Ctrl+\` terminal · Ctrl+Alt+I chat · Ctrl+Shift+V preview`;
}

function contextReport(msg: string) {
  const parts = buildContext(msg);
  const { copiloto } = useStore.getState();
  const total = parts.reduce((n, p) => n + p.tokens, 0);
  const pct = (total / copiloto.contextWindow) * 100;
  return `## Contexto enviado ao modelo

| Parte | Origem | Tokens |
|---|---|---|
${parts.map((p) => `| ${p.label} | \`${p.source}\` | ${p.tokens} |`).join('\n')}
| **Total** | | **${total}** |

Janela de contexto configurada: **${copiloto.contextWindow} tokens** → ocupando **${pct.toFixed(1)}%** antes mesmo da sua pergunta e da resposta (até ${copiloto.maxTokens} tokens).

${pct > 60 ? '⚠️ Contexto pesado: desligue partes em **Parâmetros SDD** ou use `/limpar`. Contexto demais dilui a atenção do modelo e deixa a resposta mais lenta (o "prefill" cresce com o prompt).' : '✅ Sobra espaço para a resposta.'}`;
}

// ---------- respostas do modo simulado ----------

const topics: { re: RegExp; answer: string }[] = [
  {
    re: /tokens? por segundo|tokens\/s|\btps\b|velocidade/i,
    answer: `**Tokens por segundo (tokens/s)** medem a velocidade de geração do modelo.

- Um token é um pedaço de texto (em português, ~3–4 caracteres em média).
- Abaixo de ~10 tokens/s a leitura fica arrastada; 20–40 tokens/s é confortável; acima de 60 parece instantâneo.
- Há duas fases: **prefill** (ler o prompt, o tempo até o primeiro token, TTFT) e **decode** (gerar tokens).
- Em infraestrutura local, a velocidade depende de GPU/VRAM, tamanho do modelo (7B vs 70B) e quantização (Q4, Q8).

Veja os números embaixo de cada resposta minha. Em **Configurações do copiloto** você pode mudar a velocidade simulada e sentir a diferença.`,
  },
  {
    re: /janela de contexto|contexto|context window/i,
    answer: `**Contexto** é tudo o que o modelo "vê" numa chamada: prompt de sistema, instruções, constituição, skills carregadas, arquivo aberto, histórico e sua pergunta.

- A **janela de contexto** é o limite em tokens (ex.: 8k, 32k, 128k).
- O que não está no contexto, o modelo **não sabe**. Por isso SDD coloca spec e plano em arquivos: viram contexto reutilizável.
- Contexto demais também atrapalha: fica lento e o modelo perde foco.

Digite \`/contexto\` para ver a composição atual em tokens.`,
  },
  {
    re: /skill/i,
    answer: `**Skills** são pastas com um \`SKILL.md\` (frontmatter \`name\` + \`description\`) e, opcionalmente, scripts e arquivos de apoio, em \`.github/skills/<nome>/\`.

- Carregamento **progressivo**: o modelo vê só nome e descrição; o corpo entra no contexto apenas quando a tarefa combina.
- Use para **fluxos sob demanda** (escrever spec, revisar código, gerar migração).
- Diferente de *instructions*, que valem sempre.

Experimente: \`/escrever-spec\` ou abra \`.github/skills/escrever-spec/SKILL.md\`.`,
  },
  {
    re: /instru[cç][oõ]es|instructions|agents\.md/i,
    answer: `**Instructions** são regras sempre ativas:

- \`.github/copilot-instructions.md\` ou \`AGENTS.md\`: valem para todo o projeto.
- \`.github/instructions/*.instructions.md\` com \`applyTo: "glob"\`: valem só para arquivos que casam com o padrão (ex.: testes).

Use para **convenções** (estilo, comandos de build, regras do time). Mantenha curtas: elas ocupam contexto em toda conversa.`,
  },
  {
    re: /prompt/i,
    answer: `Um bom prompt para IA de código tem:

1. **Objetivo:** o que você quer e para quem.
2. **Contexto:** arquivos, spec, restrições.
3. **Critérios de aceitação:** como saber que ficou certo.
4. **Restrições:** o que não fazer (sem dependências novas, sem mudar API...).
5. **Formato de saída:** só o diff, só o markdown, lista de passos...

Ruim: "faz um login". Bom: "Na tela src/login.ts, valide e-mail e senha (mín. 8) antes de enviar; mostre erro abaixo do campo; não adicione bibliotecas; escreva testes para os 3 casos."

Teste no **Prompt Lab** (Aprender → Módulo 5).`,
  },
  {
    re: /\bsdd\b|spec[- ]driven|spec kit|especifica/i,
    answer: `**Spec-Driven Development**: a especificação vira o artefato principal e o código serve a ela.

1. \`/speckit-constitution\`: princípios inegociáveis
2. \`/speckit-specify\`: o quê e por quê
3. \`/speckit-clarify\`: tirar ambiguidades
4. \`/speckit-plan\`: como (stack, arquitetura)
5. \`/speckit-tasks\`: tarefas pequenas e ordenadas
6. \`/speckit-analyze\`: consistência
7. \`/speckit-implement\` + \`/speckit-converge\`

Comece agora: \`/speckit-specify <sua ideia>\`.`,
  },
  {
    re: /planej|plano|plan\b/i,
    answer: `Planejar antes de implementar evita que a IA tome decisões silenciosas (stack, estrutura, escopo).

Com plano: você revisa 1 página e corrige uma linha. Sem plano: revisa 500 linhas de código e refatora.

No fluxo: \`/speckit-plan\` → \`/speckit-tasks\` → \`/speckit-analyze\` → \`/speckit-implement\`.`,
  },
];

function simulatedAnswer(prompt: string): string {
  const { sdd, activeFeature, files } = useStore.getState();
  const wantsCode = /\b(implemente|implementa|crie|cria|faça|faz|gere|gera|codifique|escreva o código|construa)\b/i.test(prompt);
  const hasTasks = activeFeature && files[`specs/${activeFeature}/tasks.md`];
  if (wantsCode && sdd.enabled && sdd.planBeforeImplement && !hasTasks) {
    const words = prompt.split(/\s+/).length;
    return `Antes de escrever código, vamos planejar. 🙂

${words < 10 ? `Seu pedido tem ${words} palavras. Eu teria que adivinhar público, escopo, dados, regras de erro e stack.\n\n` : ''}Sugestão de caminho:
1. \`/speckit-specify ${prompt.replace(/^(crie|cria|faça|faz|gere|gera|implemente|implementa|construa)\s+/i, '')}\`
2. \`/speckit-clarify\` para responder as dúvidas
3. \`/speckit-plan\` → \`/speckit-tasks\` → \`/speckit-implement\`

(O portão "planejar antes de implementar" está ligado em Parâmetros SDD.)`;
  }
  for (const t of topics) if (t.re.test(prompt)) return t.answer;
  return `Sou o **copiloto** em modo simulado: respondo com conteúdo didático e executo os comandos do Spec Kit localmente.

Para conversar com um modelo de verdade, abra **Configurações do copiloto** (engrenagem na barra de status) e conecte seu servidor local (Ollama, LM Studio, vLLM ou outro compatível com OpenAI).

Você pode me perguntar sobre: *tokens por segundo*, *contexto*, *skills*, *instructions*, *prompts*, *SDD* e *planejamento*. Ou digite \`/\` para ver os comandos.`;
}
