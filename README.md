# VS Code SDD · copiloto

Ambiente de ensino que simula o **Visual Studio Code no navegador** para aprender **Spec-Driven Development (SDD)** e boas práticas de uso de IA com o **copiloto**, um assistente que roda em **infraestrutura local (on-premise)**.

> O copiloto **não** é o GitHub Copilot nem o Microsoft Copilot. É um cliente para modelos que você hospeda: Ollama, LM Studio, vLLM, llama.cpp ou qualquer servidor compatível com a API da OpenAI.

**Acesse:** https://welyngton.github.io/vscode-sdd/

## O que tem

### 1. VS Code simulado
- Barra de menus, barra de atividades, explorador de arquivos (criar, renomear, excluir), abas, breadcrumbs
- Editor **Monaco** (o mesmo do VS Code) com realce, minimapa, localizar/substituir, multicursor, formatação
- Visualização de markdown (código, lado a lado, preview)
- Pesquisa em arquivos, controle do código-fonte (alterações, commit, histórico)
- Painel com **terminal** (ls, cat, git, `specify`, `ollama`, `npm test` executando testes de verdade), saída e problemas
- Paleta de comandos (Ctrl+Shift+P), abrir arquivo rápido (Ctrl+P), atalhos, tema claro/escuro
- Pré-visualização do projeto num iframe isolado (Ctrl+Shift+V)
- Tudo salvo no navegador (localStorage); exportar/importar workspace em JSON

### 2. Copiloto local
- Provedores: **simulado** (sem servidor), **Ollama** (API nativa) e **OpenAI-compatível** (LM Studio, vLLM, llama.cpp, TGI, gateways internos)
- Guia de configuração por servidor, incluindo **CORS** (`OLLAMA_ORIGINS`, `--allowed-origins`)
- Buscar modelos, testar conexão, **medir tokens/s** e tempo até o primeiro token
- Temperatura, máximo de tokens, janela de contexto, prompt de sistema
- Streaming com métricas por resposta e medidor de contexto no chat

### 3. SDD e boas práticas de IA
- Comandos do **GitHub Spec Kit** no chat: `/speckit-constitution`, `-specify`, `-clarify`, `-plan`, `-checklist`, `-tasks`, `-analyze`, `-implement`, `-converge` (aceita também `/speckit.x`)
- Workspace com a estrutura real: `.specify/` (constituição, templates), `.github/` (copilot-instructions, `*.instructions.md` com `applyTo`, prompt files, agentes, **skills**), `.vscode/mcp.json`, `AGENTS.md`
- **Parâmetros SDD**: ligar/desligar constituição, instructions, skills e arquivo aberto no contexto; portões "planejar antes de implementar" e "exigir clarify antes do plano"
- Validação em tempo real do frontmatter de skills, instructions, prompts e agentes
- `/contexto` mostra exatamente o que vai para o modelo e quantos tokens ocupa
- Trilha **Aprender SDD**: 6 módulos, 24 lições, quizzes
  1. Fundamentos (vibe coding, specs vivas, planejar antes de implementar, greenfield × brownfield)
  2. Spec Kit na prática (instalação, comandos, ciclo completo, boas práticas)
  3. Artefatos (constituição, spec, plano, tarefas, com exemplos bons e ruins)
  4. Personalização da IA no VS Code (instructions, prompt files, agentes, skills, MCP, hooks)
  5. Prompts, contexto, tokens e tokens/s
  6. SDD em equipe e CI/CD
- **Prompt Lab** (prompt vago × especificado) e **laboratório de tokens**

### 4. Projeto final
Assistente em 9 etapas: ideia → prompt → parâmetros/constituição → specify → clarify → plan → tasks/analyze → implement/testes/preview/converge → conclusão. Três ideias prontas (lista de tarefas, Pomodoro, divide a conta) ou a sua própria.

## Usando com um modelo local

```bash
# Ollama
ollama pull qwen2.5-coder:7b
OLLAMA_ORIGINS="https://welyngton.github.io" ollama serve
```

Depois abra **Configurações do copiloto** (engrenagem), escolha Ollama e clique em **Testar conexão**.

> Navegadores permitem que uma página HTTPS chame `http://localhost`, mas bloqueiam servidores HTTP de outros hosts da rede. Para um servidor da rede interna, use HTTPS nele (proxy reverso) ou rode este app localmente.

## Rodando localmente

```bash
npm install
npm run dev      # http://localhost:5173/vscode-sdd/
npm run build    # gera dist/
```

## Referências

- [GitHub Spec Kit](https://github.com/github/spec-kit)
- [Diving Into Spec-Driven Development With GitHub Spec Kit](https://developer.microsoft.com/blog/spec-driven-development-spec-kit/) (Microsoft for Developers)
- [Implementar o desenvolvimento orientado por especificações usando o GitHub Spec Kit](https://learn.microsoft.com/pt-br/training/modules/spec-driven-development-github-spec-kit-enterprise-developers/) (Microsoft Learn)
- [Personalização de IA no VS Code](https://code.visualstudio.com/docs/copilot/customization/overview)
- [Spec-Driven Development with GitHub Spec Kit + Copilot in VS Code](https://medium.com/@vamshi.rapolu/spec-driven-development-with-github-spec-kit-copilot-in-vs-code-new-existing-projects-2531d10bd61d)

Feito com React, Vite e Monaco Editor.
