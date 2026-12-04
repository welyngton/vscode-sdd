import { useStore } from '../state/store';
import { parseFrontmatter, matchesGlob } from '../lib/frontmatter';
import { countTokens } from './tokens';

export interface ContextPart {
  label: string;
  source: string;
  tokens: number;
  text: string;
  kind: 'system' | 'instructions' | 'constitution' | 'skill' | 'file' | 'history' | 'spec';
}

export interface Skill {
  name: string;
  description: string;
  path: string;
  body: string;
}

export function listSkills(files: Record<string, string>): Skill[] {
  return Object.keys(files)
    .filter((p) => /^\.github\/skills\/[^/]+\/SKILL\.md$/.test(p))
    .map((p) => {
      const { data, body } = parseFrontmatter(files[p]);
      return { name: data.name || p.split('/')[2], description: data.description || '', path: p, body };
    });
}

export function listPromptFiles(files: Record<string, string>) {
  return Object.keys(files)
    .filter((p) => /^\.github\/prompts\/[^/]+\.prompt\.md$/.test(p))
    .map((p) => {
      const { data, body } = parseFrontmatter(files[p]);
      return { name: p.split('/').pop()!.replace('.prompt.md', ''), description: data.description || '', path: p, body };
    });
}

/**
 * Monta o contexto que vai para o modelo, respeitando os parâmetros de SDD.
 * Mostra ao aluno exatamente o que ocupa a janela de contexto.
 */
export function buildContext(userMessage: string): ContextPart[] {
  const s = useStore.getState();
  const { files, sdd, copiloto } = s;
  const parts: ContextPart[] = [];
  const add = (p: Omit<ContextPart, 'tokens'>) => parts.push({ ...p, tokens: countTokens(p.text) });

  add({ label: 'Prompt de sistema', source: 'Configurações do copiloto', text: copiloto.systemPrompt, kind: 'system' });

  if (sdd.enabled && sdd.includeInstructions) {
    for (const p of ['.github/copilot-instructions.md', 'AGENTS.md'])
      if (files[p]) add({ label: 'Instruções do projeto', source: p, text: files[p], kind: 'instructions' });
    const active = s.activeTab && !s.activeTab.includes('://') ? s.activeTab : null;
    if (active) {
      for (const p of Object.keys(files).filter((f) => f.endsWith('.instructions.md'))) {
        const { data, body } = parseFrontmatter(files[p]);
        if (data.applyTo && matchesGlob(active, data.applyTo))
          add({ label: `Instruções (applyTo: ${data.applyTo})`, source: p, text: body, kind: 'instructions' });
      }
    }
  }

  if (sdd.enabled && sdd.includeConstitution && files['.specify/memory/constitution.md'])
    add({ label: 'Constituição', source: '.specify/memory/constitution.md', text: files['.specify/memory/constitution.md'], kind: 'constitution' });

  if (sdd.enabled && sdd.includeSkills) {
    const skills = listSkills(files);
    if (skills.length) {
      // Carregamento progressivo: primeiro só nome + descrição.
      const index = skills.map((k) => `- ${k.name}: ${k.description}`).join('\n');
      add({ label: 'Índice de skills (nome + descrição)', source: '.github/skills/*', text: 'Skills disponíveis:\n' + index, kind: 'skill' });
      const msg = userMessage.toLowerCase();
      for (const k of skills) {
        const words = k.name.split('-').filter((w) => w.length > 3);
        if (msg.includes(k.name) || words.some((w) => msg.includes(w.slice(0, 5))))
          add({ label: `Skill carregada: ${k.name}`, source: k.path, text: k.body, kind: 'skill' });
      }
    }
  }

  if (sdd.enabled && s.activeFeature) {
    const spec = files[`specs/${s.activeFeature}/spec.md`];
    if (spec) add({ label: 'Spec da funcionalidade ativa', source: `specs/${s.activeFeature}/spec.md`, text: spec, kind: 'spec' });
  }

  if (sdd.includeActiveFile && s.activeTab && files[s.activeTab] !== undefined) {
    add({ label: 'Arquivo aberto', source: s.activeTab, text: `Arquivo ${s.activeTab}:\n${files[s.activeTab]}`, kind: 'file' });
  }

  const history = s.chat
    .filter((m) => m.role !== 'system' && !m.error)
    .slice(-8)
    .map((m) => `${m.role}: ${m.content}`)
    .join('\n');
  if (history) add({ label: 'Histórico da conversa (últimas 8)', source: 'chat', text: history, kind: 'history' });

  return parts;
}

export function systemPromptFrom(parts: ContextPart[]) {
  return parts
    .filter((p) => p.kind !== 'history')
    .map((p) => `### ${p.label} (${p.source})\n${p.text}`)
    .join('\n\n');
}
