import { useMemo, useState } from 'react';
import { useStore } from '../state/store';
import { blueprints } from '../content/examples';
import { tokenize, countTokens, formatTps } from '../copiloto/tokens';
import { streamChat, explainFetchError } from '../copiloto/client';
import { prefillChat } from '../lib/Markdown';

// ---------------- Prompt Lab ----------------

const criteria: { id: string; label: string; tip: string; test: (p: string) => boolean }[] = [
  { id: 'obj', label: 'Objetivo claro', tip: 'Diga o que quer construir ou mudar.', test: (p) => p.split(/\s+/).length >= 6 },
  { id: 'who', label: 'Público / persona', tip: 'Para quem é? ("para estudantes", "para o time financeiro")', test: (p) => /\bpara (quem|estudantes|usuários|clientes|o time|pessoas|equipe|amigos|desenvolvedores)|público|persona\b/i.test(p) },
  { id: 'func', label: 'Funcionalidades concretas', tip: 'Liste ações: "permitir adicionar, filtrar, remover".', test: (p) => /(permit|deve|mostrar|exib|adicionar|filtrar|remover|calcular|listar|alternar|escolhe|informa)/i.test(p) },
  { id: 'nums', label: 'Limites e números', tip: 'Quantifique: "até 120 caracteres", "em mm:ss", "R$".', test: (p) => /\d|r\$|mm:ss/i.test(p) },
  { id: 'err', label: 'Erros e casos de borda', tip: 'O que acontece com entrada vazia, inválida, sem rede?', test: (p) => /(erro|vazio|inválid|negativ|zero|borda|falha)/i.test(p) },
  { id: 'out', label: 'Fora de escopo', tip: 'Diga o que NÃO fazer: "fora de escopo: login".', test: (p) => /(fora de escopo|não precisa|sem login|não deve|não quero|sem )/i.test(p) },
  { id: 'qual', label: 'Qualidade / restrições', tip: 'Acessibilidade, desempenho, sem dependências novas...', test: (p) => /(acessív|teclado|wcag|desempenho|offline|sem dependênc|navegador|formato)/i.test(p) },
];

function analyze(p: string) {
  return criteria.map((c) => ({ ...c, ok: c.test(p) }));
}

function Score({ prompt }: { prompt: string }) {
  const res = analyze(prompt);
  const n = res.filter((r) => r.ok).length;
  return (
    <div>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <b>
          Qualidade: {n}/{criteria.length}
        </b>
        <span className="muted">{countTokens(prompt)} tokens</span>
      </div>
      <div className="progress" style={{ margin: '6px 0 10px' }}>
        <div style={{ width: (n / criteria.length) * 100 + '%', background: n >= 5 ? 'var(--ok)' : n >= 3 ? 'var(--warn)' : 'var(--err)' }} />
      </div>
      {res.map((r) => (
        <div key={r.id} style={{ fontSize: 12, margin: '3px 0' }}>
          <span className={r.ok ? 'ok' : 'err'}>{r.ok ? '✓' : '✗'}</span> {r.label}
          {!r.ok && <span className="muted"> · {r.tip}</span>}
        </div>
      ))}
    </div>
  );
}

