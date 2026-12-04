import { useEffect, useRef, useState } from 'react';
import { useStore } from '../state/store';
import { Icon } from '../lib/icons';
import { runCommand } from './commands';

interface MenuEntry {
  label?: string;
  cmd?: string;
  kbd?: string;
  sep?: boolean;
}

const menus: Record<string, MenuEntry[]> = {
  Arquivo: [
    { label: 'Novo arquivo...', cmd: 'file.new', kbd: 'Alt+N' },
    { label: 'Abrir arquivo...', cmd: 'file.quickOpen', kbd: 'Ctrl+P' },
    { sep: true },
    { label: 'Salvar', cmd: 'file.save', kbd: 'Ctrl+S' },
    { label: 'Fechar editor', cmd: 'editor.close', kbd: 'Alt+W' },
    { sep: true },
    { label: 'Exportar workspace (.json)', cmd: 'workspace.export' },
    { label: 'Importar workspace (.json)', cmd: 'workspace.import' },
    { label: 'Restaurar workspace inicial', cmd: 'workspace.reset' },
  ],
  Editar: [
    { label: 'Desfazer', cmd: 'editor.undo', kbd: 'Ctrl+Z' },
    { label: 'Refazer', cmd: 'editor.redo', kbd: 'Ctrl+Y' },
    { sep: true },
    { label: 'Localizar', cmd: 'editor.find', kbd: 'Ctrl+F' },
    { label: 'Localizar nos arquivos', cmd: 'view.search', kbd: 'Ctrl+Shift+F' },
    { label: 'Formatar documento', cmd: 'editor.format', kbd: 'Shift+Alt+F' },
  ],
  Exibir: [
    { label: 'Paleta de comandos...', cmd: 'palette', kbd: 'Ctrl+Shift+P' },
    { sep: true },
    { label: 'Explorador', cmd: 'view.explorer', kbd: 'Ctrl+Shift+E' },
    { label: 'Pesquisar', cmd: 'view.search', kbd: 'Ctrl+Shift+F' },
    { label: 'Controle do código-fonte', cmd: 'view.git', kbd: 'Ctrl+Shift+G' },
    { label: 'Aprender SDD', cmd: 'view.learn' },
    { label: 'Personalização da IA', cmd: 'view.customize' },
    { sep: true },
    { label: 'Chat do copiloto', cmd: 'chat.toggle', kbd: 'Ctrl+Alt+I' },
    { label: 'Terminal', cmd: 'terminal.toggle', kbd: 'Ctrl+`' },
    { label: 'Barra lateral', cmd: 'sidebar.toggle', kbd: 'Ctrl+B' },
    { label: 'Alternar tema claro/escuro', cmd: 'theme.toggle' },
  ],
  Ir: [
    { label: 'Ir para arquivo...', cmd: 'file.quickOpen', kbd: 'Ctrl+P' },
    { label: 'Ir para linha...', cmd: 'editor.gotoLine', kbd: 'Ctrl+G' },
  ],
  Executar: [
    { label: 'Pré-visualizar projeto', cmd: 'preview.open', kbd: 'Ctrl+Shift+V' },
    { label: 'Iniciar projeto final', cmd: 'wizard.open' },
  ],
  Terminal: [
    { label: 'Novo terminal', cmd: 'terminal.toggle', kbd: 'Ctrl+`' },
    { label: 'Saída', cmd: 'panel.output' },
    { label: 'Problemas', cmd: 'panel.problems', kbd: 'Ctrl+Shift+M' },
  ],
  Ajuda: [
    { label: 'Boas-vindas', cmd: 'welcome' },
    { label: 'Atalhos de teclado', cmd: 'help.shortcuts' },
    { label: 'Configurar copiloto local', cmd: 'copiloto.settings' },
    { label: 'Sobre', cmd: 'help.about' },
  ],
};

export function TitleBar() {
  const [open, setOpen] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const s = useStore();
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(null);
    };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, []);

  return (
    <div className="titlebar" ref={ref}>
      <svg className="logo" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="6" fill="#0078d4" />
        <path d="M9 11l6 5-6 5M17 22h7" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {Object.entries(menus).map(([name, items]) => (
        <div key={name} className="menu-wrap" style={{ position: 'relative' }}>
          <button
            className={'menu-btn' + (open === name ? ' open' : '')}
            onClick={() => setOpen(open === name ? null : name)}
            onMouseEnter={() => open && setOpen(name)}
          >
            {name}
          </button>
          {open === name && (
            <div className="menu-dd" role="menu">
              {items.map((it, i) =>
                it.sep ? (
                  <div key={i} className="menu-sep" />
                ) : (
                  <button
                    key={i}
                    className="menu-item"
                    role="menuitem"
                    onClick={() => {
                      setOpen(null);
                      runCommand(it.cmd!);
                    }}
                  >
                    <span>{it.label}</span>
                    {it.kbd && <kbd>{it.kbd}</kbd>}
                  </button>
                ),
              )}
            </div>
          )}
        </div>
      ))}
      <div className="title-center">
        <button className="title-search" onClick={() => s.openPalette('files')}>
          🔎 vscode-sdd — buscar arquivos (Ctrl+P)
        </button>
      </div>
      <div className="title-actions">
        <button className="icon-btn palette-only" title="Paleta de comandos" onClick={() => s.openPalette('commands')}>
          ⌘
        </button>
        <button className={'icon-btn' + (s.sidebarVisible ? ' active' : '')} title="Barra lateral (Ctrl+B)" onClick={s.toggleSidebar}>
          {Icon.sidebar}
        </button>
        <button className={'icon-btn' + (s.panelVisible ? ' active' : '')} title="Painel (Ctrl+`)" onClick={() => s.togglePanel()}>
          {Icon.layout}
        </button>
        <button className={'icon-btn' + (s.chatVisible ? ' active' : '')} title="Chat do copiloto (Ctrl+Alt+I)" onClick={() => s.toggleChat()}>
          {Icon.panelRight}
        </button>
      </div>
    </div>
  );
}
