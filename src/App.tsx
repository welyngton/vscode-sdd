import { useEffect, useRef, useState } from 'react';
import { useStore } from './state/store';
import { TitleBar } from './components/TitleBar';
import { ActivityBar, StatusBar } from './components/Bars';
import { Sidebar } from './components/Sidebar';
import { EditorArea } from './components/EditorArea';
import { Panel } from './components/Panel';
import { ChatPanel } from './components/ChatPanel';
import { CommandPalette } from './components/CommandPalette';
import { handleGlobalKey } from './components/commands';

function useDrag(initial: number, min: number, max: number, axis: 'x' | 'y', invert = false) {
  const [size, setSize] = useState(initial);
  const start = useRef<{ pos: number; size: number } | null>(null);
  const onMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    start.current = { pos: axis === 'x' ? e.clientX : e.clientY, size };
    const move = (ev: MouseEvent) => {
      if (!start.current) return;
      const d = (axis === 'x' ? ev.clientX : ev.clientY) - start.current.pos;
      setSize(Math.max(min, Math.min(max, start.current.size + (invert ? -d : d))));
    };
    const up = () => {
      start.current = null;
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', up);
      document.body.style.cursor = '';
    };
    document.body.style.cursor = axis === 'x' ? 'col-resize' : 'row-resize';
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
  };
  return [size, onMouseDown] as const;
}

export default function App() {
  const theme = useStore((s) => s.theme);
  const sidebarVisible = useStore((s) => s.sidebarVisible);
  const panelVisible = useStore((s) => s.panelVisible);
  const chatVisible = useStore((s) => s.chatVisible);
  const paletteOpen = useStore((s) => s.paletteOpen);
  const [sideW, dragSide] = useDrag(270, 170, 600, 'x');
  const [chatW, dragChat] = useDrag(390, 280, 800, 'x', true);
  const [panelH, dragPanel] = useDrag(220, 80, 700, 'y', true);

  useEffect(() => {
    // em telas pequenas começa só com o editor; chat e barra lateral abrem pelos ícones
    if (window.innerWidth < 700) useStore.setState({ chatVisible: false, sidebarVisible: false, panelVisible: false });
  }, []);
  useEffect(() => {
    window.addEventListener('keydown', handleGlobalKey, true);
    return () => window.removeEventListener('keydown', handleGlobalKey, true);
  }, []);
  useEffect(() => {
    document.documentElement.className = 'theme-' + theme;
  }, [theme]);

  return (
    <div className={'app theme-' + theme}>
      <TitleBar />
      <div className="body">
        <ActivityBar />
        {sidebarVisible && (
          <>
            <div className="side-wrap" style={{ width: sideW, display: 'flex', flexShrink: 0 }}>
              <Sidebar />
            </div>
            <div className="resizer-v" onMouseDown={dragSide} />
          </>
        )}
        <main className="main">
          <EditorArea />
          {panelVisible && (
            <>
              <div className="resizer-h" onMouseDown={dragPanel} />
              <Panel height={panelH} />
            </>
          )}
        </main>
        {chatVisible && (
          <>
            <div className="resizer-v" onMouseDown={dragChat} />
            <ChatPanel width={chatW} />
          </>
        )}
      </div>
      <StatusBar />
      {paletteOpen && <CommandPalette />}
    </div>
  );
}
