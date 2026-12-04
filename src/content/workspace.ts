import {
  agentPlanner,
  agentsMd,
  checklistTemplate,
  constitutionTemplate,
  copilotInstructions,
  mcpJson,
  planTemplate,
  promptReview,
  promptSpecify,
  skillReview,
  skillSpec,
  specTemplate,
  tasksTemplate,
  testsInstructions,
  tsInstructions,
} from './templates';

const readme = `# Meu projeto SDD

Este é o workspace de treino do **VS Code SDD**. Tudo roda no navegador e é salvo
localmente (localStorage). Explore à vontade: você pode restaurar o estado inicial
pela paleta de comandos (Ctrl+Shift+P → "Restaurar workspace").

## Estrutura

| Caminho | Para que serve |
|---|---|
| \`.github/copilot-instructions.md\` | instruções sempre ativas do copiloto |
| \`AGENTS.md\` | instruções sempre ativas, formato compartilhado entre ferramentas |
| \`.github/instructions/*.instructions.md\` | instruções aplicadas por padrão de arquivo (\`applyTo\`) |
| \`.github/prompts/*.prompt.md\` | prompts reutilizáveis, chamados com \`/nome\` no chat |
| \`.github/agents/*.agent.md\` | agentes personalizados (papel + ferramentas) |
| \`.github/skills/*/SKILL.md\` | skills: capacidades carregadas sob demanda |
| \`.vscode/mcp.json\` | servidores MCP (ferramentas externas) |
| \`.specify/memory/constitution.md\` | constituição: princípios inegociáveis |
| \`.specify/templates/\` | modelos de spec, plano, tarefas e checklist |
| \`specs/NNN-nome/\` | artefatos de cada funcionalidade |

## Fluxo SDD

\`\`\`
/speckit-constitution → /speckit-specify → /speckit-clarify → /speckit-plan
→ /speckit-checklist → /speckit-tasks → /speckit-analyze → /speckit-implement → /speckit-converge
\`\`\`

Digite \`/\` no chat do copiloto para ver os comandos.
`;

export const initialFiles: Record<string, string> = {
  'README.md': readme,
  'AGENTS.md': agentsMd,
  '.github/copilot-instructions.md': copilotInstructions,
  '.github/instructions/testes.instructions.md': testsInstructions,
  '.github/instructions/typescript.instructions.md': tsInstructions,
  '.github/prompts/especificar.prompt.md': promptSpecify,
  '.github/prompts/revisar.prompt.md': promptReview,
  '.github/agents/planejador.agent.md': agentPlanner,
  '.github/skills/escrever-spec/SKILL.md': skillSpec,
  '.github/skills/revisar-codigo/SKILL.md': skillReview,
  '.vscode/mcp.json': mcpJson,
  '.vscode/settings.json': `{
  "editor.fontSize": 14,
  "editor.tabSize": 2,
  "chat.promptFiles": true,
  "chat.useAgentSkills": true
}
`,
  '.specify/memory/constitution.md': constitutionTemplate,
  '.specify/templates/spec-template.md': specTemplate(),
  '.specify/templates/plan-template.md': planTemplate(),
  '.specify/templates/tasks-template.md': tasksTemplate(),
  '.specify/templates/checklist-template.md': checklistTemplate(),
  'src/main.ts': `// Ponto de entrada da aplicação de exemplo.
// Ainda não há funcionalidades: comece por uma spec!
// Dica: no chat do copiloto, digite /speckit-specify <sua ideia>

export function main() {
  const app = document.getElementById('app');
  if (app) app.textContent = 'Olá, SDD!';
}

main();
`,
  'index.html': `<!doctype html>
<html lang="pt-BR">
  <head><meta charset="UTF-8" /><title>Meu projeto SDD</title></head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
`,
  'package.json': `{
  "name": "meu-projeto-sdd",
  "version": "0.1.0",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "test": "vitest"
  }
}
`,
};
