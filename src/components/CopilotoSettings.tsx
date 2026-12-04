import { useState } from 'react';
import { defaultCopiloto, useStore, type CopilotoConfig } from '../state/store';
import { explainFetchError, listModels, streamChat } from '../copiloto/client';
import { formatTps } from '../copiloto/tokens';
import { Markdown } from '../lib/Markdown';

interface Preset {
  id: string;
  label: string;
  provider: CopilotoConfig['provider'];
  baseUrl: string;
  model: string;
  guide: string;
}

const origin = typeof location !== 'undefined' ? location.origin : 'http://localhost:5173';

const presets: Preset[] = [
  {
    id: 'simulado',
    label: 'Simulado (sem servidor)',
    provider: 'simulado',
    baseUrl: '',
    model: 'copiloto-simulado',
    guide: `Funciona direto no navegador, sem modelo. Os comandos do Spec Kit geram artefatos completos e o chat responde com conteúdo didático.

Use o controle de **velocidade simulada** abaixo para sentir como diferentes tokens/s afetam a experiência.`,
  },
  {
    id: 'ollama',
    label: 'Ollama',
    provider: 'ollama',
    baseUrl: 'http://localhost:11434',
    model: 'qwen2.5-coder:7b',
    guide: `1. Instale: https://ollama.com/download
2. Baixe um modelo de código: \`ollama pull qwen2.5-coder:7b\`
3. Libere o acesso desta página (CORS) e inicie o servidor:
\`\`\`bash
OLLAMA_ORIGINS="${origin}" ollama serve
\`\`\`
No Windows (PowerShell): \`$env:OLLAMA_ORIGINS="${origin}"; ollama serve\`

Para expor na rede interna: \`OLLAMA_HOST=0.0.0.0:11434\`.`,
  },
  {
    id: 'lmstudio',
    label: 'LM Studio',
    provider: 'openai',
    baseUrl: 'http://localhost:1234/v1',
    model: 'qwen2.5-coder-7b-instruct',
    guide: `1. Instale o LM Studio e baixe um modelo.
2. Aba **Developer** → **Start server** (porta 1234).
3. Ative **Enable CORS** nas configurações do servidor.
4. Clique em "Buscar modelos" aqui para listar o que está carregado.`,
  },
  {
    id: 'vllm',
    label: 'vLLM (servidor GPU)',
    provider: 'openai',
    baseUrl: 'http://servidor-gpu.local:8000/v1',
    model: 'Qwen/Qwen2.5-Coder-7B-Instruct',
    guide: `Para times, com GPU dedicada:
\`\`\`bash
vllm serve Qwen/Qwen2.5-Coder-7B-Instruct \\
  --port 8000 --max-model-len 16384 \\
  --allowed-origins '["${origin}"]' \\
  --api-key minha-chave-interna
\`\`\`
O vLLM faz batching contínuo: vários desenvolvedores compartilham a GPU mantendo bons tokens/s.`,
  },
  {
    id: 'llamacpp',
    label: 'llama.cpp server',
    provider: 'openai',
    baseUrl: 'http://localhost:8080/v1',
    model: 'local',
    guide: `Leve, roda até em CPU:
\`\`\`bash
llama-server -m modelo-q4_k_m.gguf --port 8080 -c 8192
\`\`\`
O llama-server já responde a CORS por padrão.`,
  },
  {
    id: 'custom',
    label: 'Outro compatível com OpenAI',
    provider: 'openai',
    baseUrl: 'http://localhost:8000/v1',
    model: 'modelo',
    guide: 'Qualquer servidor interno que implemente `/v1/chat/completions` com streaming (SSE): TGI, LocalAI, Xinference, gateways corporativos etc.',
  },
];

