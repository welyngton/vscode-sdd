import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../state/store';
import { Icon } from '../lib/icons';
import { problemsFor } from './problems';
import { runTests } from '../lib/testRunner';
import { listModels } from '../copiloto/client';
import { runCommand } from './commands';

export function Panel({ height }: { height: number }) {
  const s = useStore();
  const problems = useMemo(() => problemsFor(s.files), [s.files]);
  return (
    <section className="panel" style={{ height }}>
      <div className="panel-tabs">
        {(['problems', 'output', 'terminal'] as const).map((t) => (
          <button key={t} className={'panel-tab' + (s.panelTab === t ? ' active' : '')} onClick={() => useStore.setState({ panelTab: t })}>
            {{ problems: `Problemas${problems.length ? ` (${problems.length})` : ''}`, output: 'Saída', terminal: 'Terminal' }[t]}
          </button>
        ))}
        <div style={{ flex: 1 }} />
        <button className="icon-btn" title="Fechar painel" onClick={() => s.togglePanel()}>
          {Icon.close}
        </button>
      </div>
      <div className="panel-body">
        {s.panelTab === 'terminal' && <Terminal />}
        {s.panelTab === 'output' && <Output />}
        {s.panelTab === 'problems' &&
          (problems.length ? (
            problems.map((p, i) => (
              <div key={i} className="issue" onClick={() => s.openFile(p.path)}>
                <span className={p.level === 'erro' ? 'err' : 'warn'}>{p.level === 'erro' ? '⊗' : '⚠'}</span>
                <span>{p.message}</span>
                <span className="muted">{p.path}</span>
              </div>
            ))
          ) : (
            <p className="muted">Nenhum problema foi detectado no workspace.</p>
          ))}
      </div>
    </section>
  );
}

function Output() {
  const out = useStore((s) => s.output);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current?.closest('.panel-body');
    if (el) el.scrollTop = el.scrollHeight;
  }, [out.length]);
  return (
    <div className="terminal">
      {out.map((o, i) => (
        <div key={i}>
          <span className="term-dim">[{o.time}]</span> {o.text}
        </div>
      ))}
      <div ref={ref} />
    </div>
  );
}

interface Line {
  text: string;
  cls?: string;
}

const banner: Line[] = [
  { text: 'Terminal simulado do VS Code SDD. Digite "help" para ver os comandos.', cls: 'term-dim' },
];

