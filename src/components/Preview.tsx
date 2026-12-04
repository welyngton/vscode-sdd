import { useEffect, useMemo, useState } from 'react';
import { useStore } from '../state/store';
import { Icon } from '../lib/icons';

// Roda o index.html do workspace num iframe isolado (sandbox sem same-origin).
// CSS e JS referenciados são embutidos; localStorage é simulado em memória.
const bootstrap = `<script>
(function(){
  var mem = {};
  var store = { getItem: function(k){ return k in mem ? mem[k] : null; }, setItem: function(k,v){ mem[k] = String(v); },
    removeItem: function(k){ delete mem[k]; }, clear: function(){ mem = {}; }, key: function(i){ return Object.keys(mem)[i] || null; },
    get length(){ return Object.keys(mem).length; } };
  try { window.localStorage.getItem('x'); } catch (e) { try { Object.defineProperty(window, 'localStorage', { value: store }); } catch (e2) {} }
  function send(level, args){ try { parent.postMessage({ __preview: true, level: level, text: Array.prototype.map.call(args, function(a){ try { return typeof a === 'string' ? a : JSON.stringify(a); } catch(e){ return String(a); } }).join(' ') }, '*'); } catch(e){} }
  ['log','info','warn','error'].forEach(function(l){ var o = console[l]; console[l] = function(){ send(l, arguments); o.apply(console, arguments); }; });
  window.addEventListener('error', function(e){ send('error', [e.message + ' (linha ' + e.lineno + ')']); });
})();
</script>`;

function build(files: Record<string, string>): string | null {
  const html = files['index.html'];
  if (!html) return null;
  const resolve = (p: string) => p.replace(/^\.?\//, '');
  let out = html.replace(/<link[^>]+href=["']([^"']+\.css)["'][^>]*>/g, (m, href) => {
    const css = files[resolve(href)];
    return css !== undefined ? `<style>/* ${href} */\n${css}</style>` : m;
  });
  out = out.replace(/<script([^>]*)src=["']([^"']+)["']([^>]*)><\/script>/g, (_m, _a, src) => {
    const p = resolve(src);
    const js = files[p];
    if (js === undefined) return `<script>console.error('Arquivo não encontrado: ${p}')</script>`;
    if (p.endsWith('.ts')) {
      // remove anotações de tipo simples para o exemplo inicial rodar
      const stripped = js.replace(/^export\s+/gm, '').replace(/:\s*(string|number|boolean|void|any|HTMLElement|null)(\s*\|\s*null)?/g, '');
      return `<script>/* ${p} */\n${stripped}</script>`;
    }
    return `<script>/* ${p} */\n${js.replace(/^export\s+/gm, '').replace(/<\/script>/g, '<\\/script>')}</script>`;
  });
  return out.includes('<head>') ? out.replace('<head>', '<head>' + bootstrap) : bootstrap + out;
}

export default function Preview() {
  const files = useStore((s) => s.files);
  const [key, setKey] = useState(0);
  const [logs, setLogs] = useState<{ level: string; text: string }[]>([]);
  const doc = useMemo(() => build(files), [files, key]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const h = (e: MessageEvent) => {
      if (e.data && e.data.__preview) setLogs((l) => [...l.slice(-100), { level: e.data.level, text: e.data.text }]);
    };
    window.addEventListener('message', h);
    return () => window.removeEventListener('message', h);
  }, []);
  useEffect(() => {
    setLogs([]);
  }, [doc]);

  if (!doc)
    return (
      <div className="page muted">
        Não há <code>index.html</code> na raiz do workspace. Gere um projeto com <code>/speckit-implement</code> ou pelo assistente do projeto final.
      </div>
    );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="breadcrumbs" style={{ borderBottom: '1px solid var(--border)' }}>
        <span>▶ index.html (pré-visualização isolada; atualiza ao editar)</span>
        <button className="icon-btn" title="Recarregar" onClick={() => setKey((k) => k + 1)}>
          {Icon.refresh}
        </button>
      </div>
      <iframe key={key} className="preview-frame" title="Pré-visualização" sandbox="allow-scripts allow-forms allow-modals" srcDoc={doc} style={{ flex: 1 }} />
      {logs.length > 0 && (
        <div className="terminal" style={{ maxHeight: 120, overflow: 'auto', borderTop: '1px solid var(--border)', padding: '4px 12px', background: 'var(--bg-panel)' }}>
          {logs.map((l, i) => (
            <div key={i} className={l.level === 'error' ? 'term-err' : l.level === 'warn' ? 'warn' : ''}>
              [{l.level}] {l.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
