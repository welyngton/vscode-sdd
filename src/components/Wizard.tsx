import { useState } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useStore } from '../state/store';
import { blueprints, genericBlueprint } from '../content/examples';
import { sendMessage } from '../copiloto/engine';
import { blueprintFromSpec } from '../copiloto/speckit';
import { Markdown } from '../lib/Markdown';
import { SddParamsForm } from './SddParams';
import { runTests, type TestResult } from '../lib/testRunner';
import { countTokens } from '../copiloto/tokens';

const steps = ['Ideia', 'Prompt', 'Parâmetros', 'Specify', 'Clarify', 'Plan', 'Tasks', 'Implement', 'Concluído'];

const principles = [
  'Todo critério de aceitação precisa de pelo menos um teste',
  'Não adicionar bibliotecas externas sem justificar no plano',
  'Interface acessível por teclado, com foco visível (WCAG 2.1 AA)',
  'Regras de negócio em funções puras, separadas da interface',
  'Nenhum dado sai do navegador do usuário',
];

// Estado do assistente persiste mesmo se o aluno trocar de aba e voltar.
interface WizardState {
  step: number;
  choice: string;
  ownIdea: string;
  prompt: string;
  principles: string[];
  answers: number[];
}
type Upd<T> = T | ((prev: T) => T);
const useWizard = create<WizardState & { set: (p: Partial<WizardState>) => void }>()(
  persist(
    (set) => ({
      step: 0,
      choice: blueprints[0].id,
      ownIdea: '',
      prompt: blueprints[0].goodPrompt,
      principles: principles.slice(0, 4),
      answers: [],
      set: (p) => set(p),
    }),
    { name: 'vscode-sdd-wizard', partialize: ({ set: _s, ...rest }) => rest },
  ),
);

function useWizardField<K extends keyof WizardState>(k: K): [WizardState[K], (v: Upd<WizardState[K]>) => void] {
  const value = useWizard((w) => w[k]);
  const setter = (v: Upd<WizardState[K]>) => {
    const prev = useWizard.getState()[k];
    useWizard.getState().set({ [k]: typeof v === 'function' ? (v as (p: WizardState[K]) => WizardState[K])(prev) : v } as Partial<WizardState>);
  };
  return [value, setter];
}

