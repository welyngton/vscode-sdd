import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { initialFiles } from '../content/workspace';

export type SidebarView = 'explorer' | 'search' | 'git' | 'learn' | 'project' | 'customize';
export type PanelTab = 'terminal' | 'problems' | 'output';
export type Provider = 'simulado' | 'ollama' | 'openai';

export interface CopilotoConfig {
  provider: Provider;
  baseUrl: string;
  model: string;
  apiKey: string;
  temperature: number;
  maxTokens: number;
  contextWindow: number;
  systemPrompt: string;
  /** Velocidade do modo simulado, para sentir a diferença de tokens/s. */
  simulatedTps: number;
}

/** Parâmetros que ligam/desligam práticas de SDD no copiloto. */
export interface SddParams {
  enabled: boolean;
  includeConstitution: boolean;
  includeInstructions: boolean;
  includeSkills: boolean;
  includeActiveFile: boolean;
  planBeforeImplement: boolean;
  requireClarify: boolean;
  showTokenStats: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  stats?: { tokens: number; seconds: number; tps: number; promptTokens: number; ttft: number };
  error?: boolean;
}

export interface OutputLine {
  time: string;
  text: string;
}

interface State {
  files: Record<string, string>;
  openTabs: string[];
  activeTab: string | null;
  sidebarView: SidebarView;
  sidebarVisible: boolean;
  panelVisible: boolean;
  panelTab: PanelTab;
  chatVisible: boolean;
  theme: 'dark' | 'light';
  paletteOpen: boolean;
  paletteMode: 'commands' | 'files';
  copiloto: CopilotoConfig;
  sdd: SddParams;
  chat: ChatMessage[];
  output: OutputLine[];
  completedLessons: string[];
  quizScores: Record<string, number>;
  activeFeature: string | null;
  baseline: Record<string, string>;
  commits: { id: string; message: string; time: string; files: number }[];

  openFile: (path: string) => void;
  closeTab: (path: string) => void;
  setActiveTab: (path: string) => void;
  writeFile: (path: string, content: string) => void;
  writeFiles: (files: Record<string, string>) => void;
  deleteFile: (path: string) => void;
  renameFile: (from: string, to: string) => void;
  setSidebarView: (v: SidebarView) => void;
  toggleSidebar: () => void;
  togglePanel: (tab?: PanelTab) => void;
  toggleChat: (force?: boolean) => void;
  setTheme: (t: 'dark' | 'light') => void;
  openPalette: (mode?: 'commands' | 'files') => void;
  closePalette: () => void;
  setCopiloto: (patch: Partial<CopilotoConfig>) => void;
  setSdd: (patch: Partial<SddParams>) => void;
  pushChat: (m: ChatMessage) => void;
  updateChat: (id: string, patch: Partial<ChatMessage>) => void;
  clearChat: () => void;
  log: (text: string) => void;
  completeLesson: (id: string) => void;
  setQuizScore: (id: string, score: number) => void;
  setActiveFeature: (f: string | null) => void;
  resetWorkspace: () => void;
  commit: (message: string) => void;
}

export const defaultCopiloto: CopilotoConfig = {
  provider: 'simulado',
  baseUrl: 'http://localhost:11434',
  model: 'qwen2.5-coder:7b',
  apiKey: '',
  temperature: 0.2,
  maxTokens: 2048,
  contextWindow: 8192,
  systemPrompt:
    'Você é o copiloto, um assistente de programação que roda em infraestrutura local (on-premise). ' +
    'Responda em português do Brasil, seja objetivo, siga Spec-Driven Development: entenda o problema, ' +
    'escreva/consulte a spec, planeje e só então implemente. Quando faltar informação, pergunte.',
  simulatedTps: 25,
};

export const defaultSdd: SddParams = {
  enabled: true,
  includeConstitution: true,
  includeInstructions: true,
  includeSkills: true,
  includeActiveFile: true,
  planBeforeImplement: true,
  requireClarify: true,
  showTokenStats: true,
};

