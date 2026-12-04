import { lazy, Suspense, useState } from 'react';
import Editor from '@monaco-editor/react';
import '../lib/monacoSetup';
import { useStore } from '../state/store';
import { Icon, fileBadge, languageOf } from '../lib/icons';
import { Markdown } from '../lib/Markdown';
import { editorRef } from './commands';
import { isCustomizationFile, validateCustomization } from '../lib/frontmatter';
import { Welcome, HelpPage } from './Welcome';
import { SddParamsPage } from './SddParams';

const CopilotoSettings = lazy(() => import('./CopilotoSettings'));
const LearnPage = lazy(() => import('./Learn'));
const PromptLab = lazy(() => import('./Labs').then((m) => ({ default: m.PromptLab })));
const TokenLab = lazy(() => import('./Labs').then((m) => ({ default: m.TokenLab })));
const Wizard = lazy(() => import('./Wizard'));
const Preview = lazy(() => import('./Preview'));

function tabTitle(t: string) {
  if (t === 'welcome://') return 'Boas-vindas';
  if (t === 'copiloto://settings') return 'Configurações do copiloto';
  if (t === 'sdd://params') return 'Parâmetros SDD';
  if (t.startsWith('learn://')) return 'Aprender: ' + t.slice(8).toUpperCase();
  if (t === 'lab://prompt') return 'Prompt Lab';
  if (t === 'lab://tokens') return 'Tokens e tokens/s';
  if (t === 'wizard://') return 'Projeto final';
  if (t === 'preview://') return 'Pré-visualização';
  if (t === 'help://shortcuts') return 'Atalhos';
  if (t === 'help://about') return 'Sobre';
  return t.split('/').pop() ?? t;
}

function tabIcon(t: string) {
  if (t.includes('://')) {
    const map: Record<string, string> = { welcome: '👋', copiloto: '⚙️', sdd: '🎛️', learn: '📘', lab: '🧪', wizard: '🚀', preview: '▶️', help: '❔' };
    return map[t.split('://')[0]] ?? '•';
  }
  return fileBadge(t).text;
}