function Terminal() {
  const [lines, setLines] = useState<Line[]>(banner);
  const [input, setInput] = useState('');
  const [hist, setHist] = useState<string[]>([]);
  const [hi, setHi] = useState(-1);
  const [cwd, setCwd] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const el = endRef.current?.closest('.panel-body');
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  const print = (...ls: (string | Line)[]) => setLines((p) => [...p, ...ls.map((l) => (typeof l === 'string' ? { text: l } : l))]);

  const resolve = (p: string) => {
    if (!p || p === '.') return cwd;
    const base = p.startsWith('/') ? [] : cwd ? cwd.split('/') : [];
    for (const seg of p.split('/')) {
      if (seg === '..') base.pop();
      else if (seg && seg !== '.') base.push(seg);
    }
    return base.join('/');
  };

  const exec = async (raw: string) => {
    const st = useStore.getState();
    const files = st.files;
    print({ text: `${cwd ? '~/' + cwd : '~'} $ ${raw}`, cls: 'term-prompt' });
    const [cmd, ...args] = raw.trim().split(/\s+/);
    const isDir = (d: string) => d === '' || Object.keys(files).some((f) => f.startsWith(d + '/'));
    switch (cmd) {
      case '':
        return;
      case 'help':
        return print(
          'Comandos disponíveis:',
          '  ls [dir] · tree · cd <dir> · pwd · cat <arq> · touch <arq> · mkdir <dir> · rm <arq> · code <arq> · echo · clear',
          '  git status · git log · git add . · git commit -m "msg"',
          '  specify init <nome> --integration copilot · specify check   (CLI do Spec Kit)',
          '  uv tool install specify-cli',
          '  ollama list · ollama ps · ollama pull <modelo>   (servidor local)',
          '  npm test   (roda tests/*.test.js de verdade) · npm run dev / preview',
        );
      case 'clear':
        return setLines([]);
      case 'pwd':
        return print('/workspace/vscode-sdd' + (cwd ? '/' + cwd : ''));
      case 'cd': {
        const d = resolve(args[0] ?? '');
        if (!args[0]) return setCwd('');
        if (!isDir(d)) return print({ text: `cd: diretório não encontrado: ${args[0]}`, cls: 'term-err' });
        return setCwd(d);
      }
      case 'ls': {
        const d = resolve(args.find((a) => !a.startsWith('-')) ?? '');
        const all = args.includes('-a') || args.includes('-la');
        const set = new Set<string>();
        for (const f of Object.keys(files)) {
          if (d && !f.startsWith(d + '/')) continue;
          const rest = d ? f.slice(d.length + 1) : f;
          const first = rest.split('/')[0];
          if (first === '.keep') continue;
          if (!all && first.startsWith('.')) continue;
          set.add(rest.includes('/') ? first + '/' : first);
        }
        return print([...set].sort().join('  ') || '(vazio)');
      }
      case 'tree': {
        const d = resolve(args[0] ?? '');
        const list = Object.keys(files)
          .filter((f) => !d || f.startsWith(d + '/'))
          .filter((f) => !f.endsWith('.keep'))
          .sort();
        return print(...list.map((f) => '  '.repeat((d ? f.slice(d.length + 1) : f).split('/').length - 1) + '├─ ' + f.split('/').pop()));
      }
      case 'cat': {
        const p = resolve(args[0] ?? '');
        if (files[p] === undefined) return print({ text: `cat: ${args[0]}: arquivo não encontrado`, cls: 'term-err' });
        return print(files[p]);
      }
      case 'code': {
        const p = resolve(args[0] ?? '');
        if (files[p] === undefined) st.writeFile(p, '');
        return st.openFile(p);
      }
      case 'touch': {
        const p = resolve(args[0] ?? '');
        if (!args[0]) return print({ text: 'touch: informe o arquivo', cls: 'term-err' });
        if (files[p] === undefined) st.writeFile(p, '');
        return;
      }
      case 'mkdir':
        if (!args[0]) return print({ text: 'mkdir: informe o diretório', cls: 'term-err' });
        return st.writeFile(resolve(args.filter((a) => a !== '-p')[0]) + '/.keep', '');
      case 'rm': {
        const p = resolve(args.filter((a) => !a.startsWith('-'))[0] ?? '');
        if (!p || (files[p] === undefined && !isDir(p))) return print({ text: `rm: ${args[0] ?? ''}: não encontrado`, cls: 'term-err' });
        return st.deleteFile(p);
      }
      case 'echo': {
        const m = /^echo\s+(["']?)(.*)\1\s*>\s*(\S+)$/.exec(raw.trim());
        if (m) return st.writeFile(resolve(m[3]), m[2] + '\n');
        return print(args.join(' ').replace(/^["']|["']$/g, ''));
      }
      case 'git': {
        const changes = Object.keys({ ...files, ...st.baseline }).filter((k) => files[k] !== st.baseline[k] && !k.endsWith('.keep'));
        if (args[0] === 'status') {
          print(`No ramo ${st.activeFeature ?? 'main'}`);
          if (!changes.length) return print('nada para commitar, árvore de trabalho limpa');
          return print(
            'Alterações:',
            ...changes.map((c) => ({ text: `  ${st.baseline[c] === undefined ? 'novo:     ' : files[c] === undefined ? 'removido: ' : 'modificado:'} ${c}`, cls: 'term-err' })),
          );
        }
        if (args[0] === 'log') return print(...st.commits.map((c) => ({ text: `${c.id} ${c.message}`, cls: undefined })));
        if (args[0] === 'add') return print({ text: `${changes.length} arquivo(s) preparados`, cls: 'term-dim' });
        if (args[0] === 'commit') {
          const msg = /-m\s+["'](.+)["']/.exec(raw)?.[1] ?? /-m\s+(.+)/.exec(raw)?.[1];
          if (!msg) return print({ text: 'use: git commit -m "mensagem"', cls: 'term-err' });
          if (!changes.length) return print('nada para commitar');
          st.commit(msg);
          return print(`[${st.activeFeature ?? 'main'}] ${msg}`, ` ${changes.length} arquivo(s) alterado(s)`);
        }
        if (args[0] === 'checkout' || args[0] === 'switch') {
          const b = args[args.length - 1];
          const f = Object.keys(files).some((p) => p.startsWith(`specs/${b}/`));
          st.setActiveFeature(f ? b : null);
          return print(`Mudou para o ramo '${b}'`);
        }
        return print({ text: 'git (simulado): status, log, add, commit -m, checkout <branch>', cls: 'term-dim' });
      }
      case 'uv':
        if (args.join(' ').startsWith('tool install specify-cli'))
          return print('Resolved 21 packages in 412ms', 'Installed 1 executable: specify', { text: '✓ specify-cli instalado (simulado)', cls: 'term-prompt' });
        return print({ text: 'uv (simulado): tool install specify-cli', cls: 'term-dim' });
      case 'specify': {
        if (args[0] === 'check' || args[0] === 'version')
          return print('Verificando ferramentas...', '  ✓ git', '  ✓ code (VS Code)', '  ✓ copiloto (local)', { text: 'Specify CLI pronto para uso.', cls: 'term-prompt' });
        if (args[0] === 'init') {
          const missing = ['.specify/memory/constitution.md', '.specify/templates/spec-template.md'].filter((p) => files[p] === undefined);
          const { initialFiles } = await import('../content/workspace');
          const add: Record<string, string> = {};
          for (const p of Object.keys(initialFiles)) if ((p.startsWith('.specify/') || p.startsWith('.github/')) && files[p] === undefined) add[p] = initialFiles[p];
          st.writeFiles(add);
          return print(
            '███ SPECIFY ███  Spec Kit (simulado)',
            `Projeto: ${args[1] ?? '.'} · integração: ${args.includes('--integration') ? args[args.indexOf('--integration') + 1] : args.includes('--ai') ? args[args.indexOf('--ai') + 1] : 'copilot'}`,
            '├─ .specify/memory/constitution.md',
            '├─ .specify/templates/ (spec, plan, tasks, checklist)',
            '├─ .github/prompts/ e .github/skills/',
            { text: `✓ ${Object.keys(add).length || missing.length} arquivo(s) restaurado(s). Próximo passo: /speckit-constitution no chat.`, cls: 'term-prompt' },
          );
        }
        return print({ text: 'specify (simulado): init <nome> --integration copilot · check', cls: 'term-dim' });
      }
      case 'ollama': {
        const cfg = st.copiloto;
        if (args[0] === 'list' || args[0] === 'ls' || args[0] === 'ps') {
          if (cfg.provider === 'ollama') {
            try {
              const models = await listModels(cfg);
              return print('NAME', ...models);
            } catch (e) {
              return print({ text: 'Não consegui falar com ' + cfg.baseUrl + ': ' + (e as Error).message, cls: 'term-err' });
            }
          }
          return print('NAME                    SIZE      (exemplo simulado)', 'qwen2.5-coder:7b        4.7 GB', 'llama3.1:8b             4.9 GB', 'deepseek-coder-v2:16b   8.9 GB', {
            text: 'Conecte seu Ollama em Configurações do copiloto para ver os modelos reais.',
            cls: 'term-dim',
          });
        }
        if (args[0] === 'pull')
          return print(`pulling manifest ${args[1] ?? ''}`, 'Este é um terminal simulado: rode este comando no terminal da sua máquina/servidor.', { text: 'Dica: modelos 7B quantizados (Q4) rodam em GPUs de 8 GB.', cls: 'term-dim' });
        if (args[0] === 'serve')
          return print('Rode no servidor: OLLAMA_ORIGINS="' + location.origin + '" ollama serve', { text: 'OLLAMA_ORIGINS libera o acesso (CORS) desta página.', cls: 'term-dim' });
        return print({ text: 'ollama (simulado): list, ps, pull <modelo>, serve', cls: 'term-dim' });
      }
      case 'npm':
      case 'pnpm':
      case 'yarn': {
        const sub = args.join(' ');
        if (/^(run )?(dev|start|preview)/.test(sub)) {
          print('  VITE ready in 312 ms', '  ➜  Local: preview://  (abrindo pré-visualização)');
          return runCommand('preview.open');
        }
        if (/^(run )?test|^t$/.test(sub)) {
          print({ text: 'Executando tests/*.test.js…', cls: 'term-dim' });
          const r = await runTests(files);
          if (r.error) return print({ text: r.error, cls: 'term-err' });
          print({ text: `Arquivos carregados: ${r.loaded.join(', ') || '(nenhum de src/ sem DOM)'}`, cls: 'term-dim' });
          for (const t of r.results) print({ text: `${t.ok ? ' ✓' : ' ✗'} ${t.name}${t.error ? '  → ' + t.error : ''}`, cls: t.ok ? 'term-prompt' : 'term-err' });
          const ok = r.results.filter((t) => t.ok).length;
          return print({ text: `\nTestes: ${ok} passaram, ${r.results.length - ok} falharam, ${r.results.length} no total`, cls: ok === r.results.length ? 'term-prompt' : 'term-err' });
        }
        if (/^(i|install)/.test(sub)) return print('added 0 packages in 0.4s (simulado: nada para instalar, o projeto usa JS puro)');
        if (/^(run )?build/.test(sub)) return print('vite v7 building for production...', '✓ built in 0.8s (simulado)');
        return print({ text: 'npm (simulado): test, run dev, run build, install', cls: 'term-dim' });
      }
      case 'preview':
        return runCommand('preview.open');
      default:
        return print({ text: `${cmd}: comando não encontrado. Digite "help".`, cls: 'term-err' });
    }
  };

  return (
    <div className="terminal" onClick={() => inputRef.current?.focus()}>
      {lines.map((l, i) => (
        <div key={i} className={l.cls}>
          {l.text}
        </div>
      ))}
      <div style={{ display: 'flex' }}>
        <span className="term-prompt">{cwd ? '~/' + cwd : '~'} $&nbsp;</span>
        <input
          ref={inputRef}
          value={input}
          aria-label="Terminal"
          autoFocus
          spellCheck={false}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              const v = input;
              setInput('');
              setHist((h) => [v, ...h].slice(0, 50));
              setHi(-1);
              void exec(v);
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              const n = Math.min(hi + 1, hist.length - 1);
              if (hist[n] !== undefined) {
                setHi(n);
                setInput(hist[n]);
              }
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              const n = hi - 1;
              setHi(Math.max(n, -1));
              setInput(n >= 0 ? hist[n] : '');
            } else if (e.key === 'l' && e.ctrlKey) {
              e.preventDefault();
              setLines([]);
            }
          }}
        />
      </div>
      <div ref={endRef} />
    </div>
  );
}
