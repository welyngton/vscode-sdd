import { useMemo, useState } from 'react';
import { useStore } from '../state/store';
import { Icon, fileBadge } from '../lib/icons';

interface Node {
  name: string;
  path: string;
  children?: Map<string, Node>;
}

function buildTree(paths: string[]): Node {
  const root: Node = { name: '', path: '', children: new Map() };
  for (const p of paths) {
    const parts = p.split('/');
    let cur = root;
    parts.forEach((part, i) => {
      const path = parts.slice(0, i + 1).join('/');
      if (!cur.children!.has(part)) cur.children!.set(part, { name: part, path, children: i < parts.length - 1 ? new Map() : undefined });
      const next = cur.children!.get(part)!;
      if (i < parts.length - 1 && !next.children) next.children = new Map();
      cur = next;
    });
  }
  return root;
}

function sorted(n: Node) {
  return [...(n.children?.values() ?? [])].sort((a, b) => {
    if (!!a.children !== !!b.children) return a.children ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
}

export function Explorer() {
  const s = useStore();
  const [open, setOpen] = useState<Record<string, boolean>>({ '.github': true, specs: true, src: true });
  const [editing, setEditing] = useState<{ path: string; mode: 'rename' | 'newFile' | 'newFolder' } | null>(null);
  const [value, setValue] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const tree = useMemo(() => buildTree(Object.keys(s.files)), [s.files]);
  const status = (p: string) => (s.baseline[p] === undefined ? 'U' : s.baseline[p] !== s.files[p] ? 'M' : '');

  const startNew = (mode: 'newFile' | 'newFolder') => {
    const sel = selected ?? '';
    const isDir = sel && !(sel in s.files);
    const dir = isDir ? sel : sel.includes('/') ? sel.slice(0, sel.lastIndexOf('/')) : '';
    if (dir) setOpen((o) => ({ ...o, [dir]: true }));
    setEditing({ path: dir, mode });
    setValue('');
  };

  const commit = () => {
    if (!editing) return;
    const v = value.trim().replace(/^\/+/, '');
    if (v) {
      if (editing.mode === 'rename') {
        const parent = editing.path.includes('/') ? editing.path.slice(0, editing.path.lastIndexOf('/') + 1) : '';
        s.renameFile(editing.path, parent + v);
      } else {
        const full = (editing.path ? editing.path + '/' : '') + v;
        if (editing.mode === 'newFile') {
          if (s.files[full] === undefined) s.writeFile(full, '');
          s.openFile(full);
        } else {
          s.writeFile(full + '/.keep', '');
          setOpen((o) => ({ ...o, [full]: true }));
        }
      }
    }
    setEditing(null);
  };

  const inputRow = (depth: number) => (
    <div className="tree-row" style={{ paddingLeft: 8 + depth * 12 }}>
      <span className="chev" />
      <input
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit();
          if (e.key === 'Escape') setEditing(null);
        }}
        aria-label="Nome"
      />
    </div>
  );

  const renderNode = (n: Node, depth: number): React.ReactNode => {
    if (n.name === '.keep') return null;
    const isDir = !!n.children;
    const isOpen = open[n.path];
    const st = isDir ? '' : status(n.path);
    const badge = fileBadge(n.path);
    if (editing?.mode === 'rename' && editing.path === n.path) return <div key={n.path}>{inputRow(depth)}</div>;
    return (
      <div key={n.path}>
        <div
          className={'tree-row' + (s.activeTab === n.path || selected === n.path ? ' selected' : '')}
          style={{ paddingLeft: 8 + depth * 12 }}
          onClick={() => {
            setSelected(n.path);
            if (isDir) setOpen((o) => ({ ...o, [n.path]: !o[n.path] }));
            else s.openFile(n.path);
          }}
          title={n.path}
        >
          <span className={'chev' + (isOpen ? ' open' : '')}>{isDir ? <span style={{ width: 12, display: 'inline-grid' }}>{Icon.chevron}</span> : null}</span>
          {!isDir && (
            <span className="ficon" style={{ color: badge.color }}>
              {badge.text}
            </span>
          )}
          <span className={'name' + (st ? ' git-' + st : '')}>{n.name}</span>
          <span className="actions">
            <button
              className="icon-btn"
              title="Renomear"
              onClick={(e) => {
                e.stopPropagation();
                setEditing({ path: n.path, mode: 'rename' });
                setValue(n.name);
              }}
            >
              {Icon.edit}
            </button>
            <button
              className="icon-btn"
              title="Excluir"
              onClick={(e) => {
                e.stopPropagation();
                if (window.confirm(`Excluir ${n.path}?`)) s.deleteFile(n.path);
              }}
            >
              {Icon.trash}
            </button>
          </span>
          {st && <span className={'git-' + st} style={{ fontSize: 11 }}>{st}</span>}
        </div>
        {isDir && isOpen && (
          <>
            {editing && editing.mode !== 'rename' && editing.path === n.path && inputRow(depth + 1)}
            {sorted(n).map((c) => renderNode(c, depth + 1))}
          </>
        )}
      </div>
    );
  };

  return (
    <>
      <div className="side-title">
        <span>Explorador</span>
        <span className="row" style={{ gap: 0 }}>
          <button className="icon-btn" title="Novo arquivo" onClick={() => startNew('newFile')}>
            {Icon.newFile}
          </button>
          <button className="icon-btn" title="Nova pasta" onClick={() => startNew('newFolder')}>
            {Icon.newFolder}
          </button>
          <button className="icon-btn" title="Recolher pastas" onClick={() => setOpen({})}>
            {Icon.collapse}
          </button>
        </span>
      </div>
      <div className="side-section">⌄ VSCODE-SDD</div>
      <div className="side-scroll" onClick={(e) => e.target === e.currentTarget && setSelected(null)}>
        {editing && editing.mode !== 'rename' && editing.path === '' && inputRow(0)}
        {sorted(tree).map((n) => renderNode(n, 0))}
      </div>
    </>
  );
}