export default function Wizard() {
  const s = useStore();
  const [step, setStep] = useWizardField('step');
  const [choice, setChoice] = useWizardField('choice');
  const [ownIdea, setOwnIdea] = useWizardField('ownIdea');
  const [prompt, setPrompt] = useWizardField('prompt');
  const [chosenPrinciples, setChosen] = useWizardField('principles');
  const [answers, setAnswers] = useWizardField('answers');
  const [busy, setBusy] = useState(false);
  const [tests, setTests] = useState<TestResult[] | null>(null);

  const feature = s.activeFeature;
  const fp = (n: string) => (feature ? s.files[`specs/${feature}/${n}`] : undefined);
  const spec = fp('spec.md');
  const bp = spec ? blueprintFromSpec(spec) : choice === 'propria' ? genericBlueprint(ownIdea || 'minha ideia') : blueprints.find((b) => b.id === choice)!;

  const run = async (...cmds: string[]) => {
    setBusy(true);
    s.toggleChat(true);
    try {
      // quiet: não troca a aba ativa, para o aluno continuar vendo o assistente
      for (const c of cmds) await sendMessage(c, { quiet: true });
    } finally {
      setBusy(false);
    }
  };

  const go = (n: number) => {
    setStep(n);
    document.querySelector('.editor-content .page')?.scrollTo(0, 0);
  };

  const nextBtn = (label = 'Próximo →', disabled = false, onClick?: () => void | Promise<void>) => (
    <div className="row" style={{ justifyContent: 'space-between', marginTop: 24 }}>
      <button className="btn secondary" disabled={step === 0 || busy} onClick={() => go(step - 1)}>
        ← Voltar
      </button>
      <button
        className="btn"
        disabled={disabled || busy}
        onClick={async () => {
          if (onClick) await onClick();
          go(step + 1);
        }}
      >
        {busy ? 'Copiloto trabalhando…' : label}
      </button>
    </div>
  );

  return (
    <div className="page">
      <div className="page-narrow">
        <h1>🚀 Projeto final</h1>
        <p className="muted">
          Construa um projeto do zero aplicando o ciclo SDD completo. Cada passo usa o copiloto (acompanhe no chat) e gera arquivos reais no workspace.
        </p>
        <div className="wizard-steps">
          {steps.map((t, i) => (
            <div key={t} className={i < step ? 'done' : i === step ? 'current' : ''}>
              {i + 1}. {t}
            </div>
          ))}
        </div>

        {step === 0 && (
          <>
            <h2>1. Escolha a ideia</h2>
            <div className="grid2">
              {blueprints.map((b) => (
                <div
                  key={b.id}
                  className={'card clickable' + (choice === b.id ? ' selected' : '')}
                  onClick={() => {
                    setChoice(b.id);
                    setPrompt(b.goodPrompt);
                  }}
                >
                  <h3>
                    {b.emoji} {b.title}
                  </h3>
                  <p className="muted">{b.pitch}</p>
                </div>
              ))}
              <div className={'card clickable' + (choice === 'propria' ? ' selected' : '')} onClick={() => setChoice('propria')}>
                <h3>💡 Minha própria ideia</h3>
                <textarea
                  className="input"
                  rows={3}
                  value={ownIdea}
                  placeholder="Ex.: controle de leituras de livros com metas mensais"
                  onChange={(e) => {
                    setOwnIdea(e.target.value);
                    setPrompt(e.target.value);
                  }}
                  onClick={(e) => e.stopPropagation()}
                  onFocus={() => setChoice('propria')}
                />
                <small className="muted">No modo simulado, ideias próprias geram um esqueleto; com um modelo local conectado, o código é completo.</small>
              </div>
            </div>
            {nextBtn('Próximo →', choice === 'propria' && ownIdea.trim().length < 10, () => {
              // começa um ciclo novo: a spec anterior (se houver) continua em specs/, mas deixa de ser a ativa
              s.setActiveFeature(null);
              setAnswers([]);
              setTests(null);
            })}
          </>
        )}

        {step === 1 && (
          <>
            <h2>2. Escreva um bom prompt</h2>
            <p>
              Este texto vira a entrada do <code>/speckit-specify</code>. Diga <b>para quem</b>, <b>o quê</b>, <b>limites</b>, <b>erros</b> e <b>o que está fora do escopo</b>.
            </p>
            {choice !== 'propria' && (
              <div className="row" style={{ marginBottom: 8 }}>
                <button className="btn small secondary" onClick={() => setPrompt(bp.badPrompt)}>
                  Carregar versão vaga
                </button>
                <button className="btn small secondary" onClick={() => setPrompt(bp.goodPrompt)}>
                  Carregar versão detalhada
                </button>
              </div>
            )}
            <textarea className="input" rows={7} value={prompt} onChange={(e) => setPrompt(e.target.value)} />
            <p className="muted" style={{ fontSize: 12 }}>
              {prompt.trim().split(/\s+/).length} palavras · ~{countTokens(prompt)} tokens.{' '}
              {prompt.trim().split(/\s+/).length < 15 && <span className="warn">Pouco contexto: a spec vai sair cheia de suposições.</span>}
            </p>
            {nextBtn('Próximo →', prompt.trim().length < 5)}
          </>
        )}

        {step === 2 && (
          <>
            <h2>3. Parametrize o VS Code para SDD</h2>
            <p>Escolha os princípios da constituição e quais práticas o copiloto deve seguir.</p>
            <div className="grid2">
              <div className="card">
                <h3>📜 Princípios da constituição</h3>
                {principles.map((p) => (
                  <label key={p} className="check">
                    <input type="checkbox" checked={chosenPrinciples.includes(p)} onChange={(e) => setChosen((c) => (e.target.checked ? [...c, p] : c.filter((x) => x !== p)))} />
                    <span>{p}</span>
                  </label>
                ))}
              </div>
              <div className="card">
                <h3>🎛️ Parâmetros SDD</h3>
                <SddParamsForm compact />
              </div>
            </div>
            {nextBtn('Gravar constituição e seguir →', false, () => (chosenPrinciples.length ? run('/speckit-constitution ' + chosenPrinciples.join('; ')) : undefined))}
          </>
        )}

        {step === 3 && (
          <>
            <h2>4. Specify: o quê e por quê</h2>
            {!spec || !feature?.length ? (
              <>
                <p>O copiloto vai criar a spec a partir do seu prompt.</p>
                <blockquote className="card">{prompt}</blockquote>
                <button className="btn" disabled={busy} onClick={() => run('/speckit-specify ' + prompt)}>
                  ✍️ Rodar /speckit-specify
                </button>
              </>
            ) : (
              <>
                <p>
                  Spec criada em <code>specs/{feature}/spec.md</code>. Leia com atenção: repare nos <code>[PRECISA ESCLARECER]</code>.
                </p>
                <div className="card" style={{ maxHeight: 380, overflow: 'auto' }}>
                  <Markdown text={spec} />
                </div>
                <button className="btn secondary small" style={{ marginTop: 8 }} onClick={() => run('/speckit-specify ' + prompt)}>
                  Gerar outra versão
                </button>
              </>
            )}
            {nextBtn('Próximo →', !spec)}
          </>
        )}

        {step === 4 && (
          <>
            <h2>5. Clarify: tire as dúvidas antes de planejar</h2>
            {spec && /\[PRECISA ESCLARECER:/.test(spec) ? (
              <>
                <p>Cada pergunta abaixo seria uma suposição da IA no código. Escolha as respostas:</p>
                {bp.questions.map((q, i) => (
                  <div key={i} className="quiz-q">
                    <b>
                      {i + 1}. {q.q}
                    </b>
                    {q.options.map((o, k) => (
                      <label key={k} className="check" style={{ padding: '4px 0' }}>
                        <input type="radio" name={'q' + i} checked={(answers[i] ?? q.recommended) === k} onChange={() => setAnswers((a) => { const n = [...a]; n[i] = k; return n; })} />
                        <span>
                          {o} {k === q.recommended && <span className="pill">recomendado</span>}
                        </span>
                      </label>
                    ))}
                  </div>
                ))}
                <button
                  className="btn"
                  disabled={busy}
                  onClick={() => run('/speckit-clarify ' + bp.questions.map((q, i) => `${i + 1}=${String.fromCharCode(65 + (answers[i] ?? q.recommended))}`).join(' '))}
                >
                  ✅ Aplicar respostas na spec
                </button>
              </>
            ) : (
              <p className="ok">✓ Spec sem pendências. As respostas ficaram registradas na seção "Esclarecimentos".</p>
            )}
            {nextBtn('Próximo →', !!spec && /\[PRECISA ESCLARECER:/.test(spec))}
          </>
        )}

        {step === 5 && (
          <>
            <h2>6. Plan: o como</h2>
            {!fp('plan.md') ? (
              <>
                <p>Agora sim, com a spec clara, o copiloto decide stack e arquitetura, e checa a constituição.</p>
                <button className="btn" disabled={busy} onClick={() => run('/speckit-plan', '/speckit-checklist')}>
                  🗺️ Rodar /speckit-plan e /speckit-checklist
                </button>
              </>
            ) : (
              <div className="card" style={{ maxHeight: 380, overflow: 'auto' }}>
                <Markdown text={fp('plan.md')!} />
              </div>
            )}
            {nextBtn('Próximo →', !fp('plan.md'))}
          </>
        )}

        {step === 6 && (
          <>
            <h2>7. Tasks e Analyze</h2>
            {!fp('tasks.md') ? (
              <>
                <p>Quebre o plano em tarefas pequenas e verifique a consistência antes de escrever código.</p>
                <button className="btn" disabled={busy} onClick={() => run('/speckit-tasks', '/speckit-analyze')}>
                  📋 Rodar /speckit-tasks e /speckit-analyze
                </button>
              </>
            ) : (
              <div className="grid2">
                <div className="card" style={{ maxHeight: 380, overflow: 'auto' }}>
                  <Markdown text={fp('tasks.md')!} />
                </div>
                {fp('analysis.md') && (
                  <div className="card" style={{ maxHeight: 380, overflow: 'auto' }}>
                    <Markdown text={fp('analysis.md')!} />
                  </div>
                )}
              </div>
            )}
            {nextBtn('Próximo →', !fp('tasks.md'))}
          </>
        )}

        {step === 7 && (
          <>
            <h2>8. Implement, teste e veja funcionando</h2>
            <div className="row">
              <button className="btn" disabled={busy} onClick={() => run('/speckit-implement')}>
                🛠️ /speckit-implement
              </button>
              <button
                className="btn secondary"
                disabled={busy || !s.files['index.html']}
                onClick={async () => {
                  const r = await runTests(useStore.getState().files);
                  setTests(r.results);
                }}
              >
                🧪 Rodar testes
              </button>
              <button className="btn secondary" onClick={() => s.openFile('preview://')}>
                ▶ Pré-visualizar
              </button>
              <button className="btn secondary" disabled={busy} onClick={() => run('/speckit-converge')}>
                🔁 /speckit-converge
              </button>
            </div>
            {tests && (
              <div className="card" style={{ marginTop: 12 }}>
                {tests.length === 0 && <span className="muted">Nenhum teste encontrado.</span>}
                {tests.map((t) => (
                  <div key={t.name} className={t.ok ? 'ok' : 'err'}>
                    {t.ok ? '✓' : '✗'} {t.name} {t.error && <small>→ {t.error}</small>}
                  </div>
                ))}
              </div>
            )}
            {nextBtn('Concluir →', !fp('tasks.md')?.includes('- [x]'))}
          </>
        )}

        {step === 8 && (
          <>
            <h2>🎉 Parabéns!</h2>
            <p>Você percorreu o ciclo completo de Spec-Driven Development com um assistente de IA local:</p>
            <div className="flow">
              {['Constituição', 'Spec', 'Clarify', 'Plano', 'Checklist', 'Tarefas', 'Análise', 'Implementação', 'Convergência'].map((t, i, a) => (
                <span key={t} className="row" style={{ gap: 6 }}>
                  <span className="step done">✓ {t}</span>
                  {i < a.length - 1 && <span className="arrow">→</span>}
                </span>
              ))}
            </div>
            <div className="card">
              <h3>Artefatos gerados em specs/{feature}/</h3>
              <ul>
                {Object.keys(s.files)
                  .filter((p) => p.startsWith(`specs/${feature}/`))
                  .map((p) => (
                    <li key={p}>
                      <a href="#" onClick={(e) => { e.preventDefault(); s.openFile(p); }}>
                        {p.replace(`specs/${feature}/`, '')}
                      </a>
                    </li>
                  ))}
              </ul>
            </div>
            <h3>Próximos passos</h3>
            <ul>
              <li>Faça o commit em <b>Controle do código-fonte</b> (Ctrl+Shift+G) com a mensagem sugerida.</li>
              <li>Edite a spec (ex.: nova história de usuário) e rode <code>/speckit-plan</code> → <code>/speckit-tasks</code> → <code>/speckit-implement</code> de novo.</li>
              <li>Conecte um modelo local em <b>Configurações do copiloto</b> e repita com sua própria ideia.</li>
              <li>Exporte o workspace (Arquivo → Exportar) para levar o projeto.</li>
            </ul>
            <div className="row">
              <button className="btn" onClick={() => { s.setActiveFeature(null); setAnswers([]); setTests(null); go(0); }}>
                Começar outro projeto
              </button>
              <button className="btn secondary" onClick={() => s.openFile('preview://')}>
                ▶ Ver meu projeto
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