const now = () => new Date().toLocaleTimeString('pt-BR');

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      files: initialFiles,
      openTabs: ['welcome://'],
      activeTab: 'welcome://',
      sidebarView: 'explorer',
      sidebarVisible: true,
      panelVisible: true,
      panelTab: 'terminal',
      chatVisible: true,
      theme: 'dark',
      paletteOpen: false,
      paletteMode: 'commands',
      copiloto: defaultCopiloto,
      sdd: defaultSdd,
      chat: [],
      output: [{ time: now(), text: 'VS Code SDD iniciado. Bem-vindo!' }],
      completedLessons: [],
      quizScores: {},
      activeFeature: null,
      baseline: initialFiles,
      commits: [{ id: 'a1b2c3d', message: 'chore: estrutura inicial do workspace SDD', time: new Date().toLocaleString('pt-BR'), files: Object.keys(initialFiles).length }],

      openFile: (path) =>
        set((s) => ({
          openTabs: s.openTabs.includes(path) ? s.openTabs : [...s.openTabs, path],
          activeTab: path,
        })),
      closeTab: (path) =>
        set((s) => {
          const idx = s.openTabs.indexOf(path);
          const tabs = s.openTabs.filter((t) => t !== path);
          let active = s.activeTab;
          if (active === path) active = tabs[Math.min(idx, tabs.length - 1)] ?? null;
          return { openTabs: tabs, activeTab: active };
        }),
      setActiveTab: (path) => set({ activeTab: path }),
      writeFile: (path, content) => set((s) => ({ files: { ...s.files, [path]: content } })),
      writeFiles: (files) => set((s) => ({ files: { ...s.files, ...files } })),
      deleteFile: (path) =>
        set((s) => {
          const files = { ...s.files };
          for (const k of Object.keys(files)) if (k === path || k.startsWith(path + '/')) delete files[k];
          const tabs = s.openTabs.filter((t) => t !== path && !t.startsWith(path + '/'));
          return { files, openTabs: tabs, activeTab: tabs.includes(s.activeTab ?? '') ? s.activeTab : tabs[0] ?? null };
        }),
      renameFile: (from, to) =>
        set((s) => {
          const files: Record<string, string> = {};
          for (const [k, v] of Object.entries(s.files)) {
            if (k === from) files[to] = v;
            else if (k.startsWith(from + '/')) files[to + k.slice(from.length)] = v;
            else files[k] = v;
          }
          const ren = (t: string) => (t === from ? to : t.startsWith(from + '/') ? to + t.slice(from.length) : t);
          return { files, openTabs: s.openTabs.map(ren), activeTab: s.activeTab ? ren(s.activeTab) : null };
        }),
      setSidebarView: (v) =>
        set((s) => ({ sidebarView: v, sidebarVisible: s.sidebarView === v ? !s.sidebarVisible : true })),
      toggleSidebar: () => set((s) => ({ sidebarVisible: !s.sidebarVisible })),
      togglePanel: (tab) =>
        set((s) => {
          if (tab && (!s.panelVisible || s.panelTab !== tab)) return { panelVisible: true, panelTab: tab };
          return { panelVisible: !s.panelVisible };
        }),
      toggleChat: (force) => set((s) => ({ chatVisible: force ?? !s.chatVisible })),
      setTheme: (theme) => set({ theme }),
      openPalette: (mode = 'commands') => set({ paletteOpen: true, paletteMode: mode }),
      closePalette: () => set({ paletteOpen: false }),
      setCopiloto: (patch) => set((s) => ({ copiloto: { ...s.copiloto, ...patch } })),
      setSdd: (patch) => set((s) => ({ sdd: { ...s.sdd, ...patch } })),
      pushChat: (m) => set((s) => ({ chat: [...s.chat, m] })),
      updateChat: (id, patch) => set((s) => ({ chat: s.chat.map((m) => (m.id === id ? { ...m, ...patch } : m)) })),
      clearChat: () => set({ chat: [] }),
      log: (text) => set((s) => ({ output: [...s.output.slice(-300), { time: now(), text }] })),
      completeLesson: (id) =>
        set((s) => ({ completedLessons: s.completedLessons.includes(id) ? s.completedLessons : [...s.completedLessons, id] })),
      setQuizScore: (id, score) => set((s) => ({ quizScores: { ...s.quizScores, [id]: Math.max(score, s.quizScores[id] ?? 0) } })),
      setActiveFeature: (f) => set({ activeFeature: f }),
      resetWorkspace: () => {
        set({ files: initialFiles, baseline: initialFiles, openTabs: ['welcome://'], activeTab: 'welcome://', activeFeature: null, chat: [] });
        get().log('Workspace restaurado para o estado inicial.');
      },
      commit: (message) =>
        set((s) => {
          const changed = Object.keys({ ...s.files, ...s.baseline }).filter((k) => s.files[k] !== s.baseline[k]).length;
          const id = Math.random().toString(16).slice(2, 9);
          return {
            baseline: { ...s.files },
            commits: [{ id, message, time: new Date().toLocaleString('pt-BR'), files: changed }, ...s.commits],
            output: [...s.output, { time: now(), text: `[${id}] ${message} (${changed} arquivo(s))` }],
          };
        }),
    }),
    {
      name: 'vscode-sdd',
      version: 1,
      partialize: (s) => ({
        files: s.files,
        openTabs: s.openTabs,
        activeTab: s.activeTab,
        sidebarView: s.sidebarView,
        theme: s.theme,
        copiloto: s.copiloto,
        sdd: s.sdd,
        chat: s.chat.slice(-60),
        completedLessons: s.completedLessons,
        quizScores: s.quizScores,
        activeFeature: s.activeFeature,
        baseline: s.baseline,
        commits: s.commits,
        chatVisible: s.chatVisible,
        panelVisible: s.panelVisible,
      }),
    },
  ),
);

export const isSpecialTab = (t: string) => t.includes('://');
