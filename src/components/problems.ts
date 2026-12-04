import { isCustomizationFile, validateCustomization } from '../lib/frontmatter';

export interface Problem {
  path: string;
  level: 'erro' | 'aviso' | 'info';
  message: string;
}

/** "Problemas" do workspace: validação de arquivos de personalização e pendências de specs. */
export function problemsFor(files: Record<string, string>): Problem[] {
  const out: Problem[] = [];
  for (const [path, text] of Object.entries(files)) {
    if (isCustomizationFile(path))
      for (const i of validateCustomization(path, text)) if (i.level !== 'info') out.push({ path, ...i });
    if (/^specs\/[^/]+\/spec\.md$/.test(path)) {
      const n = (text.match(/\[PRECISA ESCLARECER:/g) ?? []).length;
      if (n) out.push({ path, level: 'aviso', message: `${n} ponto(s) [PRECISA ESCLARECER] na spec. Rode /speckit-clarify.` });
    }
    if (path.endsWith('.json')) {
      try {
        JSON.parse(text);
      } catch (e) {
        out.push({ path, level: 'erro', message: 'JSON inválido: ' + (e as Error).message });
      }
    }
  }
  return out;
}
