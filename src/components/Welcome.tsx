import { useStore } from '../state/store';
import { runCommand } from './commands';
import { modules } from '../content/modules';
import { Markdown, prefillChat } from '../lib/Markdown';

export function Welcome() {
  const s = useStore();
  const total = modules.reduce((n, m) => n + m.lessons.length, 0);
  const steps = [
    { t: 'Configure o copiloto local', d: 'Ollama, LM Studio, vLLM… ou use o modo simulado.', cmd: 'copiloto.settings', done: s.copiloto.provider !== 'simulado' },
    { t: 'Faça a trilha Aprender SDD', d: `${s.completedLessons.length}/${total} lições concluídas.`, cmd: 'view.learn', done: s.completedLessons.length === total },
    { t: 'Parametrize as práticas de IA', d: 'Constituição, instructions, skills, portões do fluxo.', cmd: 'sdd.params', done: false },
    { t: 'Construa o projeto final', d: 'Do prompt ao código, com testes e preview.', cmd: 'wizard.open', done: Object.keys(s.files).some((p) => p.endsWith('/tasks.md')) },
  ];
  return (
    <div className="page welcome">
      <div className="page-narrow" style={{ maxWidth: 1000 }}>
        <h1>VS Code SDD</h1>
        <p className="sub">Aprenda Spec-Driven Development com o copiloto, um assistente de IA que roda na sua infraestrutura.</p>
        <div className="welcome-grid">
          <div>
            <h2>Começar</h2>
            <button className="wlink" onClick={() => prefillChat('/speckit-specify ')}>✍️ Especificar uma funcionalidade…</button>
            <button className="wlink" onClick={() => runCommand('file.new')}>📄 Novo arquivo…</button>
            <button className="wlink" onClick={() => s.openFile('README.md')}>📘 Abrir README do workspace</button>
            <button className="wlink" onClick={() => runCommand('palette')}>⌨️ Paleta de comandos (Ctrl+Shift+P)</button>
            <h2 style={{ marginTop: 24 }}>Laboratórios</h2>
            <button className="wlink" onClick={() => runCommand('lab.prompt')}>🧪 Prompt Lab: prompt vago × especificado</button>
            <button className="wlink" onClick={() => runCommand('lab.tokens')}>🔢 Tokens e tokens por segundo</button>
            <button className="wlink" onClick={() => runCommand('chat.context')}>📦 O que vai no contexto do modelo</button>
          </div>
          <div>
            <h2>Roteiro</h2>
            {steps.map((st, i) => (
              <div key={st.t} className="card clickable" style={{ marginBottom: 8 }} onClick={() => runCommand(st.cmd)}>
                <h3>
                  {st.done ? '✅' : `${i + 1}.`} {st.t}
                </h3>
                <small className="muted">{st.d}</small>
              </div>
            ))}
          </div>
        </div>
        <h2 style={{ marginTop: 28 }}>O fluxo em uma linha</h2>
        <div className="flow">
          {['constitution', 'specify', 'clarify', 'plan', 'checklist', 'tasks', 'analyze', 'implement', 'converge'].map((c, i, a) => (
            <span key={c} className="row" style={{ gap: 6 }}>
              <button className="step" style={{ cursor: 'pointer' }} onClick={() => prefillChat(`/speckit-${c} `)}>
                /speckit-{c}
              </button>
              {i < a.length - 1 && <span className="arrow">→</span>}
            </span>
          ))}
        </div>
        <p className="muted" style={{ fontSize: 12, marginTop: 24 }}>
          Tudo roda no seu navegador. Arquivos, progresso e configurações ficam salvos localmente (localStorage). O copiloto conversa direto com o servidor de
          modelos que você configurar, sem intermediários.
        </p>
      </div>
    </div>
  );
}

const shortcuts = `## Atalhos de teclado

| Ação | Atalho |
|---|---|
| Paleta de comandos | Ctrl+Shift+P ou F1 |
| Abrir arquivo rápido | Ctrl+P |
| Alternar barra lateral | Ctrl+B |
| Explorador / Pesquisar / Git | Ctrl+Shift+E / F / G |
| Terminal | Ctrl+\` |
| Problemas | Ctrl+Shift+M |
| Chat do copiloto | Ctrl+Alt+I |
| Pré-visualizar projeto | Ctrl+Shift+V |
| Novo arquivo | Alt+N |
| Fechar editor | Alt+W |
| Localizar / Substituir (no editor) | Ctrl+F / Ctrl+H |
| Ir para linha | Ctrl+G |
| Multicursor | Alt+Clique |
| Formatar documento | Shift+Alt+F |

No chat: **/** abre os comandos, **Tab** completa, **Enter** envia, **Shift+Enter** quebra linha.

> Alguns atalhos (Ctrl+N, Ctrl+W, Ctrl+T) são reservados pelo navegador, por isso usamos Alt+N e Alt+W.`;

const about = `## Sobre

**VS Code SDD** é um ambiente de ensino que simula a interface do Visual Studio Code no navegador para praticar **Spec-Driven Development** com um assistente de IA **local (on-premise)** chamado **copiloto**.

> O copiloto não é o GitHub Copilot nem o Microsoft Copilot. É um cliente para modelos que você hospeda (Ollama, LM Studio, vLLM, llama.cpp ou qualquer API compatível com OpenAI).

### Referências
- GitHub Spec Kit: https://github.com/github/spec-kit
- Microsoft for Developers, "Diving Into Spec-Driven Development With GitHub Spec Kit": https://developer.microsoft.com/blog/spec-driven-development-spec-kit/
- Microsoft Learn, "Implementar o desenvolvimento orientado por especificações usando o GitHub Spec Kit": https://learn.microsoft.com/pt-br/training/modules/spec-driven-development-github-spec-kit-enterprise-developers/
- Personalização de IA no VS Code: https://code.visualstudio.com/docs/copilot/customization/overview
- Spec-Driven Development com Spec Kit + Copilot (projetos novos e existentes): https://medium.com/@vamshi.rapolu/spec-driven-development-with-github-spec-kit-copilot-in-vs-code-new-existing-projects-2531d10bd61d

Editor: Monaco Editor (MIT). Feito com React + Vite.`;

export function HelpPage({ page }: { page: string }) {
  return (
    <div className="page">
      <div className="page-narrow">
        <Markdown text={page === 'about' ? about : shortcuts} />
      </div>
    </div>
  );
}
