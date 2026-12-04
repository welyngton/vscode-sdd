import { useMemo, useState } from 'react';
import { useStore } from '../state/store';
import { Icon, fileBadge } from '../lib/icons';
import { Explorer } from './Explorer';
import { modules } from '../content/modules';
import { runCommand } from './commands';
import { SddParamsForm } from './SddParams';
import { blueprints } from '../content/examples';

export function Sidebar() {
  const view = useStore((s) => s.sidebarView);
  return (
    <aside className="sidebar" aria-label="Barra lateral">
      {view === 'explorer' && <Explorer />}
      {view === 'search' && <SearchView />}
      {view === 'git' && <GitView />}
      {view === 'learn' && <LearnList />}
      {view === 'customize' && <CustomizeView />}
      {view === 'project' && <ProjectView />}
    </aside>
  );
}

function SearchView() {
  const files = useStore((s) => s.files);
  const openFile = useStore((s) => s.openFile);
  const [q, setQ] = useState('');
  const [caseSens, setCase] = useState(false);
  const results = useMemo(() => {
    if (q.length < 2) return [];
    const out: { path: string; line: number; text: string }[] = [];
    const needle = caseSens ? q : q.toLowerCase();
    for (const [path, text] of Object.entries(files)) {
      text.split('\n').forEach((l, i) => {
        if ((caseSens ? l : l.toLowerCase()).includes(needle)) out.push({ path, line: i + 1, text: l.trim().slice(0, 120) });
      });
    }
    return out.slice(0, 300);
  }, [q, caseSens, files]);
  const grouped = results.reduce<Record<string, typeof results>>((acc, r) => ((acc[r.path] ??= []).push(r), acc), {});
  return (
    <>
      <div className="side-title">Pesquisar</div>
      <div className="side-pad" style={{ paddingTop: 0 }}>
        <input className="input" autoFocus placeholder="Pesquisar" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="row muted" style={{ marginTop: 6, gap: 6, fontSize: 12 }}>
          <input type="checkbox" checked={caseSens} onChange={(e) => setCase(e.target.checked)} /> Diferenciar maiúsculas
        </label>
        {q.length >= 2 && (
          <p className="muted" style={{ fontSize: 12 }}>
            {results.length} resultado(s) em {Object.keys(grouped).length} arquivo(s)
          </p>
        )}
      </div>
      <div className="side-scroll">
        {Object.entries(grouped).map(([path, rs]) => (
          <div key={path}>
            <div className="tree-row" style={{ paddingLeft: 10, fontWeight: 600 }} onClick={() => openFile(path)}>
              <span className="ficon" style={{ color: fileBadge(path).color }}>
                {fileBadge(path).text}
              </span>
              <span className="name">{path}</span>
              <span className="pill">{rs.length}</span>
            </div>
            {rs.map((r) => (
              <div key={r.line} className="tree-row" style={{ paddingLeft: 30 }} title={r.text} onClick={() => openFile(path)}>
                <span className="name muted">
                  {r.line}: {r.text}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

function GitView() {
  const s = useStore();
  const [msg, setMsg] = useState('');
  const changes = Object.keys({ ...s.files, ...s.baseline })
    .filter((k) => s.files[k] !== s.baseline[k] && !k.endsWith('/.keep'))
    .sort()
    .map((k) => ({ path: k, st: s.baseline[k] === undefined ? 'U' : s.files[k] === undefined ? 'D' : 'M' }));
  const suggest = () => {
    if (changes.some((c) => c.path.includes('/spec.md'))) return 'docs(spec): especifica ' + (s.activeFeature ?? 'funcionalidade');
    if (changes.some((c) => c.path.includes('/plan.md'))) return 'docs(plan): plano técnico de ' + (s.activeFeature ?? 'funcionalidade');
    if (changes.some((c) => c.path.startsWith('src/'))) return 'feat: implementa ' + (s.activeFeature ?? 'funcionalidade');
    return 'chore: atualiza arquivos';
  };
  return (
    <>
      <div className="side-title">Controle do código-fonte</div>
      <div className="side-pad" style={{ paddingTop: 0 }}>
        <textarea className="input" rows={2} placeholder={`Mensagem (Ctrl+Enter para commit em "${s.activeFeature ?? 'main'}")`} value={msg} onChange={(e) => setMsg(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && msg.trim() && changes.length) {
              s.commit(msg.trim());
              setMsg('');
            }
          }}
        />
        <div className="row" style={{ marginTop: 6 }}>
          <button className="btn" style={{ flex: 1 }} disabled={!msg.trim() || !changes.length} onClick={() => { s.commit(msg.trim()); setMsg(''); }}>
            ✓ Commit
          </button>
          <button className="btn secondary" title="Sugerir mensagem (Conventional Commits)" onClick={() => setMsg(suggest())}>
            {Icon.sparkle}
          </button>
        </div>
        <p className="muted" style={{ fontSize: 12 }}>
          Dica SDD: faça commit depois de cada artefato (spec, plano, tarefas). Assim dá para voltar atrás se a IA errar.
        </p>
      </div>
      <div className="side-section">Alterações ({changes.length})</div>
      <div className="side-scroll" style={{ flex: 'none', maxHeight: '40%' }}>
        {changes.map((c) => (
          <div key={c.path} className="tree-row" style={{ paddingLeft: 14 }} onClick={() => c.st !== 'D' && s.openFile(c.path)}>
            <span className="name">{c.path}</span>
            <span className={'git-' + c.st}>{c.st}</span>
          </div>
        ))}
        {!changes.length && <p className="side-pad muted">Nenhuma alteração.</p>}
      </div>
      <div className="side-section">Histórico</div>
      <div className="side-scroll">
        {s.commits.map((c) => (
          <div key={c.id} className="side-pad" style={{ padding: '4px 14px', borderBottom: '1px solid var(--border)' }}>
            <div>{c.message}</div>
            <small className="muted mono">
              {c.id} · {c.time} · {c.files} arquivo(s)
            </small>
          </div>
        ))}
      </div>
    </>
  );
}

function LearnList() {
  const s = useStore();
  const total = modules.reduce((n, m) => n + m.lessons.length, 0);
  const pct = Math.round((s.completedLessons.length / total) * 100);
  return (
    <>
      <div className="side-title">Aprender SDD</div>
      <div className="side-pad" style={{ paddingTop: 0 }}>
        <div className="row" style={{ justifyContent: 'space-between', fontSize: 12 }}>
          <span>Progresso</span>
          <span>{pct}%</span>
        </div>
        <div className="progress">
          <div style={{ width: pct + '%' }} />
        </div>
      </div>
      <div className="side-scroll">
        {modules.map((m) => {
          const done = m.lessons.filter((l) => s.completedLessons.includes(l.id)).length;
          return (
            <div key={m.id}>
              <div className={'tree-row' + (s.activeTab === `learn://${m.id}` ? ' selected' : '')} style={{ paddingLeft: 12, height: 'auto', padding: '6px 12px' }} onClick={() => s.openFile(`learn://${m.id}`)}>
                <span style={{ fontSize: 16 }}>{m.icon}</span>
                <span className="name" style={{ whiteSpace: 'normal' }}>
                  <b>{m.title}</b>
                  <br />
                  <small className="muted">
                    {done}/{m.lessons.length} lições{s.quizScores[m.id] !== undefined ? ` · quiz ${s.quizScores[m.id]}%` : ''}
                  </small>
                </span>
                {done === m.lessons.length && <span className="ok">✓</span>}
              </div>
            </div>
          );
        })}
        <div className="side-section" style={{ marginTop: 10 }}>Laboratórios</div>
        <div className="tree-row" style={{ paddingLeft: 14 }} onClick={() => runCommand('lab.prompt')}>
          🧪 <span className="name">Prompt Lab</span>
        </div>
        <div className="tree-row" style={{ paddingLeft: 14 }} onClick={() => runCommand('lab.tokens')}>
          🔢 <span className="name">Tokens e tokens/s</span>
        </div>
        <div className="tree-row" style={{ paddingLeft: 14 }} onClick={() => runCommand('wizard.open')}>
          🚀 <span className="name">Projeto final</span>
        </div>
      </div>
    </>
  );
}

const customizationGroups: { title: string; re: RegExp; help: string; create?: { path: string; content: string } }[] = [
  { title: 'Instruções sempre ativas', re: /^(\.github\/copilot-instructions\.md|AGENTS\.md)$/, help: 'Valem para toda conversa.' },
  {
    title: 'Instruções por arquivo',
    re: /^\.github\/instructions\/.+\.instructions\.md$/,
    help: 'Aplicadas quando o arquivo aberto casa com applyTo.',
    create: { path: '.github/instructions/nova.instructions.md', content: '---\napplyTo: "**/*.css"\ndescription: Convenções de CSS\n---\n# CSS\n- Use variáveis CSS para cores.\n' },
  },
  {
    title: 'Prompt files',
    re: /^\.github\/prompts\/.+\.prompt\.md$/,
    help: 'Viram comandos /nome no chat.',
    create: { path: '.github/prompts/novo.prompt.md', content: '---\ndescription: Explica o arquivo aberto\n---\nExplique #file em linguagem simples, em até 5 tópicos.\n' },
  },
  {
    title: 'Agentes',
    re: /^\.github\/agents\/.+\.agent\.md$/,
    help: 'Papel + ferramentas + instruções.',
    create: { path: '.github/agents/revisor.agent.md', content: '---\ndescription: Revisor de código guiado por spec\ntools: [\'search\', \'usages\']\n---\nVocê revisa código. Nunca edite arquivos; apenas comente.\n' },
  },
  {
    title: 'Skills',
    re: /^\.github\/skills\/[^/]+\/SKILL\.md$/,
    help: 'Carregadas sob demanda (nome + descrição primeiro).',
    create: {
      path: '.github/skills/gerar-testes/SKILL.md',
      content: '---\nname: gerar-testes\ndescription: Gera testes a partir dos critérios de aceitação da spec. Use quando pedirem testes ou cobertura.\n---\n# Gerar testes\n1. Leia os critérios CA* da spec ativa.\n2. Crie um teste por critério, com o ID no nome.\n',
    },
  },
  { title: 'Servidores MCP', re: /^\.vscode\/mcp\.json$/, help: 'Ferramentas externas (APIs, bancos, docs internos).' },
  { title: 'Constituição', re: /^\.specify\/memory\/constitution\.md$/, help: 'Princípios inegociáveis do Spec Kit.' },
];

function CustomizeView() {
  const s = useStore();
  return (
    <>
      <div className="side-title">Personalização da IA</div>
      <div className="side-scroll">
        {customizationGroups.map((g) => {
          const list = Object.keys(s.files).filter((p) => g.re.test(p));
          return (
            <div key={g.title} style={{ marginBottom: 8 }}>
              <div className="side-section" style={{ justifyContent: 'space-between' }}>
                <span>{g.title}</span>
                {g.create && (
                  <button
                    className="icon-btn"
                    title={'Criar ' + g.title.toLowerCase()}
                    onClick={() => {
                      let p = g.create!.path;
                      let i = 2;
                      while (s.files[p] !== undefined) p = g.create!.path.replace(/(nova|novo|revisor|gerar-testes)/, `$1-${i++}`);
                      let content = g.create!.content;
                      if (p.endsWith('SKILL.md')) content = content.replace(/name: .+/, `name: ${p.split('/')[2]}`);
                      s.writeFile(p, content);
                      s.openFile(p);
                    }}
                  >
                    {Icon.plus}
                  </button>
                )}
              </div>
              <div className="muted" style={{ padding: '0 14px 2px', fontSize: 11 }}>
                {g.help}
              </div>
              {list.map((p) => (
                <div key={p} className={'tree-row' + (s.activeTab === p ? ' selected' : '')} style={{ paddingLeft: 14 }} onClick={() => s.openFile(p)} title={p}>
                  <span className="ficon">{fileBadge(p).text}</span>
                  <span className="name">{p.replace('.github/', '')}</span>
                </div>
              ))}
            </div>
          );
        })}
        <div className="side-section">Parâmetros SDD</div>
        <div className="side-pad">
          <SddParamsForm compact />
        </div>
      </div>
    </>
  );
}

function ProjectView() {
  const s = useStore();
  const features = [...new Set(Object.keys(s.files).map((p) => /^specs\/([^/]+)\//.exec(p)?.[1]).filter(Boolean))] as string[];
  return (
    <>
      <div className="side-title">Projeto final</div>
      <div className="side-pad" style={{ paddingTop: 0 }}>
        <p>Aplique tudo o que aprendeu: escolha uma ideia e percorra o ciclo SDD completo com o copiloto.</p>
        <button className="btn" style={{ width: '100%' }} onClick={() => runCommand('wizard.open')}>
          🚀 Abrir assistente do projeto
        </button>
      </div>
      <div className="side-section">Ideias prontas</div>
      {blueprints.map((b) => (
        <div key={b.id} className="tree-row" style={{ paddingLeft: 14 }} onClick={() => runCommand('wizard.open')}>
          {b.emoji} <span className="name">{b.title}</span>
        </div>
      ))}
      <div className="side-section" style={{ marginTop: 8 }}>Funcionalidades (specs/)</div>
      <div className="side-scroll">
        {features.map((f) => (
          <div
            key={f}
            className={'tree-row' + (s.activeFeature === f ? ' selected' : '')}
            style={{ paddingLeft: 14 }}
            onClick={() => {
              s.setActiveFeature(f);
              s.openFile(`specs/${f}/spec.md`);
            }}
          >
            {Icon.branch} <span className="name">{f}</span>
            {s.activeFeature === f && <span className="pill">ativa</span>}
          </div>
        ))}
        {!features.length && <p className="side-pad muted">Nenhuma ainda. Use /speckit-specify no chat.</p>}
      </div>
    </>
  );
}
