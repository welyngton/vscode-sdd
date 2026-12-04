import type { CopilotoConfig } from '../state/store';
import { tokenize, countTokens } from './tokens';

export interface LlmMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface StreamStats {
  tokens: number;
  seconds: number;
  tps: number;
  promptTokens: number;
  ttft: number; // tempo até o primeiro token
}

export interface StreamOptions {
  config: CopilotoConfig;
  messages: LlmMessage[];
  onToken: (chunk: string, soFar: string) => void;
  signal?: AbortSignal;
  /** Usado no modo simulado: o texto que será "gerado". */
  simulated?: () => string;
}

const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(t);
      reject(new DOMException('Cancelado', 'AbortError'));
    });
  });

function apiBase(url: string) {
  const u = url.replace(/\/+$/, '');
  return u.endsWith('/v1') ? u : u + '/v1';
}

export async function streamChat(opts: StreamOptions): Promise<{ text: string; stats: StreamStats }> {
  const { config } = opts;
  const promptTokensEstimate = opts.messages.reduce((n, m) => n + countTokens(m.content) + 4, 0);
  if (config.provider === 'simulado') return streamSimulated(opts, promptTokensEstimate);
  if (config.provider === 'ollama') return streamOllama(opts, promptTokensEstimate);
  return streamOpenAI(opts, promptTokensEstimate);
}

async function streamSimulated(opts: StreamOptions, promptTokens: number) {
  const text = opts.simulated ? opts.simulated() : 'Modo simulado sem resposta definida.';
  const pieces = tokenize(text);
  const tps = Math.max(1, opts.config.simulatedTps);
  const start = performance.now();
  // "prefill": processar o prompt leva tempo proporcional ao tamanho do contexto
  await sleep(Math.min(1500, 150 + promptTokens / 20), opts.signal);
  const ttft = (performance.now() - start) / 1000;
  let soFar = '';
  const genStart = performance.now();
  for (let i = 0; i < pieces.length; i++) {
    if (opts.signal?.aborted) throw new DOMException('Cancelado', 'AbortError');
    soFar += pieces[i];
    opts.onToken(pieces[i], soFar);
    const target = genStart + ((i + 1) / tps) * 1000;
    const wait = target - performance.now();
    if (wait > 4) await sleep(wait, opts.signal);
  }
  const seconds = (performance.now() - genStart) / 1000;
  return {
    text: soFar,
    stats: { tokens: pieces.length, seconds, tps: pieces.length / Math.max(seconds, 0.001), promptTokens, ttft },
  };
}

async function streamOllama(opts: StreamOptions, promptTokensEstimate: number) {
  const { config } = opts;
  const start = performance.now();
  const res = await fetch(config.baseUrl.replace(/\/+$/, '') + '/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: opts.signal,
    body: JSON.stringify({
      model: config.model,
      messages: opts.messages,
      stream: true,
      options: { temperature: config.temperature, num_predict: config.maxTokens, num_ctx: config.contextWindow },
    }),
  });
  if (!res.ok || !res.body) throw new Error(`Ollama respondeu ${res.status}: ${await res.text().catch(() => '')}`);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  let soFar = '';
  let ttft = 0;
  let tokens = 0;
  let evalCount = 0;
  let evalSeconds = 0;
  let promptTokens = promptTokensEstimate;
  let genStart = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop() ?? '';
    for (const line of lines) {
      if (!line.trim()) continue;
      const j = JSON.parse(line);
      if (j.error) throw new Error(j.error);
      const chunk: string = j.message?.content ?? '';
      if (chunk) {
        if (!ttft) {
          ttft = (performance.now() - start) / 1000;
          genStart = performance.now();
        }
        tokens++;
        soFar += chunk;
        opts.onToken(chunk, soFar);
      }
      if (j.done) {
        evalCount = j.eval_count ?? 0;
        evalSeconds = (j.eval_duration ?? 0) / 1e9;
        if (j.prompt_eval_count) promptTokens = j.prompt_eval_count;
      }
    }
  }
  const wall = (performance.now() - (genStart || start)) / 1000;
  const seconds = evalSeconds || wall;
  const count = evalCount || tokens;
  return { text: soFar, stats: { tokens: count, seconds, tps: count / Math.max(seconds, 0.001), promptTokens, ttft } };
}

