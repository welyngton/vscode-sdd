import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../state/store';
import { runCommand, uiCommands } from './commands';

function fuzzy(q: string, text: string) {
  q = q.toLowerCase();
  text = text.toLowerCase();
  if (!q) return 1;
  if (text.includes(q)) return 2 + 1 / (text.indexOf(q) + 1);
  let i = 0;
  for (const c of text) if (c === q[i]) i++;
  return i === q.length ? 1 : 0;
}

export function CommandPalette() {
  const s = useStore();
  const [q, setQ] = useState(s.paletteMode === 'commands' ? '>' : '');
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const isCmd = q.startsWith('>');
  const query = isCmd ? q.slice(1).trim() : q.trim();
  const list = useMemo(() => {
    if (isCmd)
      return uiCommands
        .map((c) => ({ key: c.id, label: (c.category ? c.category + ': ' : '') + c.label, hint: c.kbd ?? '', score: fuzzy(query, c.label + ' ' + (c.category ?? '')) }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score);
    return Object.keys(s.files)
      .map((p) => ({ key: p, label: p.split('/').pop()!, hint: p, score: fuzzy(query, p) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || a.hint.localeCompare(b.hint))
      .slice(0, 60);
  }, [isCmd, query, s.files]);

  const choose = (i: number) => {
    const it = list[i];
    if (!it) return;
    s.closePalette();
    if (isCmd) runCommand(it.key);
    else s.openFile(it.key);
  };

  return (
    <div className="palette-backdrop" onMouseDown={s.closePalette}>
      <div className="palette" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label="Paleta de comandos">
        <input
          ref={inputRef}
          value={q}
          placeholder="Buscar arquivos pelo nome (digite > para comandos)"
          onChange={(e) => {
            setQ(e.target.value);
            setSel(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') s.closePalette();
            else if (e.key === 'ArrowDown') {
              e.preventDefault();
              setSel((v) => Math.min(v + 1, list.length - 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setSel((v) => Math.max(v - 1, 0));
            } else if (e.key === 'Enter') choose(sel);
          }}
        />
        <div className="palette-list" role="listbox">
          {list.map((it, i) => (
            <div
              key={it.key}
              role="option"
              aria-selected={i === sel}
              className={'palette-item' + (i === sel ? ' sel' : '')}
              onMouseEnter={() => setSel(i)}
              onClick={() => choose(i)}
            >
              <span>{it.label}</span>
              <small>{it.hint}</small>
            </div>
          ))}
          {!list.length && <div className="palette-item muted">Nenhum resultado</div>}
        </div>
      </div>
    </div>
  );
}
