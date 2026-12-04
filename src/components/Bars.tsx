import { useMemo } from 'react';
import { useStore, type SidebarView } from '../state/store';
import { Icon } from '../lib/icons';
import { runCommand } from './commands';
import { problemsFor } from './problems';
import { modules } from '../content/modules';

const items: { id: SidebarView; icon: keyof typeof Icon; title: string }[] = [
  { id: 'explorer', icon: 'files', title: 'Explorador (Ctrl+Shift+E)' },
  { id: 'search', icon: 'search', title: 'Pesquisar (Ctrl+Shift+F)' },
  { id: 'git', icon: 'git', title: 'Controle do código-fonte (Ctrl+Shift+G)' },
  { id: 'learn', icon: 'book', title: 'Aprender SDD' },
  { id: 'customize', icon: 'sliders', title: 'Personalização da IA e parâmetros SDD' },
  { id: 'project', icon: 'rocket', title: 'Projeto final' },
];

export function ActivityBar() {
  const s = useStore();
  const changes = useMemo(
    () => Object.keys({ ...s.files, ...s.baseline }).filter((k) => s.files[k] !== s.baseline[k]).length,
    [s.files, s.baseline],
  );
  const totalLessons = modules.reduce((n, m) => n + m.lessons.length, 0);
  return (
    <nav className="activitybar" aria-label="Barra de atividades">
      {items.map((it) => (
        <button
          key={it.id}
          className={'act-btn' + (s.sidebarVisible && s.sidebarView === it.id ? ' active' : '')}
          title={it.title}
          aria-label={it.title}
          onClick={() => s.setSidebarView(it.id)}
        >
          {Icon[it.icon]}
          {it.id === 'git' && changes > 0 && <span className="act-badge">{changes}</span>}
          {it.id === 'learn' && s.completedLessons.length < totalLessons && (
            <span className="act-badge">{totalLessons - s.completedLessons.length}</span>
          )}
        </button>
      ))}
      <div className="spacer" />
      <button className="act-btn" title="Configurações do copiloto" aria-label="Configurações do copiloto" onClick={() => runCommand('copiloto.settings')}>
        {Icon.gear}
      </button>
    </nav>
  );
}

export function StatusBar() {
  const s = useStore();
  const problems = useMemo(() => problemsFor(s.files), [s.files]);
  const errs = problems.filter((p) => p.level === 'erro').length;
  const warns = problems.filter((p) => p.level === 'aviso').length;
  const last = [...s.chat].reverse().find((m) => m.stats);
  const providerLabel = { simulado: 'simulado', ollama: 'Ollama', openai: 'OpenAI-compat.' }[s.copiloto.provider];
  return (
    <footer className="statusbar">
      <button className="status-item" title="Branch atual" onClick={() => runCommand('view.git')}>
        {Icon.branch} {s.activeFeature ?? 'main'}
      </button>
      <button className="status-item" title="Problemas" onClick={() => runCommand('panel.problems')}>
        ⊗ {errs} ⚠ {warns}
      </button>
      <div className="status-spacer" />
      {s.activeTab && !s.activeTab.includes('://') && <span className="status-item">{s.activeTab.split('.').pop()?.toUpperCase()}</span>}
      <button className="status-item" title="Parâmetros SDD" onClick={() => runCommand('sdd.params')}>
        SDD: {s.sdd.enabled ? 'ligado' : 'desligado'}
      </button>
      {last?.stats && s.sdd.showTokenStats && (
        <span className="status-item" title="Velocidade da última resposta">
          ⚡ {last.stats.tps.toFixed(1)} tok/s
        </span>
      )}
      <button className="status-item" title="Configurações do copiloto" onClick={() => runCommand('copiloto.settings')}>
        {Icon.sparkle} copiloto · {providerLabel} · {s.copiloto.provider === 'simulado' ? `${s.copiloto.simulatedTps} tok/s` : s.copiloto.model}
      </button>
      <button className="status-item" title="Alternar tema" onClick={() => runCommand('theme.toggle')}>
        {s.theme === 'dark' ? '🌙' : '☀️'}
      </button>
    </footer>
  );
}
