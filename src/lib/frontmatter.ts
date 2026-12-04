export interface Parsed {
  data: Record<string, string>;
  body: string;
  hasFrontmatter: boolean;
}

/** Parser simples de frontmatter YAML (chave: valor de uma linha; listas ficam como texto). */
export function parseFrontmatter(text: string): Parsed {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!m) return { data: {}, body: text, hasFrontmatter: false };
  const data: Record<string, string> = {};
  let lastKey = '';
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (kv) {
      lastKey = kv[1];
      data[lastKey] = kv[2].replace(/^["']|["']$/g, '');
    } else if (lastKey && line.trim()) {
      data[lastKey] += (data[lastKey] ? '\n' : '') + line.trim();
    }
  }
  return { data, body: text.slice(m[0].length), hasFrontmatter: true };
}

/** Converte um glob (ex.: "src/**\/*.ts") em RegExp. Aceita lista separada por vírgula. */
export function globToRegex(glob: string): RegExp {
  const parts = glob.split(',').map((g) => g.trim()).filter(Boolean);
  const conv = (g: string) => {
    let r = '';
    for (let i = 0; i < g.length; i++) {
      const c = g[i];
      if (c === '*') {
        if (g[i + 1] === '*') {
          r += '.*';
          i++;
          if (g[i + 1] === '/') i++;
        } else r += '[^/]*';
      } else if (c === '?') r += '[^/]';
      else if ('.+^${}()|[]\\'.includes(c)) r += '\\' + c;
      else r += c;
    }
    return r;
  };
  return new RegExp('^(?:' + parts.map(conv).join('|') + ')$');
}

export function matchesGlob(path: string, glob: string) {
  try {
    return globToRegex(glob).test(path);
  } catch {
    return false;
  }
}

export interface ValidationIssue {
  level: 'erro' | 'aviso' | 'info';
  message: string;
}

/** Valida arquivos de personalização de IA conforme a documentação do VS Code. */
export function validateCustomization(path: string, text: string): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const { data, hasFrontmatter, body } = parseFrontmatter(text);
  if (path.endsWith('SKILL.md')) {
    const dir = path.split('/').slice(-2, -1)[0];
    if (!hasFrontmatter) issues.push({ level: 'erro', message: 'Skill precisa de frontmatter com name e description.' });
    if (!data.name) issues.push({ level: 'erro', message: 'Campo obrigatório "name" ausente.' });
    else {
      if (!/^[a-z0-9-]{1,64}$/.test(data.name))
        issues.push({ level: 'erro', message: '"name" deve ter só letras minúsculas, números e hífens (máx. 64).' });
      if (data.name !== dir) issues.push({ level: 'erro', message: `"name" (${data.name}) deve ser igual ao nome da pasta (${dir}).` });
    }
    if (!data.description) issues.push({ level: 'erro', message: 'Campo obrigatório "description" ausente: é ele que faz a skill ser encontrada.' });
    else if (data.description.length > 1024) issues.push({ level: 'erro', message: '"description" passa de 1024 caracteres.' });
    else if (data.description.length < 40)
      issues.push({ level: 'aviso', message: 'Descrição curta demais: diga o que a skill faz e QUANDO usar.' });
    if (!path.startsWith('.github/skills/'))
      issues.push({ level: 'aviso', message: 'No VS Code, skills de projeto ficam em .github/skills/<nome>/SKILL.md.' });
  } else if (path.endsWith('.instructions.md')) {
    if (!data.applyTo) issues.push({ level: 'aviso', message: 'Sem "applyTo": a instrução não será aplicada automaticamente a arquivos.' });
    if (!data.description) issues.push({ level: 'info', message: '"description" ajuda o agente a decidir quando usar estas instruções.' });
  } else if (path.endsWith('.prompt.md')) {
    if (!data.description) issues.push({ level: 'aviso', message: 'Adicione "description" para aparecer no menu /.' });
    if (!body.trim()) issues.push({ level: 'erro', message: 'O corpo do prompt está vazio.' });
  } else if (path.endsWith('.agent.md')) {
    if (!data.description) issues.push({ level: 'aviso', message: 'Adicione "description" ao agente.' });
    if (!data.tools) issues.push({ level: 'info', message: 'Sem "tools": o agente herda as ferramentas padrão.' });
  } else if (path.endsWith('copilot-instructions.md') || path.endsWith('AGENTS.md')) {
    if (hasFrontmatter) issues.push({ level: 'aviso', message: 'Instruções do projeto não precisam de frontmatter.' });
  }
  const tokens = Math.round(text.length / 4);
  if (tokens > 1500) issues.push({ level: 'aviso', message: `Arquivo grande (~${tokens} tokens): ele ocupa espaço da janela de contexto em toda conversa.` });
  if (!issues.length) issues.push({ level: 'info', message: 'Nenhum problema encontrado. ✔' });
  return issues;
}

export function isCustomizationFile(path: string) {
  return (
    path.endsWith('SKILL.md') ||
    path.endsWith('.instructions.md') ||
    path.endsWith('.prompt.md') ||
    path.endsWith('.agent.md') ||
    path.endsWith('copilot-instructions.md') ||
    path === 'AGENTS.md'
  );
}
