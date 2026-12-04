import type * as monacoNs from 'monaco-editor';
import { useStore } from '../state/store';
import { sendMessage } from '../copiloto/engine';
import { prefillChat } from '../lib/Markdown';

export const editorRef: { current: monacoNs.editor.IStandaloneCodeEditor | null } = { current: null };

export interface UiCommand {
  id: string;
  label: string;
  category?: string;
  kbd?: string;
}

export const uiCommands: UiCommand[] = [
  { id: 'file.new', label: 'Novo arquivo', category: 'Arquivo', kbd: 'Alt+N' },
  { id: 'file.quickOpen', label: 'Abrir arquivo rápido', category: 'Arquivo', kbd: 'Ctrl+P' },
  { id: 'editor.close', label: 'Fechar editor', category: 'Exibir', kbd: 'Alt+W' },
  { id: 'editor.format', label: 'Formatar documento', category: 'Editor', kbd: 'Shift+Alt+F' },
  { id: 'editor.find', label: 'Localizar', category: 'Editor', kbd: 'Ctrl+F' },
  { id: 'editor.gotoLine', label: 'Ir para linha', category: 'Editor', kbd: 'Ctrl+G' },
  { id: 'view.explorer', label: 'Mostrar explorador', category: 'Exibir', kbd: 'Ctrl+Shift+E' },
  { id: 'view.search', label: 'Pesquisar nos arquivos', category: 'Exibir', kbd: 'Ctrl+Shift+F' },
  { id: 'view.git', label: 'Controle do código-fonte', category: 'Exibir', kbd: 'Ctrl+Shift+G' },
  { id: 'view.learn', label: 'Abrir trilha Aprender SDD', category: 'SDD' },
  { id: 'view.customize', label: 'Personalização da IA e parâmetros SDD', category: 'SDD' },
  { id: 'sdd.params', label: 'Abrir parâmetros SDD', category: 'SDD' },
  { id: 'chat.toggle', label: 'Alternar chat do copiloto', category: 'Copiloto', kbd: 'Ctrl+Alt+I' },
  { id: 'chat.clear', label: 'Limpar conversa', category: 'Copiloto' },
  { id: 'chat.context', label: 'Mostrar contexto enviado ao modelo', category: 'Copiloto' },
  { id: 'copiloto.settings', label: 'Configurações do copiloto local', category: 'Copiloto' },
  { id: 'speckit.specify', label: 'Spec Kit: especificar funcionalidade', category: 'SDD' },
  { id: 'speckit.clarify', label: 'Spec Kit: esclarecer spec', category: 'SDD' },
  { id: 'speckit.plan', label: 'Spec Kit: planejar', category: 'SDD' },
  { id: 'speckit.tasks', label: 'Spec Kit: gerar tarefas', category: 'SDD' },
  { id: 'speckit.analyze', label: 'Spec Kit: analisar consistência', category: 'SDD' },
  { id: 'speckit.implement', label: 'Spec Kit: implementar', category: 'SDD' },
  { id: 'lab.prompt', label: 'Abrir Prompt Lab', category: 'Aprender' },
  { id: 'lab.tokens', label: 'Abrir laboratório de tokens', category: 'Aprender' },
  { id: 'wizard.open', label: 'Iniciar projeto final', category: 'Aprender' },
  { id: 'preview.open', label: 'Pré-visualizar projeto', category: 'Executar', kbd: 'Ctrl+Shift+V' },
  { id: 'terminal.toggle', label: 'Alternar terminal', category: 'Exibir', kbd: 'Ctrl+`' },
  { id: 'panel.problems', label: 'Mostrar problemas', category: 'Exibir', kbd: 'Ctrl+Shift+M' },
  { id: 'panel.output', label: 'Mostrar saída', category: 'Exibir' },
  { id: 'sidebar.toggle', label: 'Alternar barra lateral', category: 'Exibir', kbd: 'Ctrl+B' },
  { id: 'theme.toggle', label: 'Alternar tema claro/escuro', category: 'Preferências' },
  { id: 'workspace.export', label: 'Exportar workspace', category: 'Arquivo' },
  { id: 'workspace.import', label: 'Importar workspace', category: 'Arquivo' },
  { id: 'workspace.reset', label: 'Restaurar workspace inicial', category: 'Arquivo' },
  { id: 'welcome', label: 'Boas-vindas', category: 'Ajuda' },
  { id: 'help.shortcuts', label: 'Atalhos de teclado', category: 'Ajuda' },
  { id: 'help.about', label: 'Sobre', category: 'Ajuda' },
];

function newFilePrompt() {
  const name = window.prompt('Caminho do novo arquivo (ex.: src/util.ts):');
  if (!name) return;
  const s = useStore.getState();
  const path = name.trim().replace(/^\/+/, '');
  if (s.files[path] === undefined) s.writeFile(path, '');
  s.openFile(path);
}

