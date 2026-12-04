import { marked } from 'marked';
import { useMemo } from 'react';
import { useStore } from '../state/store';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// HTML cru no markdown é exibido como texto (o conteúdo pode vir de um LLM).
marked.use({ gfm: true, breaks: false, renderer: { html: ({ text }) => esc(text) } });

/** Preenche o campo do chat (usado quando o aluno clica num comando de exemplo). */
export function prefillChat(text: string) {
  useStore.getState().toggleChat(true);
  window.dispatchEvent(new CustomEvent('copiloto:prefill', { detail: text }));
}

export function Markdown({ text, className = '' }: { text: string; className?: string }) {
  const html = useMemo(() => {
    // remove comentários HTML (metadados dos artefatos)
    const safe = text.replace(/<!--[\s\S]*?-->/g, '');
    return marked.parse(safe) as string;
  }, [text]);
  const onClick = (e: React.MouseEvent) => {
    const t = e.target as HTMLElement;
    if (t.tagName === 'CODE' && t.parentElement?.tagName !== 'PRE') {
      const v = t.textContent ?? '';
      if (v.startsWith('/')) prefillChat(v);
      else if (useStore.getState().files[v]) useStore.getState().openFile(v);
    }
    if (t.tagName === 'A') {
      const href = t.getAttribute('href') ?? '';
      if (!/^https?:/.test(href)) {
        e.preventDefault();
        const st = useStore.getState();
        const cur = st.activeTab ?? '';
        const base = cur.includes('/') ? cur.slice(0, cur.lastIndexOf('/') + 1) : '';
        const resolved = normalize(base + href.replace(/^\.\//, ''));
        if (st.files[resolved]) st.openFile(resolved);
      } else {
        t.setAttribute('target', '_blank');
        t.setAttribute('rel', 'noreferrer');
      }
    }
  };
  return <div className={'md ' + className} onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />;
}

function normalize(p: string) {
  const out: string[] = [];
  for (const seg of p.split('/')) {
    if (seg === '..') out.pop();
    else if (seg && seg !== '.') out.push(seg);
  }
  return out.join('/');
}