async function streamOpenAI(opts: StreamOptions, promptTokensEstimate: number) {
  const { config } = opts;
  const start = performance.now();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (config.apiKey) headers.Authorization = `Bearer ${config.apiKey}`;
  const res = await fetch(apiBase(config.baseUrl) + '/chat/completions', {
    method: 'POST',
    headers,
    signal: opts.signal,
    body: JSON.stringify({
      model: config.model,
      messages: opts.messages,
      stream: true,
      temperature: config.temperature,
      max_tokens: config.maxTokens,
      stream_options: { include_usage: true },
    }),
  });
  if (!res.ok || !res.body) throw new Error(`Servidor respondeu ${res.status}: ${await res.text().catch(() => '')}`);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  let soFar = '';
  let ttft = 0;
  let chunks = 0;
  let usageTokens = 0;
  let promptTokens = promptTokensEstimate;
  let genStart = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const lines = buf.split('\n');
    buf = lines.pop() ?? '';
    for (const raw of lines) {
      const line = raw.trim();
      if (!line.startsWith('data:')) continue;
      const data = line.slice(5).trim();
      if (data === '[DONE]') continue;
      const j = JSON.parse(data);
      const chunk: string = j.choices?.[0]?.delta?.content ?? '';
      if (chunk) {
        if (!ttft) {
          ttft = (performance.now() - start) / 1000;
          genStart = performance.now();
        }
        chunks++;
        soFar += chunk;
        opts.onToken(chunk, soFar);
      }
      if (j.usage) {
        usageTokens = j.usage.completion_tokens ?? 0;
        promptTokens = j.usage.prompt_tokens ?? promptTokens;
      }
    }
  }
  const seconds = (performance.now() - (genStart || start)) / 1000;
  const count = usageTokens || chunks;
  return { text: soFar, stats: { tokens: count, seconds, tps: count / Math.max(seconds, 0.001), promptTokens, ttft } };
}

export async function listModels(config: CopilotoConfig): Promise<string[]> {
  if (config.provider === 'simulado') return ['copiloto-simulado'];
  if (config.provider === 'ollama') {
    const r = await fetch(config.baseUrl.replace(/\/+$/, '') + '/api/tags');
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = await r.json();
    return (j.models ?? []).map((m: { name: string }) => m.name);
  }
  const headers: Record<string, string> = {};
  if (config.apiKey) headers.Authorization = `Bearer ${config.apiKey}`;
  const r = await fetch(apiBase(config.baseUrl) + '/models', { headers });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const j = await r.json();
  return (j.data ?? []).map((m: { id: string }) => m.id);
}

export function explainFetchError(e: unknown, config: CopilotoConfig): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) {
    const pageIsHttps = typeof location !== 'undefined' && location.protocol === 'https:';
    const targetIsHttp = config.baseUrl.startsWith('http:');
    const local = /localhost|127\.0\.0\.1/.test(config.baseUrl);
    let hint =
      `Não consegui conectar em ${config.baseUrl}. Verifique:\n` +
      `1. O servidor está rodando? (ex.: \`ollama serve\`)\n` +
      `2. CORS liberado para esta página. No Ollama: \`OLLAMA_ORIGINS="${typeof location !== 'undefined' ? location.origin : '*'}" ollama serve\`. ` +
      `No LM Studio: ative "Enable CORS" em Developer → Server. No vLLM: \`--allowed-origins '["*"]'\`.`;
    if (pageIsHttps && targetIsHttp && !local)
      hint +=
        '\n3. Esta página está em HTTPS e o servidor em HTTP: o navegador bloqueia ("mixed content"). Use HTTPS no servidor, um proxy reverso, ou rode o app localmente (`npm run dev`).';
    return hint;
  }
  return msg;
}
