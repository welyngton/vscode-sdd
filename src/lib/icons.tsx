import type { ReactElement } from 'react';

const P = (d: string, extra?: ReactElement) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
    {extra}
  </svg>
);

export const Icon = {
  files: P('M14 3H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V7l-4-4zM14 3v4h4M9 21h9a2 2 0 0 0 2-2V9'),
  search: P('M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 21 21'),
  git: P('M6 3v12M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 9a9 9 0 0 1-9 9'),
  book: P('M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5'),
  rocket: P('M5 15c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9a2.2 2.2 0 0 0-2.9-.1zM12 15l-3-3a22 22 0 0 1 2-4A12.9 12.9 0 0 1 22 2c0 2.7-.8 7.5-6 11a22.4 22.4 0 0 1-4 2zM9 12H4s.6-3 2-4c1.6-1.1 5 0 5 0M12 15v5s3-.6 4-2c1.1-1.6 0-5 0-5'),
  sliders: P('M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6'),
  gear: P('M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z'),
  account: P('M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'),
  sparkle: P('M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z'),
  close: P('M6 6l12 12M18 6 6 18'),
  chevron: P('M9 6l6 6-6 6'),
  newFile: P('M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6zM14 3v6h6M12 12v6M9 15h6'),
  newFolder: P('M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7zM12 10v6M9 13h6'),
  collapse: P('M4 6h16M4 12h10M4 18h6'),
  trash: P('M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14'),
  edit: P('M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z'),
  play: P('M7 4l13 8-13 8V4z'),
  stop: P('M6 6h12v12H6z'),
  send: P('M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z'),
  terminal: P('M4 17l6-6-6-6M12 19h8'),
  preview: P('M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'),
  check: P('M20 6 9 17l-5-5'),
  warning: P('M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01'),
  error: P('M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM15 9l-6 6M9 9l6 6'),
  bell: P('M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0'),
  branch: P('M6 3v12M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 9a9 9 0 0 1-9 9'),
  layout: P('M3 3h18v18H3zM3 15h18M9 3v12'),
  sidebar: P('M3 3h18v18H3zM9 3v18'),
  panelRight: P('M3 3h18v18H3zM15 3v18'),
  trashSm: P('M3 6h18M19 6l-1 14H6L5 6'),
  plus: P('M12 5v14M5 12h14'),
  refresh: P('M23 4v6h-6M1 20v-6h6M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15'),
  split: P('M3 3h18v18H3zM12 3v18'),
  info: P('M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01'),
  flask: P('M9 3h6M10 3v6L4 19a2 2 0 0 0 1.7 3h12.6a2 2 0 0 0 1.7-3L14 9V3'),
};

export function fileBadge(path: string): { text: string; color: string } {
  const name = path.split('/').pop() ?? '';
  if (name === 'SKILL.md') return { text: '🧩', color: '#2e8b57' };
  if (name.endsWith('.prompt.md')) return { text: '💬', color: '#0078d4' };
  if (name.endsWith('.agent.md')) return { text: '🤖', color: '#7b3fe4' };
  if (name.endsWith('.instructions.md') || name === 'copilot-instructions.md' || name === 'AGENTS.md') return { text: '📏', color: '#cca700' };
  if (name === 'constitution.md') return { text: '📜', color: '#cca700' };
  const ext = name.split('.').pop();
  switch (ext) {
    case 'md':
      return { text: 'M↓', color: '#519aba' };
    case 'ts':
      return { text: 'TS', color: '#3178c6' };
    case 'tsx':
      return { text: 'TSX', color: '#3178c6' };
    case 'js':
      return { text: 'JS', color: '#cbcb41' };
    case 'json':
      return { text: '{}', color: '#cbcb41' };
    case 'html':
      return { text: '<>', color: '#e37933' };
    case 'css':
      return { text: '#', color: '#519aba' };
    default:
      return { text: '•', color: '#999' };
  }
}

export function languageOf(path: string) {
  const ext = path.split('.').pop();
  return (
    { ts: 'typescript', tsx: 'typescript', js: 'javascript', jsx: 'javascript', json: 'json', md: 'markdown', html: 'html', css: 'css', yml: 'yaml', yaml: 'yaml', py: 'python', sh: 'shell' }[
      ext ?? ''
    ] ?? 'plaintext'
  );
}
