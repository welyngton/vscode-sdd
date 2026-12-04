import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../state/store';
import { Icon } from '../lib/icons';
import { Markdown } from '../lib/Markdown';
import { availableCommands, sendMessage, stopGeneration } from '../copiloto/engine';
import { buildContext } from '../copiloto/context';
import { countTokens, formatTps } from '../copiloto/tokens';
import { runCommand } from './commands';

const suggestions = [
  { label: '🧭 Como funciona o fluxo SDD?', text: 'Como funciona o SDD?' },
  { label: '✍️ Especificar uma lista de tarefas', text: '/speckit-specify Lista de tarefas pessoal no navegador, sem login, com filtros; fora de escopo: datas' },
  { label: '⚡ O que são tokens por segundo?', text: 'O que são tokens por segundo?' },
  { label: '📦 Ver meu contexto atual', text: '/contexto' },
];

export function ChatPanel({ width }: { width: number }) {
  const s = useStore();
  const [text, setText] = useState('');
  const [sel, setSel] = useState(0);
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = endRef.current?.parentElement;
    if (el) el.scrollTop = el.scrollHeight;
  }, [s.chat]);
  useEffect(() => {
    const h = (e: Event) => {
      setText((e as CustomEvent<string>).detail);
      setTimeout(() => taRef.current?.focus(), 0);
    };
    window.addEventListener('copiloto:prefill', h);
    return () => window.removeEventListener('copiloto:prefill', h);
  }, []);

  const showSlash = text.startsWith('/') && !text.includes(' ');
  const cmds = useMemo(() => (showSlash ? availableCommands().filter((c) => c.name.startsWith(text.slice(1).toLowerCase())) : []), [showSlash, text, s.files]);

  const ctxTokens = useMemo(() => buildContext(text).reduce((n, p) => n + p.tokens, 0) + countTokens(text), [text, s.files, s.sdd, s.activeTab, s.chat.length, s.activeFeature]);
  const pct = Math.min(100, (ctxTokens / s.copiloto.contextWindow) * 100);

  const submit = async (value = text) => {
    if (!value.trim() || busy) return;
    setText('');
    setBusy(true);
    try {
      await sendMessage(value);
    } finally {
      setBusy(false);
    }
  };

  const providerLabel = { simulado: 'Simulado', ollama: 'Ollama', openai: 'OpenAI-compatível' }[s.copiloto.provider];

  return (
    <aside className="chat" style={{ width }} aria-label="Chat do copiloto">
      <div className="chat-head">
        <span className="avatar bot">{Icon.sparkle}</span>
        <span className="grow">Copiloto</span>
        <button className="icon-btn" title="Mostrar contexto" onClick={() => runCommand('chat.context')}>
          {Icon.info}
        </button>
        <button className="icon-btn" title="Nova conversa" onClick={() => s.clearChat()}>
          {Icon.plus}
        </button>
        <button className="icon-btn" title="Configurações do copiloto" onClick={() => runCommand('copiloto.settings')}>
          {Icon.gear}
        </button>
        <button className="icon-btn" title="Fechar" onClick={() => s.toggleChat(false)}>
          {Icon.close}
        </button>
      </div>
      <div className="chat-msgs" aria-live="polite">
        {!s.chat.length && (
          <div className="chat-empty">
            <div className="big">✨</div>
            <p>
              <b>Olá! Eu sou o copiloto.</b>
              <br />
              Um assistente de IA que roda na <b>sua infraestrutura</b> (on-premise). Nada sai da sua rede.
            </p>
            <p style={{ fontSize: 12 }}>
              Modo atual: <b>{providerLabel}</b>. Digite <code>/</code> para ver os comandos do Spec Kit.
            </p>
            {suggestions.map((sg) => (
              <button key={sg.label} className="suggestion" onClick={() => submit(sg.text)}>
                {sg.label}
              </button>
            ))}
          </div>
        )}
        {s.chat.map((m) => (
          <div key={m.id} className={'msg msg-' + m.role + (m.error ? ' msg-error' : '')}>
            <div className="msg-who">
              {m.role === 'user' ? <span className="avatar me">{Icon.account}</span> : <span className="avatar bot">{Icon.sparkle}</span>}
              {m.role === 'user' ? 'Você' : 'copiloto'}
            </div>
            <div className="msg-body">{m.role === 'user' ? m.content : m.content ? <Markdown text={m.content} /> : <span className="muted">pensando…</span>}</div>
            {m.stats && s.sdd.showTokenStats && (
              <div className="msg-stats" title="Métricas da geração">
                <span>
                  ⚡ <b>{formatTps(m.stats.tps)}</b> tokens/s
                </span>
                <span>
                  📤 <b>{m.stats.tokens}</b> tokens gerados
                </span>
                <span>
                  📥 <b>{m.stats.promptTokens}</b> no prompt
                </span>
                <span>
                  ⏱ 1º token em <b>{m.stats.ttft.toFixed(2)} s</b>
                </span>
              </div>
            )}
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <div className="chat-input-wrap">
        {cmds.length > 0 && (
          <div className="slash-menu" role="listbox">
            {cmds.map((c, i) => (
              <div
                key={c.name}
                role="option"
                aria-selected={i === sel}
                className={'slash-item' + (i === sel ? ' sel' : '')}
                onMouseEnter={() => setSel(i)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  setText('/' + c.name + ' ');
                  taRef.current?.focus();
                }}
              >
                <span>
                  /{c.name}
                  <span className={'kind kind-' + c.kind}>{c.kind === 'speckit' ? 'spec kit' : c.kind === 'builtin' ? 'chat' : c.kind}</span>
                  {c.hint && <small> {c.hint}</small>}
                </span>
                <small>{c.description}</small>
              </div>
            ))}
          </div>
        )}
        <div className="chat-input">
          <textarea
            ref={taRef}
            value={text}
            rows={2}
            placeholder="Pergunte ao copiloto ou digite / para comandos"
            onChange={(e) => {
              setText(e.target.value);
              setSel(0);
            }}
            onKeyDown={(e) => {
              if (cmds.length) {
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  return setSel((v) => Math.min(v + 1, cmds.length - 1));
                }
                if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  return setSel((v) => Math.max(v - 1, 0));
                }
                if (e.key === 'Tab' || (e.key === 'Enter' && !e.shiftKey && text.slice(1) !== cmds[sel]?.name)) {
                  e.preventDefault();
                  return setText('/' + cmds[sel].name + ' ');
                }
              }
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void submit();
              }
            }}
            aria-label="Mensagem para o copiloto"
          />
          <div className="chat-input-row">
            <span className="row" style={{ gap: 6 }}>
              <span className="chat-chip" title="Provedor e modelo">
                {providerLabel}
                {s.copiloto.provider !== 'simulado' ? ' · ' + s.copiloto.model : ''}
              </span>
              {s.activeFeature && <span className="chat-chip" title="Funcionalidade ativa (spec)">📌 {s.activeFeature}</span>}
              {s.activeTab && !s.activeTab.includes('://') && s.sdd.includeActiveFile && <span className="chat-chip" title="Arquivo no contexto">📄 {s.activeTab.split('/').pop()}</span>}
            </span>
            {busy ? (
              <button className="icon-btn" title="Parar" onClick={stopGeneration}>
                {Icon.stop}
              </button>
            ) : (
              <button className="icon-btn" title="Enviar (Enter)" onClick={() => submit()} disabled={!text.trim()}>
                {Icon.send}
              </button>
            )}
          </div>
          <div className="ctx-meter" title={`Contexto estimado: ${ctxTokens} de ${s.copiloto.contextWindow} tokens`}>
            <div style={{ width: pct + '%', background: pct > 80 ? 'var(--err)' : pct > 50 ? 'var(--warn)' : 'var(--accent)' }} />
          </div>
          <div className="muted" style={{ fontSize: 10, marginTop: 2 }}>
            contexto ≈ {ctxTokens} / {s.copiloto.contextWindow} tokens
          </div>
        </div>
      </div>
    </aside>
  );
}