export function EditorArea() {
  const s = useStore();
  const [mdMode, setMdMode] = useState<Record<string, 'code' | 'preview' | 'split'>>({});
  const active = s.activeTab;
  const isFile = active && !active.includes('://') && s.files[active] !== undefined;
  // specs abrem lado a lado (código + visualização); o resto abre como código
  const mode = active ? mdMode[active] ?? (active.startsWith('specs/') && active.endsWith('.md') ? 'split' : 'code') : 'code';

  return (
    <div className="editor-area">
      <div className="tabs" role="tablist">
        {s.openTabs.map((t) => (
          <div
            key={t}
            role="tab"
            aria-selected={t === active}
            className={'tab' + (t === active ? ' active' : '')}
            onClick={() => s.setActiveTab(t)}
            onMouseDown={(e) => {
              if (e.button === 1) {
                e.preventDefault();
                s.closeTab(t);
              }
            }}
            title={t}
          >
            <span style={{ fontSize: 11, color: t.includes('://') ? undefined : fileBadge(t).color }}>{tabIcon(t)}</span>
            <span>{tabTitle(t)}</span>
            <button
              className="close"
              aria-label="Fechar"
              onClick={(e) => {
                e.stopPropagation();
                s.closeTab(t);
              }}
            >
              <span style={{ width: 12, display: 'inline-grid' }}>{Icon.close}</span>
            </button>
          </div>
        ))}
      </div>
      {isFile && (
        <div className="breadcrumbs">
          <span>{active!.split('/').join(' › ')}</span>
          <span className="crumb-actions">
            {active!.endsWith('.md') && (
              <>
                <button className={'icon-btn' + (mode === 'code' ? ' active' : '')} title="Código" onClick={() => setMdMode({ ...mdMode, [active!]: 'code' })}>
                  {Icon.edit}
                </button>
                <button className={'icon-btn' + (mode === 'split' ? ' active' : '')} title="Lado a lado" onClick={() => setMdMode({ ...mdMode, [active!]: 'split' })}>
                  {Icon.split}
                </button>
                <button className={'icon-btn' + (mode === 'preview' ? ' active' : '')} title="Visualizar markdown" onClick={() => setMdMode({ ...mdMode, [active!]: 'preview' })}>
                  {Icon.preview}
                </button>
              </>
            )}
            {(active === 'index.html' || active!.startsWith('src/')) && (
              <button className="icon-btn" title="Pré-visualizar (Ctrl+Shift+V)" onClick={() => s.openFile('preview://')}>
                {Icon.play}
              </button>
            )}
          </span>
        </div>
      )}
      <div className="editor-content">
        <Suspense fallback={<div className="page muted">Carregando…</div>}>
          {!active && <Empty />}
          {active && isFile && (
            <div style={{ display: 'flex', height: '100%' }}>
              {mode !== 'preview' && (
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                  {isCustomizationFile(active) && <Validation path={active} text={s.files[active]} />}
                  <div style={{ flex: 1, minHeight: 0 }}>
                    <Editor
                      path={active}
                      language={languageOf(active)}
                      value={s.files[active]}
                      theme={s.theme === 'dark' ? 'vs-dark' : 'vs'}
                      onChange={(v) => s.writeFile(active, v ?? '')}
                      onMount={(ed) => {
                        editorRef.current = ed;
                      }}
                      options={{
                        fontSize: 14,
                        minimap: { enabled: true },
                        wordWrap: active.endsWith('.md') ? 'on' : 'off',
                        automaticLayout: true,
                        scrollBeyondLastLine: false,
                        tabSize: 2,
                        renderWhitespace: 'selection',
                        bracketPairColorization: { enabled: true },
                      }}
                    />
                  </div>
                </div>
              )}
              {mode !== 'code' && (
                <div className="page" style={{ flex: 1, borderLeft: mode === 'split' ? '1px solid var(--border)' : undefined }}>
                  <Markdown text={s.files[active]} />
                </div>
              )}
            </div>
          )}
          {active === 'welcome://' && <Welcome />}
          {active === 'copiloto://settings' && <CopilotoSettings />}
          {active === 'sdd://params' && <SddParamsPage />}
          {active?.startsWith('learn://') && <LearnPage moduleId={active.slice(8)} />}
          {active === 'lab://prompt' && <PromptLab />}
          {active === 'lab://tokens' && <TokenLab />}
          {active === 'wizard://' && <Wizard />}
          {active === 'preview://' && <Preview />}
          {active?.startsWith('help://') && <HelpPage page={active.slice(7)} />}
          {active && !active.includes('://') && s.files[active] === undefined && (
            <div className="page muted">O arquivo {active} não existe mais.</div>
          )}
        </Suspense>
      </div>
    </div>
  );
}

function Validation({ path, text }: { path: string; text: string }) {
  const issues = validateCustomization(path, text);
  const kind = path.endsWith('SKILL.md')
    ? 'Skill'
    : path.endsWith('.prompt.md')
      ? 'Prompt file'
      : path.endsWith('.agent.md')
        ? 'Agente personalizado'
        : path.endsWith('.instructions.md')
          ? 'Instruções por arquivo'
          : 'Instruções sempre ativas';
  return (
    <div style={{ padding: '4px 12px', borderBottom: '1px solid var(--border)', fontSize: 12, background: 'var(--bg-side)' }}>
      <b>{kind}</b> ·{' '}
      {issues.map((i, k) => (
        <span key={k} className={i.level === 'erro' ? 'err' : i.level === 'aviso' ? 'warn' : 'ok'} style={{ marginRight: 10 }}>
          {i.level === 'erro' ? '⊗' : i.level === 'aviso' ? '⚠' : 'ℹ'} {i.message}
        </span>
      ))}
    </div>
  );
}

function Empty() {
  return (
    <div className="page" style={{ display: 'grid', placeItems: 'center', color: 'var(--fg-muted)' }}>
      <div style={{ textAlign: 'center', lineHeight: 2 }}>
        <div style={{ fontSize: 64, opacity: 0.2 }}>⌨</div>
        <div>
          Mostrar comandos <span className="kbd">Ctrl+Shift+P</span>
        </div>
        <div>
          Abrir arquivo <span className="kbd">Ctrl+P</span>
        </div>
        <div>
          Chat do copiloto <span className="kbd">Ctrl+Alt+I</span>
        </div>
      </div>
    </div>
  );
}