function download(name: string, content: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function runCommand(id: string) {
  const s = useStore.getState();
  const ed = editorRef.current;
  switch (id) {
    case 'palette':
      return s.openPalette('commands');
    case 'file.new':
      return newFilePrompt();
    case 'file.quickOpen':
      return s.openPalette('files');
    case 'file.save':
      s.log(`Salvo: ${s.activeTab ?? ''} (salvamento automático no navegador)`);
      return;
    case 'editor.close':
      if (s.activeTab) s.closeTab(s.activeTab);
      return;
    case 'editor.undo':
      return ed?.trigger('menu', 'undo', null);
    case 'editor.redo':
      return ed?.trigger('menu', 'redo', null);
    case 'editor.find':
      ed?.focus();
      return ed?.trigger('menu', 'actions.find', null);
    case 'editor.format':
      return ed?.getAction('editor.action.formatDocument')?.run();
    case 'editor.gotoLine':
      ed?.focus();
      return ed?.getAction('editor.action.gotoLine')?.run();
    case 'view.explorer':
      return useStore.setState({ sidebarView: 'explorer', sidebarVisible: true });
    case 'view.search':
      return useStore.setState({ sidebarView: 'search', sidebarVisible: true });
    case 'view.git':
      return useStore.setState({ sidebarView: 'git', sidebarVisible: true });
    case 'view.learn':
      useStore.setState({ sidebarView: 'learn', sidebarVisible: true });
      return s.openFile('learn://m1');
    case 'view.customize':
      return useStore.setState({ sidebarView: 'customize', sidebarVisible: true });
    case 'sdd.params':
      return s.openFile('sdd://params');
    case 'chat.toggle':
      return s.toggleChat();
    case 'chat.clear':
      return s.clearChat();
    case 'chat.context':
      s.toggleChat(true);
      return sendMessage('/contexto');
    case 'copiloto.settings':
      return s.openFile('copiloto://settings');
    case 'speckit.specify':
      return prefillChat('/speckit-specify ');
    case 'speckit.clarify':
      return prefillChat('/speckit-clarify');
    case 'speckit.plan':
      return prefillChat('/speckit-plan');
    case 'speckit.tasks':
      return prefillChat('/speckit-tasks');
    case 'speckit.analyze':
      return prefillChat('/speckit-analyze');
    case 'speckit.implement':
      return prefillChat('/speckit-implement');
    case 'lab.prompt':
      return s.openFile('lab://prompt');
    case 'lab.tokens':
      return s.openFile('lab://tokens');
    case 'wizard.open':
      useStore.setState({ sidebarView: 'project', sidebarVisible: true });
      return s.openFile('wizard://');
    case 'preview.open':
      return s.openFile('preview://');
    case 'terminal.toggle':
      return s.togglePanel('terminal');
    case 'panel.problems':
      return s.togglePanel('problems');
    case 'panel.output':
      return s.togglePanel('output');
    case 'sidebar.toggle':
      return s.toggleSidebar();
    case 'theme.toggle':
      return s.setTheme(s.theme === 'dark' ? 'light' : 'dark');
    case 'workspace.export':
      return download('workspace-sdd.json', JSON.stringify(s.files, null, 2));
    case 'workspace.import': {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json,application/json';
      input.onchange = async () => {
        const f = input.files?.[0];
        if (!f) return;
        try {
          const data = JSON.parse(await f.text());
          if (typeof data !== 'object' || Array.isArray(data)) throw new Error('formato inválido');
          const files: Record<string, string> = {};
          for (const [k, v] of Object.entries(data)) if (typeof v === 'string') files[k] = v;
          useStore.setState({ files });
          s.log(`Workspace importado: ${Object.keys(files).length} arquivos.`);
        } catch (e) {
          s.log('Falha ao importar: ' + (e as Error).message);
        }
      };
      input.click();
      return;
    }
    case 'workspace.reset':
      if (window.confirm('Restaurar o workspace inicial? Seus arquivos e a conversa serão apagados.')) s.resetWorkspace();
      return;
    case 'welcome':
      return s.openFile('welcome://');
    case 'help.shortcuts':
      return s.openFile('help://shortcuts');
    case 'help.about':
      return s.openFile('help://about');
  }
}

export function handleGlobalKey(e: KeyboardEvent) {
  const ctrl = e.ctrlKey || e.metaKey;
  const k = e.key.toLowerCase();
  const map: [boolean, string][] = [
    [ctrl && e.shiftKey && k === 'p', 'palette'],
    [e.key === 'F1', 'palette'],
    [ctrl && !e.shiftKey && k === 'p', 'file.quickOpen'],
    [ctrl && !e.shiftKey && k === 'b', 'sidebar.toggle'],
    [ctrl && (e.key === '`' || e.key === "'" || e.code === 'Backquote'), 'terminal.toggle'],
    [ctrl && e.altKey && k === 'i', 'chat.toggle'],
    [ctrl && e.shiftKey && k === 'e', 'view.explorer'],
    [ctrl && e.shiftKey && k === 'f', 'view.search'],
    [ctrl && e.shiftKey && k === 'g', 'view.git'],
    [ctrl && e.shiftKey && k === 'm', 'panel.problems'],
    [ctrl && e.shiftKey && k === 'v', 'preview.open'],
    [ctrl && !e.shiftKey && k === 's', 'file.save'],
    [e.altKey && !ctrl && k === 'n', 'file.new'],
    [e.altKey && !ctrl && k === 'w', 'editor.close'],
  ];
  for (const [hit, cmd] of map)
    if (hit) {
      e.preventDefault();
      e.stopPropagation();
      runCommand(cmd);
      return;
    }
}