export function PromptLab() {
  const [bpId, setBpId] = useState(blueprints[0].id);
  const bp = blueprints.find((b) => b.id === bpId)!;
  const [mine, setMine] = useState('');
  const cfg = useStore((s) => s.copiloto);
  const [outs, setOuts] = useState<{ bad: string; good: string; badStats?: string; goodStats?: string }>({ bad: '', good: '' });
  const [running, setRunning] = useState(false);

  const assumptions = [
    ...bp.questions.map((q) => q.q),
    'Qual stack usar? (a IA escolhe sozinha)',
    'Quais casos de erro tratar?',
    'Precisa de acessibilidade?',
  ];

  const compare = async () => {
    setRunning(true);
    setOuts({ bad: '', good: '' });
    const run = async (p: string, key: 'bad' | 'good') => {
      try {
        const { stats } = await streamChat({
          config: cfg,
          messages: [
            { role: 'system', content: 'Você é um assistente de programação. Antes de codificar, liste em tópicos o que vai construir e as suposições que está fazendo. Seja breve (até 12 linhas).' },
            { role: 'user', content: p },
          ],
          simulated: () =>
            key === 'bad'
              ? `Vou construir: ${bp.title.toLowerCase()} genérico.\nSuposições que precisei fazer:\n${assumptions.map((a) => '- ' + a + ' → decidi sozinho').join('\n')}\nRisco: alto. Cada suposição pode estar errada.`
              : `Vou construir: ${bp.summary}\nRequisitos que entendi:\n${bp.functional.slice(0, 3).map((f) => '- ' + f.replace(/\[PRECISA.*\]/, '')).join('\n')}\nSuposições restantes:\n${bp.questions.map((q) => '- ' + q.q + ' (vou perguntar)').join('\n')}\nRisco: baixo.`,
          onToken: (_c, all) => setOuts((o) => ({ ...o, [key]: all })),
        });
        setOuts((o) => ({ ...o, [key + 'Stats']: `${stats.tokens} tokens · ${formatTps(stats.tps)} tok/s` }));
      } catch (e) {
        setOuts((o) => ({ ...o, [key]: '❌ ' + explainFetchError(e, cfg) }));
      }
    };
    await run(bp.badPrompt, 'bad');
    await run(bp.goodPrompt, 'good');
    setRunning(false);
  };

  return (
    <div className="page">
      <div className="page-narrow" style={{ maxWidth: 1100 }}>
        <h1>🧪 Prompt Lab</h1>
        <p className="muted">Compare um pedido vago com um pedido bem especificado e veja quantas decisões ficam para a IA adivinhar.</p>
        <div className="row" style={{ marginBottom: 16 }}>
          {blueprints.map((b) => (
            <button key={b.id} className={'btn small ' + (b.id === bpId ? '' : 'secondary')} onClick={() => { setBpId(b.id); setOuts({ bad: '', good: '' }); }}>
              {b.emoji} {b.title}
            </button>
          ))}
        </div>
        <div className="grid2">
          <div className="card" style={{ borderColor: 'var(--err)' }}>
            <h3>❌ Prompt vago</h3>
            <pre className="mono" style={{ whiteSpace: 'pre-wrap' }}>{bp.badPrompt}</pre>
            <Score prompt={bp.badPrompt} />
            <p style={{ fontSize: 12 }}>
              <b>A IA teria que adivinhar:</b>
            </p>
            <ul style={{ fontSize: 12, paddingLeft: 18 }}>
              {assumptions.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
            {outs.bad && <pre className="card mono" style={{ whiteSpace: 'pre-wrap', fontSize: 12 }}>{outs.bad}</pre>}
            {outs.badStats && <small className="muted">{outs.badStats}</small>}
          </div>
          <div className="card" style={{ borderColor: 'var(--ok)' }}>
            <h3>✅ Prompt especificado</h3>
            <pre className="mono" style={{ whiteSpace: 'pre-wrap' }}>{bp.goodPrompt}</pre>
            <Score prompt={bp.goodPrompt} />
            <p style={{ fontSize: 12 }}>
              Ainda sobram <b>{bp.questions.length}</b> dúvidas legítimas, que o <code>/speckit-clarify</code> resolve.
            </p>
            {outs.good && <pre className="card mono" style={{ whiteSpace: 'pre-wrap', fontSize: 12 }}>{outs.good}</pre>}
            {outs.goodStats && <small className="muted">{outs.goodStats}</small>}
          </div>
        </div>
        <div className="row" style={{ marginTop: 12 }}>
          <button className="btn" onClick={compare} disabled={running}>
            {running ? 'Gerando…' : `▶ Enviar os dois ao copiloto (${cfg.provider === 'simulado' ? 'simulado' : cfg.model})`}
          </button>
          <button className="btn secondary" onClick={() => prefillChat('/speckit-specify ' + bp.goodPrompt)}>
            Usar o prompt bom no /speckit-specify
          </button>
        </div>

        <h2>Seu prompt</h2>
        <div className="grid2">
          <textarea className="input" rows={8} value={mine} onChange={(e) => setMine(e.target.value)} placeholder="Escreva aqui um pedido para a IA e veja a avaliação ao lado…" />
          <div className="card">{mine.trim() ? <Score prompt={mine} /> : <span className="muted">A avaliação aparece aqui enquanto você digita.</span>}</div>
        </div>
        {mine.trim() && (
          <button className="btn secondary" style={{ marginTop: 10 }} onClick={() => prefillChat('/speckit-specify ' + mine)}>
            Enviar ao /speckit-specify
          </button>
        )}
        <p className="muted" style={{ fontSize: 12, marginTop: 16 }}>
          A avaliação é heurística (procura sinais de cada elemento). Serve para treinar o hábito, não como nota absoluta.
        </p>
      </div>
    </div>
  );
}

// ---------------- Laboratório de tokens ----------------

const samples: Record<string, string> = {
  Português: 'Quero uma lista de tarefas pessoal que roda só no navegador, sem login, com filtros de tarefas abertas e concluídas.',
  English: 'I want a personal to-do list that runs only in the browser, without login, with filters for open and completed tasks.',
  Código: 'function criarTarefa(lista, titulo) {\n  if (!titulo.trim()) return { erro: "vazio" };\n  return [...lista, { id: Date.now(), titulo }];\n}',
};

export function TokenLab() {
  const cfg = useStore((s) => s.copiloto);
  const [text, setText] = useState(samples['Português']);
  const toks = useMemo(() => tokenize(text), [text]);
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const [answerTokens, setAnswerTokens] = useState(500);

  return (
    <div className="page">
      <div className="page-narrow" style={{ maxWidth: 1000 }}>
        <h1>🔢 Tokens e tokens/s</h1>
        <p className="muted">
          Modelos leem e escrevem <b>tokens</b>. Esta é uma aproximação visual (cada modelo tem seu próprio tokenizador), boa para criar intuição.
        </p>
        <div className="row" style={{ marginBottom: 8 }}>
          {Object.keys(samples).map((k) => (
            <button key={k} className="btn small secondary" onClick={() => setText(samples[k])}>
              {k}
            </button>
          ))}
        </div>
        <textarea className="input mono" rows={5} value={text} onChange={(e) => setText(e.target.value)} />
        <div className="card" style={{ marginTop: 10, lineHeight: 2 }} aria-label="Tokens">
          {toks.map((t, i) => (
            <span key={i} className={'tok tok-' + (i % 5) + (t === '\n' ? ' tok-nl' : '')}>
              {t === '\n' ? '' : t}
              {t === '\n' && <br />}
            </span>
          ))}
        </div>
        <div className="grid2" style={{ marginTop: 12 }}>
          <div className="card">
            <h3>Contagem</h3>
            <div>Caracteres: <b>{text.length}</b></div>
            <div>Palavras: <b>{words}</b></div>
            <div>Tokens (estimado): <b>{toks.length}</b></div>
            <div>Caracteres por token: <b>{toks.length ? (text.length / toks.length).toFixed(2) : '–'}</b></div>
            <div style={{ marginTop: 8 }}>
              Ocupa <b>{((toks.length / cfg.contextWindow) * 100).toFixed(2)}%</b> da janela de {cfg.contextWindow.toLocaleString('pt-BR')} tokens
            </div>
          </div>
          <div className="card">
            <h3>Quanto tempo leva para gerar?</h3>
            <label className="muted" style={{ fontSize: 12 }}>
              Resposta de <b>{answerTokens}</b> tokens
              <input type="range" min={50} max={4000} step={50} value={answerTokens} onChange={(e) => setAnswerTokens(+e.target.value)} style={{ width: '100%' }} />
            </label>
            <table className="md" style={{ width: '100%' }}>
              <tbody>
                {[5, 15, 30, 60, 120].map((tps) => (
                  <tr key={tps}>
                    <td>{tps} tokens/s</td>
                    <td>
                      <div className="progress" style={{ width: 120 }}>
                        <div style={{ width: Math.min(100, answerTokens / tps / 3) + '%', background: 'var(--accent)' }} />
                      </div>
                    </td>
                    <td>
                      <b>{(answerTokens / tps).toFixed(answerTokens / tps < 10 ? 1 : 0)} s</b>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <small className="muted">Mais o tempo até o primeiro token (prefill), que cresce com o tamanho do prompt.</small>
          </div>
        </div>
        <div className="try-box">
          <b>Experimente:</b> compare "Português" com "English": o mesmo conteúdo costuma gastar mais tokens em português. Código tem muitos símbolos, e cada um vira
          token. Depois mude a velocidade simulada em <a href="#" onClick={(e) => { e.preventDefault(); useStore.getState().openFile('copiloto://settings'); }}>Configurações do copiloto</a> e faça uma pergunta no chat.
        </div>
      </div>
    </div>
  );
}
