import { useStore, type SddParams } from '../state/store';
import { buildContext } from '../copiloto/context';

const params: { key: keyof SddParams; label: string; help: string }[] = [
  { key: 'enabled', label: 'Modo SDD ligado', help: 'Liga todas as práticas abaixo. Desligado, o copiloto vira um chat comum.' },
  { key: 'includeInstructions', label: 'Incluir instructions no contexto', help: 'copilot-instructions.md, AGENTS.md e *.instructions.md cujo applyTo casa com o arquivo aberto.' },
  { key: 'includeConstitution', label: 'Incluir constituição no contexto', help: '.specify/memory/constitution.md: princípios que toda resposta deve respeitar.' },
  { key: 'includeSkills', label: 'Habilitar skills', help: 'Envia nome + descrição de cada skill; o corpo só entra quando a tarefa combina.' },
  { key: 'includeActiveFile', label: 'Incluir arquivo aberto', help: 'O conteúdo do editor ativo vai junto com a pergunta.' },
  { key: 'planBeforeImplement', label: 'Planejar antes de implementar', help: '/speckit-implement e pedidos de código só funcionam com tasks.md pronto.' },
  { key: 'requireClarify', label: 'Exigir clarify antes do plano', help: '/speckit-plan é bloqueado enquanto houver [PRECISA ESCLARECER] na spec.' },
  { key: 'showTokenStats', label: 'Mostrar tokens e tokens/s', help: 'Exibe métricas embaixo de cada resposta e na barra de status.' },
];

export function SddParamsForm({ compact = false }: { compact?: boolean }) {
  const sdd = useStore((s) => s.sdd);
  const setSdd = useStore((s) => s.setSdd);
  return (
    <div>
      {params.map((p) => (
        <label key={p.key} className="check" style={compact ? { padding: '5px 0' } : undefined}>
          <input
            type="checkbox"
            className="toggle"
            checked={sdd[p.key]}
            disabled={p.key !== 'enabled' && !sdd.enabled && p.key !== 'showTokenStats' && p.key !== 'includeActiveFile'}
            onChange={(e) => setSdd({ [p.key]: e.target.checked })}
          />
          <span>
            {p.label}
            {!compact && <small>{p.help}</small>}
          </span>
        </label>
      ))}
    </div>
  );
}

export function SddParamsPage() {
  const s = useStore();
  const parts = buildContext('exemplo');
  const total = parts.reduce((n, p) => n + p.tokens, 0);
  return (
    <div className="page">
      <div className="page-narrow">
        <h1>Parâmetros SDD</h1>
        <p className="muted">
          Configure como o copiloto aplica Spec-Driven Development e boas práticas de IA neste workspace. Cada opção muda o que vai para o modelo
          (contexto) ou quais "portões" o fluxo exige.
        </p>
        <div className="grid2">
          <div className="card">
            <SddParamsForm />
          </div>
          <div className="card">
            <h3>Contexto resultante</h3>
            <p className="muted" style={{ fontSize: 12 }}>
              O que seria enviado agora, antes da sua pergunta. Janela configurada: {s.copiloto.contextWindow} tokens.
            </p>
            {parts.map((p, i) => (
              <div key={i} style={{ margin: '6px 0' }}>
                <div className="row" style={{ justifyContent: 'space-between', fontSize: 12 }}>
                  <span title={p.source}>{p.label}</span>
                  <span className="mono">{p.tokens}</span>
                </div>
                <div className="progress">
                  <div style={{ width: Math.min(100, (p.tokens / s.copiloto.contextWindow) * 100 * 4) + '%', background: 'var(--accent)' }} />
                </div>
              </div>
            ))}
            <p>
              <b>Total: {total} tokens</b> ({((total / s.copiloto.contextWindow) * 100).toFixed(1)}% da janela)
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