export default function CopilotoSettings() {
  const cfg = useStore((s) => s.copiloto);
  const set = useStore((s) => s.setCopiloto);
  const [presetId, setPresetId] = useState(() => (cfg.provider === 'simulado' ? 'simulado' : cfg.provider === 'ollama' ? 'ollama' : presets.find((p) => p.baseUrl === cfg.baseUrl)?.id ?? 'custom'));
  const [models, setModels] = useState<string[]>([]);
  const [status, setStatus] = useState<{ kind: 'ok' | 'err' | 'info'; text: string } | null>(null);
  const [testOut, setTestOut] = useState('');
  const preset = presets.find((p) => p.id === presetId)!;

  const choosePreset = (id: string) => {
    const p = presets.find((x) => x.id === id)!;
    setPresetId(id);
    setModels([]);
    setStatus(null);
    set({ provider: p.provider, baseUrl: p.baseUrl || cfg.baseUrl, model: p.model });
  };

  const fetchModels = async () => {
    setStatus({ kind: 'info', text: 'Buscando modelos…' });
    try {
      const list = await listModels(useStore.getState().copiloto);
      setModels(list);
      setStatus({ kind: 'ok', text: `${list.length} modelo(s) encontrado(s).` });
      if (list.length && !list.includes(cfg.model)) set({ model: list[0] });
    } catch (e) {
      setStatus({ kind: 'err', text: explainFetchError(e, useStore.getState().copiloto) });
    }
  };

  const test = async () => {
    setTestOut('');
    setStatus({ kind: 'info', text: 'Enviando prompt de teste…' });
    try {
      const { stats } = await streamChat({
        config: useStore.getState().copiloto,
        messages: [
          { role: 'system', content: 'Responda em português, em no máximo 3 frases.' },
          { role: 'user', content: 'Explique em 3 frases por que planejar antes de implementar ajuda quando usamos IA para programar.' },
        ],
        simulated: () =>
          'Planejar antes define o escopo e as decisões técnicas, então a IA não precisa adivinhar. Revisar um plano curto é muito mais barato do que revisar centenas de linhas de código. E o plano vira contexto reutilizável para cada tarefa seguinte.',
        onToken: (_c, all) => setTestOut(all),
      });
      setStatus({
        kind: 'ok',
        text: `Conectado! ${stats.tokens} tokens em ${stats.seconds.toFixed(2)} s → ${formatTps(stats.tps)} tokens/s · primeiro token em ${stats.ttft.toFixed(2)} s · prompt: ${stats.promptTokens} tokens.`,
      });
    } catch (e) {
      setStatus({ kind: 'err', text: explainFetchError(e, useStore.getState().copiloto) });
    }
  };

  const isSim = cfg.provider === 'simulado';

  return (
    <div className="page">
      <div className="page-narrow">
        <h1>⚙️ Configurações do copiloto</h1>
        <p className="muted">
          O <b>copiloto</b> é um assistente que roda em <b>infraestrutura local (on-premise)</b>. Este app conversa direto do seu navegador com o servidor de
          modelos da sua máquina ou da sua rede: nenhum código ou prompt passa por serviços externos.
        </p>

        <h2>1. Servidor de modelos</h2>
        <div className="grid2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
          {presets.map((p) => (
            <div key={p.id} className={'card clickable' + (presetId === p.id ? ' selected' : '')} onClick={() => choosePreset(p.id)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && choosePreset(p.id)}>
              <h3>{p.label}</h3>
              <small className="muted">{p.provider === 'simulado' ? 'sem instalação' : p.provider === 'ollama' ? 'API nativa' : 'API OpenAI'}</small>
            </div>
          ))}
        </div>
        <div className="card" style={{ marginTop: 12 }}>
          <Markdown text={preset.guide} />
        </div>

        <h2>2. Conexão e modelo</h2>
        {!isSim && (
          <>
            <div className="field">
              <label htmlFor="baseUrl">Endereço do servidor</label>
              <input id="baseUrl" className="input mono" value={cfg.baseUrl} onChange={(e) => set({ baseUrl: e.target.value })} />
              <div className="help">
                {cfg.provider === 'ollama' ? 'Ex.: http://localhost:11434' : 'Ex.: http://localhost:1234/v1 (o /v1 é adicionado se faltar)'}
                {location.protocol === 'https:' && cfg.baseUrl.startsWith('http:') && !/localhost|127\.0\.0\.1/.test(cfg.baseUrl) && (
                  <span className="warn">
                    {' '}
                    ⚠ Esta página está em HTTPS: navegadores bloqueiam chamadas para servidores HTTP da rede (exceto localhost). Use HTTPS no servidor ou rode este app
                    localmente.
                  </span>
                )}
              </div>
            </div>
            <div className="field">
              <label htmlFor="model">Modelo</label>
              <div className="row" style={{ flexWrap: 'nowrap' }}>
                {models.length ? (
                  <select id="model" className="select" value={cfg.model} onChange={(e) => set({ model: e.target.value })}>
                    {models.map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                ) : (
                  <input id="model" className="input mono" value={cfg.model} onChange={(e) => set({ model: e.target.value })} />
                )}
                <button className="btn secondary" onClick={fetchModels} style={{ whiteSpace: 'nowrap' }}>
                  Buscar modelos
                </button>
              </div>
            </div>
            {cfg.provider === 'openai' && (
              <div className="field">
                <label htmlFor="key">Chave de API (opcional)</label>
                <input id="key" className="input mono" type="password" value={cfg.apiKey} onChange={(e) => set({ apiKey: e.target.value })} autoComplete="off" />
                <div className="help">Fica salva só neste navegador (localStorage). Use uma chave interna, nunca uma chave de serviço público.</div>
              </div>
            )}
          </>
        )}
        {isSim && (
          <div className="field">
            <label htmlFor="tps">
              Velocidade simulada: <b>{cfg.simulatedTps} tokens/s</b>
            </label>
            <input id="tps" type="range" min={2} max={150} value={cfg.simulatedTps} onChange={(e) => set({ simulatedTps: +e.target.value })} style={{ width: '100%' }} />
            <div className="help">
              Experimente: 5 tokens/s (CPU antiga, modelo grande) · 25 tokens/s (GPU de entrada, 7B) · 80+ tokens/s (GPU de servidor). Leitura humana confortável fica
              entre 15 e 30 tokens/s.
            </div>
          </div>
        )}
        <div className="row">
          <button className="btn" onClick={test}>
            ▶ Testar conexão e medir tokens/s
          </button>
          <button className="btn secondary" onClick={() => set({ ...defaultCopiloto, provider: cfg.provider, baseUrl: cfg.baseUrl, model: cfg.model, apiKey: cfg.apiKey })}>
            Restaurar parâmetros padrão
          </button>
        </div>
        {status && (
          <pre className={'card ' + (status.kind === 'err' ? 'err' : status.kind === 'ok' ? 'ok' : 'muted')} style={{ whiteSpace: 'pre-wrap', marginTop: 12, fontFamily: 'inherit' }}>
            {status.text}
          </pre>
        )}
        {testOut && <div className="card" style={{ marginTop: 8 }}>{testOut}</div>}

        <h2>3. Parâmetros de geração</h2>
        <div className="grid2">
          <div className="field">
            <label htmlFor="temp">
              Temperatura: <b>{cfg.temperature.toFixed(2)}</b>
            </label>
            <input id="temp" type="range" min={0} max={1.5} step={0.05} value={cfg.temperature} onChange={(e) => set({ temperature: +e.target.value })} style={{ width: '100%' }} />
            <div className="help">Baixa (0–0,3) = respostas previsíveis, ideal para código. Alta (&gt;0,8) = mais criativa, mais erros.</div>
          </div>
          <div className="field">
            <label htmlFor="max">Máximo de tokens na resposta</label>
            <input id="max" className="input" type="number" min={64} max={32768} value={cfg.maxTokens} onChange={(e) => set({ maxTokens: +e.target.value })} />
            <div className="help">Limita o tamanho (e o tempo) da resposta. Tempo ≈ tokens ÷ tokens/s.</div>
          </div>
          <div className="field">
            <label htmlFor="ctx">Janela de contexto (tokens)</label>
            <select id="ctx" className="select" value={cfg.contextWindow} onChange={(e) => set({ contextWindow: +e.target.value })}>
              {[2048, 4096, 8192, 16384, 32768, 65536, 131072].map((n) => (
                <option key={n} value={n}>
                  {n.toLocaleString('pt-BR')}
                </option>
              ))}
            </select>
            <div className="help">Quanto o modelo "enxerga" de uma vez. Mais contexto = mais memória de GPU (KV cache) e prefill mais lento.</div>
          </div>
        </div>
        <div className="field">
          <label htmlFor="sys">Prompt de sistema</label>
          <textarea id="sys" className="input" rows={5} value={cfg.systemPrompt} onChange={(e) => set({ systemPrompt: e.target.value })} />
          <div className="help">Vai no início de toda conversa, antes das instructions, constituição e skills do projeto.</div>
        </div>

        <h2>4. Escolhendo modelo e hardware</h2>
        <Markdown
          text={`| Modelo (quantização Q4) | VRAM aprox. | tokens/s típicos (GPU de consumo) | Uso |
|---|---|---|---|
| 1–3B | 2–3 GB | 60–120 | autocomplete, tarefas simples |
| 7–8B | 5–6 GB | 30–60 | chat de código no dia a dia |
| 14–16B | 9–11 GB | 20–35 | planejamento e revisões |
| 32–34B | 20–24 GB | 10–25 | specs e planos mais complexos |
| 70B | 40+ GB | 5–15 (multi-GPU) | servidor de time |

Valores de referência, variam com GPU, quantização e tamanho do contexto. Meça com o botão **Testar conexão**.

**Boas práticas on-premise:** mantenha o servidor na rede interna, registre quem usa (gateway com chave por pessoa), não guarde prompts com dados sensíveis em logs e prefira modelos com licença que permita uso comercial.`}
        />
      </div>
    </div>
  );
}
