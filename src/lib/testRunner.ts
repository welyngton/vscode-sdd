// Executa os testes do projeto do aluno (tests/*.test.js) num Web Worker isolado,
// com um mini "vitest" (describe/it/expect). Só carrega arquivos de src/ que não usam o DOM.

export interface TestResult {
  name: string;
  ok: boolean;
  error?: string;
}

const shim = `
const __results = [];
const __stack = [];
function describe(name, fn) { __stack.push(name); try { fn(); } finally { __stack.pop(); } }
function it(name, fn) {
  const full = [...__stack, name].join(' › ');
  try { fn(); __results.push({ name: full, ok: true }); }
  catch (e) { __results.push({ name: full, ok: false, error: String(e && e.message || e) }); }
}
const test = it;
function __fmt(v) { try { return JSON.stringify(v); } catch { return String(v); } }
function __eq(a, b) { return __fmt(a) === __fmt(b); }
function expect(actual) {
  const m = {
    toBe: (e) => { if (!Object.is(actual, e)) throw new Error('esperado ' + __fmt(e) + ', recebido ' + __fmt(actual)); },
    toEqual: (e) => { if (!__eq(actual, e)) throw new Error('esperado ' + __fmt(e) + ', recebido ' + __fmt(actual)); },
    toBeTruthy: () => { if (!actual) throw new Error('esperado valor verdadeiro, recebido ' + __fmt(actual)); },
    toBeFalsy: () => { if (actual) throw new Error('esperado valor falso, recebido ' + __fmt(actual)); },
    toContain: (e) => { if (!actual || !actual.includes(e)) throw new Error(__fmt(actual) + ' não contém ' + __fmt(e)); },
    toHaveLength: (n) => { if (!actual || actual.length !== n) throw new Error('tamanho esperado ' + n + ', recebido ' + (actual && actual.length)); },
    toBeGreaterThan: (n) => { if (!(actual > n)) throw new Error(__fmt(actual) + ' não é maior que ' + n); },
    toThrow: () => { let t = false; try { actual(); } catch { t = true; } if (!t) throw new Error('esperava exceção'); },
  };
  m.not = { toBe: (e) => { if (Object.is(actual, e)) throw new Error('não esperava ' + __fmt(e)); }, toEqual: (e) => { if (__eq(actual, e)) throw new Error('não esperava ' + __fmt(e)); } };
  return m;
}
const vi = { fn: (impl) => impl || (() => {}) };
`;

export function runTests(files: Record<string, string>): Promise<{ results: TestResult[]; loaded: string[]; error?: string }> {
  const srcs = Object.entries(files).filter(([p, c]) => p.startsWith('src/') && /\.(js|mjs)$/.test(p) && !/document|window|localStorage/.test(c));
  const tests = Object.entries(files).filter(([p]) => /^tests\/.+\.test\.(js|mjs)$/.test(p));
  const strip = (c: string) => c.replace(/^\s*import\s.+$/gm, '').replace(/^\s*export\s+(default\s+)?/gm, '');
  const code =
    shim +
    srcs.map(([p, c]) => `// ${p}\n${strip(c)}`).join('\n') +
    tests.map(([p, c]) => `\n// ${p}\n__stack.push(${JSON.stringify(p)});\n${strip(c)}\n__stack.pop();`).join('\n') +
    '\npostMessage({ results: __results });';
  return new Promise((resolve) => {
    if (!tests.length) return resolve({ results: [], loaded: [], error: 'Nenhum arquivo tests/*.test.js encontrado.' });
    const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
    const w = new Worker(url);
    const done = (r: { results: TestResult[]; error?: string }) => {
      w.terminate();
      URL.revokeObjectURL(url);
      resolve({ ...r, loaded: srcs.map(([p]) => p) });
    };
    const t = setTimeout(() => done({ results: [], error: 'Tempo esgotado (5 s). Há um loop infinito?' }), 5000);
    w.onmessage = (e) => {
      clearTimeout(t);
      done(e.data);
    };
    w.onerror = (e) => {
      clearTimeout(t);
      e.preventDefault();
      done({ results: [], error: e.message });
    };
  });
}
