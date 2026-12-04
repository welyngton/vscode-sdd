// Blueprints usados pelo copiloto no modo simulado e pelo assistente de projeto final.
// Cada blueprint descreve uma funcionalidade completa: spec, perguntas de clarify,
// plano, tarefas e código final (JS puro para rodar no preview do navegador).

export interface Question {
  q: string;
  options: string[];
  recommended: number;
}

export interface Blueprint {
  id: string;
  title: string;
  emoji: string;
  pitch: string;
  summary: string;
  goodPrompt: string;
  badPrompt: string;
  stories: string[];
  criteria: string[];
  functional: string[];
  nonFunctional: string[];
  edges: string[];
  outOfScope: string[];
  entities: string[];
  questions: Question[];
  stack: { label: string; value: string }[];
  decisions: { decision: string; choice: string; alternatives: string; why: string }[];
  structure: string;
  phases: { title: string; items: string[]; checkpoint?: string }[];
  files: (answers: string[]) => Record<string, string>;
}

const todoFiles = (answers: string[]): Record<string, string> => {
  const persist = !/não|nao|sessão/i.test(answers[0] ?? '');
  const limit = parseInt((answers[1] ?? '').replace(/\D/g, ''), 10) || 100;
  return {
    'index.html': `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <title>Lista de tarefas</title>
    <link rel="stylesheet" href="src/styles.css" />
  </head>
  <body>
    <main>
      <h1>Minhas tarefas</h1>
      <form id="form">
        <label for="nova" class="sr">Nova tarefa</label>
        <input id="nova" placeholder="O que precisa ser feito?" maxlength="120" autocomplete="off" />
        <button>Adicionar</button>
      </form>
      <p id="erro" role="alert"></p>
      <div class="filtros" role="group" aria-label="Filtros">
        <button data-f="todas" aria-pressed="true">Todas</button>
        <button data-f="abertas" aria-pressed="false">Abertas</button>
        <button data-f="feitas" aria-pressed="false">Concluídas</button>
      </div>
      <ul id="lista"></ul>
      <p id="contador"></p>
    </main>
    <script src="src/tarefas.js"></script>
    <script src="src/app.js"></script>
  </body>
</html>
`,
    'src/styles.css': `body { font-family: system-ui, sans-serif; background: #f4f6fb; color: #1d2433; margin: 0; }
main { max-width: 480px; margin: 40px auto; background: #fff; padding: 24px; border-radius: 12px; box-shadow: 0 4px 20px #0001; }
h1 { margin-top: 0; }
form { display: flex; gap: 8px; }
input { flex: 1; padding: 10px; border: 1px solid #c5cbd8; border-radius: 8px; font-size: 15px; }
button { padding: 8px 14px; border: 0; border-radius: 8px; background: #0b63ce; color: #fff; cursor: pointer; }
button:focus-visible, input:focus-visible { outline: 3px solid #f5a623; outline-offset: 2px; }
.filtros { display: flex; gap: 6px; margin: 16px 0 8px; }
.filtros button { background: #e6ebf5; color: #1d2433; }
.filtros button[aria-pressed="true"] { background: #1d2433; color: #fff; }
ul { list-style: none; padding: 0; }
li { display: flex; align-items: center; gap: 10px; padding: 8px 0; border-bottom: 1px solid #eef1f6; }
li.feita span { text-decoration: line-through; color: #7a8499; }
li span { flex: 1; }
li .remover { background: transparent; color: #c0392b; font-size: 18px; }
#erro { color: #c0392b; min-height: 1em; margin: 6px 0 0; }
.sr { position: absolute; left: -9999px; }
`,
    'src/tarefas.js': `// Regras de negócio puras (RF-001 a RF-005). Sem DOM: fácil de testar.
const LIMITE = ${limit};

function criarTarefa(lista, titulo) {
  const t = (titulo || '').trim();
  if (!t) return { erro: 'Digite um título para a tarefa.' };           // CA2
  if (lista.length >= LIMITE) return { erro: 'Limite de ' + LIMITE + ' tarefas atingido.' };
  const nova = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), titulo: t, feita: false };
  return { lista: [nova, ...lista] };                                    // CA1
}

function alternar(lista, id) {
  return lista.map((x) => (x.id === id ? { ...x, feita: !x.feita } : x)); // CA3
}

function remover(lista, id) {
  return lista.filter((x) => x.id !== id);
}

function filtrar(lista, filtro) {
  if (filtro === 'abertas') return lista.filter((x) => !x.feita);
  if (filtro === 'feitas') return lista.filter((x) => x.feita);
  return lista;
}
`,
    'src/app.js': `// Camada de interface. Persistência: ${persist ? 'localStorage (RF-004)' : 'somente na sessão'}.
const CHAVE = 'tarefas-sdd';
let lista = ${persist ? "JSON.parse(localStorage.getItem(CHAVE) || '[]')" : '[]'};
let filtro = 'todas';

const $ = (s) => document.querySelector(s);

function salvar() {
  ${persist ? 'localStorage.setItem(CHAVE, JSON.stringify(lista));' : '// sem persistência (decisão do clarify)'}
}

function render() {
  const ul = $('#lista');
  ul.innerHTML = '';
  for (const t of filtrar(lista, filtro)) {
    const li = document.createElement('li');
    if (t.feita) li.className = 'feita';
    li.innerHTML = '<input type="checkbox" aria-label="Concluir"><span></span><button class="remover" aria-label="Remover">×</button>';
    li.querySelector('span').textContent = t.titulo;
    const cb = li.querySelector('input');
    cb.checked = t.feita;
    cb.onchange = () => { lista = alternar(lista, t.id); salvar(); render(); };
    li.querySelector('.remover').onclick = () => { lista = remover(lista, t.id); salvar(); render(); };
    ul.appendChild(li);
  }
  const abertas = lista.filter((x) => !x.feita).length;
  $('#contador').textContent = lista.length ? abertas + ' de ' + lista.length + ' em aberto' : 'Nenhuma tarefa ainda 🎉';
}

$('#form').onsubmit = (e) => {
  e.preventDefault();
  const r = criarTarefa(lista, $('#nova').value);
  $('#erro').textContent = r.erro || '';
  if (r.lista) { lista = r.lista; $('#nova').value = ''; salvar(); render(); }
};

// CA4: filtros Todas / Abertas / Concluídas
document.querySelectorAll('.filtros button').forEach((b) => {
  b.onclick = () => {
    filtro = b.dataset.f;
    document.querySelectorAll('.filtros button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    render();
  };
});

render();
`,
    'tests/tarefas.test.js': `// Testes dos critérios de aceitação (rodar com: npx vitest)
import { describe, it, expect } from 'vitest';

describe('CA1: adicionar tarefa', () => {
  it('coloca a nova tarefa no topo da lista', () => {
    const { lista } = criarTarefa([], 'Estudar SDD');
    expect(lista[0].titulo).toBe('Estudar SDD');
  });
});

describe('CA2: título vazio', () => {
  it('mostra erro e não cria tarefa', () => {
    expect(criarTarefa([], '   ').erro).toBeTruthy();
  });
});

describe('CA3: concluir tarefa', () => {
  it('alterna o estado feita', () => {
    const { lista } = criarTarefa([], 'A');
    expect(alternar(lista, lista[0].id)[0].feita).toBe(true);
  });
});
`,
  };
};

const pomodoroFiles = (answers: string[]): Record<string, string> => {
  const foco = parseInt((answers[0] ?? '').replace(/\D/g, ''), 10) || 25;
  const pausa = parseInt((answers[1] ?? '').replace(/\D/g, ''), 10) || 5;
  const som = !/não|nao|sem/i.test(answers[2] ?? '');
  return {
    'index.html': `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <title>Pomodoro</title>
    <link rel="stylesheet" href="src/styles.css" />
  </head>
  <body>
    <main>
      <p id="modo" aria-live="polite">Foco</p>
      <p id="tempo" role="timer">${String(foco).padStart(2, '0')}:00</p>
      <div class="acoes">
        <button id="iniciar">Iniciar</button>
        <button id="reset">Zerar</button>
      </div>
      <p id="ciclos">Ciclos concluídos: 0</p>
    </main>
    <script src="src/timer.js"></script>
    <script src="src/app.js"></script>
  </body>
</html>
`,
    'src/styles.css': `body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: system-ui, sans-serif; background: #b83b3b; color: #fff; transition: background .4s; }
body.pausa { background: #2f7d6d; }
main { text-align: center; }
#modo { font-size: 20px; letter-spacing: 2px; text-transform: uppercase; }
#tempo { font-size: 96px; font-weight: 700; margin: 0; font-variant-numeric: tabular-nums; }
.acoes { display: flex; gap: 12px; justify-content: center; }
button { font-size: 18px; padding: 10px 24px; border-radius: 8px; border: 0; background: #fff; color: #333; cursor: pointer; }
button:focus-visible { outline: 3px solid #ffd34d; outline-offset: 2px; }
`,
    'src/timer.js': `// Regras puras do timer (RF-001 a RF-003)
const FOCO_MIN = ${foco};
const PAUSA_MIN = ${pausa};

function novoEstado() {
  return { modo: 'foco', restante: FOCO_MIN * 60, rodando: false, ciclos: 0 };
}

function tick(e) {
  if (!e.rodando) return e;
  if (e.restante > 1) return { ...e, restante: e.restante - 1 };
  // acabou: troca de modo (CA2)
  if (e.modo === 'foco') return { ...e, modo: 'pausa', restante: PAUSA_MIN * 60, ciclos: e.ciclos + 1, trocou: true };
  return { ...e, modo: 'foco', restante: FOCO_MIN * 60, trocou: true };
}

function formatar(seg) {
  const m = Math.floor(seg / 60), s = seg % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}
`,
    'src/app.js': `let estado = novoEstado();
const $ = (s) => document.querySelector(s);

function beep() {
  ${som ? `try {
    const ctx = new AudioContext(); const o = ctx.createOscillator();
    o.connect(ctx.destination); o.frequency.value = 880; o.start(); o.stop(ctx.currentTime + 0.3);
  } catch (e) {}` : '// som desativado (decisão do clarify)'}
}

function render() {
  $('#tempo').textContent = formatar(estado.restante);
  $('#modo').textContent = estado.modo === 'foco' ? 'Foco' : 'Pausa';
  $('#iniciar').textContent = estado.rodando ? 'Pausar' : 'Iniciar';
  $('#ciclos').textContent = 'Ciclos concluídos: ' + estado.ciclos;
  document.body.classList.toggle('pausa', estado.modo === 'pausa');
  document.title = formatar(estado.restante) + ' · ' + $('#modo').textContent;
}

$('#iniciar').onclick = () => { estado = { ...estado, rodando: !estado.rodando }; render(); };
$('#reset').onclick = () => { estado = novoEstado(); render(); }; // CA3

setInterval(() => {
  estado = tick(estado);
  if (estado.trocou) { beep(); estado = { ...estado, trocou: false }; }
  render();
}, 1000);

render();
`,
    'tests/timer.test.js': `import { it, expect } from 'vitest';

it('CA1: começa em foco com ${foco} minutos', () => {
  expect(novoEstado().restante).toBe(${foco} * 60);
});

it('CA2: ao zerar o foco, entra em pausa e conta um ciclo', () => {
  const e = tick({ modo: 'foco', restante: 1, rodando: true, ciclos: 0 });
  expect(e.modo).toBe('pausa');
  expect(e.ciclos).toBe(1);
});
`,
  };
};

const gorjetaFiles = (answers: string[]): Record<string, string> => {
  const opcoes = (answers[0] ?? '10, 15, 20').match(/\d+/g)?.slice(0, 5) ?? ['10', '15', '20'];
  return {
    'index.html': `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <title>Divide a conta</title>
    <link rel="stylesheet" href="src/styles.css" />
  </head>
  <body>
    <main>
      <h1>Divide a conta</h1>
      <label>Valor da conta (R$)<input id="valor" inputmode="decimal" placeholder="0,00" /></label>
      <fieldset>
        <legend>Gorjeta</legend>
        ${opcoes.map((o, i) => `<label><input type="radio" name="gorjeta" value="${o}" ${i === 0 ? 'checked' : ''}/> ${o}%</label>`).join('\n        ')}
      </fieldset>
      <label>Pessoas<input id="pessoas" type="number" min="1" value="1" /></label>
      <p id="erro" role="alert"></p>
      <section aria-live="polite">
        <p>Gorjeta: <strong id="gorjeta">R$ 0,00</strong></p>
        <p>Total: <strong id="total">R$ 0,00</strong></p>
        <p class="destaque">Por pessoa: <strong id="porPessoa">R$ 0,00</strong></p>
      </section>
    </main>
    <script src="src/calculo.js"></script>
    <script src="src/app.js"></script>
  </body>
</html>
`,
    'src/styles.css': `body { font-family: system-ui, sans-serif; background: #eef7f1; margin: 0; }
main { max-width: 380px; margin: 40px auto; background: #fff; padding: 24px; border-radius: 14px; box-shadow: 0 4px 18px #0001; }
label { display: block; margin: 12px 0; }
input[type=number], #valor { display: block; width: 100%; box-sizing: border-box; padding: 10px; font-size: 18px; margin-top: 4px; border: 1px solid #b9cfc0; border-radius: 8px; }
fieldset { border: 1px solid #b9cfc0; border-radius: 8px; display: flex; gap: 12px; }
fieldset label { margin: 4px 0; }
.destaque { font-size: 22px; color: #11734b; }
#erro { color: #b3261e; min-height: 1em; }
`,
    'src/calculo.js': `// Regra pura (RF-001 a RF-003). Arredonda para centavos.
function calcular(valor, percentual, pessoas) {
  if (!(valor > 0)) return { erro: 'Informe um valor maior que zero.' };
  if (!(pessoas >= 1)) return { erro: 'Informe pelo menos 1 pessoa.' };
  const gorjeta = Math.round(valor * percentual) / 100;
  const total = Math.round((valor + gorjeta) * 100) / 100;
  const porPessoa = Math.ceil((total / pessoas) * 100) / 100; // arredonda para cima (clarify)
  return { gorjeta, total, porPessoa };
}

function brl(n) { return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }
`,
    'src/app.js': `const $ = (s) => document.querySelector(s);

function atualizar() {
  const valor = parseFloat($('#valor').value.replace(/\\./g, '').replace(',', '.'));
  const pct = parseFloat(document.querySelector('input[name=gorjeta]:checked').value);
  const pessoas = parseInt($('#pessoas').value, 10);
  const r = calcular(valor, pct, pessoas);
  $('#erro').textContent = $('#valor').value && r.erro ? r.erro : '';
  $('#gorjeta').textContent = brl(r.gorjeta || 0);
  $('#total').textContent = brl(r.total || 0);
  $('#porPessoa').textContent = brl(r.porPessoa || 0);
}

// CA3: recalcula a cada alteração, sem botão
document.querySelectorAll('input').forEach((i) => i.addEventListener('input', atualizar));
atualizar();
`,
    'tests/calculo.test.js': `import { it, expect } from 'vitest';

it('CA1: R$ 100 com 10% para 2 pessoas = R$ 55 cada', () => {
  expect(calcular(100, 10, 2)).toEqual({ gorjeta: 10, total: 110, porPessoa: 55 });
});

it('CA2: valor zero mostra erro', () => {
  expect(calcular(0, 10, 1).erro).toBeTruthy();
});
`,
  };
};

export const blueprints: Blueprint[] = [
  {
    id: 'tarefas',
    title: 'Lista de tarefas',
    emoji: '✅',
    pitch: 'O clássico: adicionar, concluir, filtrar e remover tarefas.',
    summary:
      'Uma lista de tarefas pessoal no navegador para quem quer organizar o dia sem criar conta. A pessoa adiciona tarefas, marca como concluídas, filtra e remove.',
    badPrompt: 'faz um app de tarefas',
    goodPrompt:
      'Quero uma lista de tarefas pessoal que roda só no navegador, sem login. Público: estudantes organizando o dia. ' +
      'Deve permitir adicionar tarefa (título de até 120 caracteres), marcar como concluída, filtrar (todas/abertas/concluídas) e remover. ' +
      'Mostrar contador de tarefas em aberto. Título vazio deve mostrar erro. Precisa ser acessível por teclado. ' +
      'Fora de escopo: datas, prioridades e sincronização entre dispositivos.',
    stories: [
      'US1 (P1): Como estudante, quero adicionar uma tarefa para não esquecer o que preciso fazer.',
      'US2 (P1): Como estudante, quero marcar uma tarefa como concluída para acompanhar meu progresso.',
      'US3 (P2): Como estudante, quero filtrar tarefas abertas e concluídas para focar no que falta.',
      'US4 (P3): Como estudante, quero remover uma tarefa que não faz mais sentido.',
    ],
    criteria: [
      'CA1: Dado o campo preenchido com "Estudar SDD", quando clico em Adicionar, então a tarefa aparece no topo da lista e o campo é limpo.',
      'CA2: Dado o campo vazio, quando clico em Adicionar, então vejo a mensagem "Digite um título para a tarefa." e nada é criado.',
      'CA3: Dada uma tarefa aberta, quando marco a caixa, então ela aparece riscada e o contador diminui.',
      'CA4: Dado o filtro "Abertas", então só tarefas não concluídas aparecem.',
    ],
    functional: [
      'RF-001: O sistema DEVE permitir criar tarefas com título de 1 a 120 caracteres.',
      'RF-002: O sistema DEVE permitir marcar/desmarcar tarefa como concluída.',
      'RF-003: O sistema DEVE oferecer filtros Todas, Abertas e Concluídas.',
      'RF-004: As tarefas DEVEM ser mantidas entre sessões. [PRECISA ESCLARECER: persistir ao recarregar a página?]',
      'RF-005: O sistema DEVE limitar a quantidade de tarefas. [PRECISA ESCLARECER: qual o limite?]',
    ],
    nonFunctional: [
      'RNF-001: Todas as ações devem responder em menos de 100 ms.',
      'RNF-002: Acessível por teclado, com foco visível (WCAG 2.1 AA).',
    ],
    edges: ['Título só com espaços.', 'Lista no limite máximo.', 'Recarregar a página no meio do uso.'],
    outOfScope: ['Datas e lembretes', 'Prioridades', 'Sincronização entre dispositivos', 'Login'],
    entities: ['Tarefa: identificador, título, concluída (sim/não).'],
    questions: [
      { q: 'As tarefas devem continuar salvas ao recarregar a página?', options: ['Sim, salvar no navegador (localStorage)', 'Não, só durante a sessão'], recommended: 0 },
      { q: 'Qual o limite de tarefas na lista?', options: ['50 tarefas', '100 tarefas', '500 tarefas'], recommended: 1 },
    ],
    stack: [
      { label: 'Linguagem', value: 'JavaScript (ES2022) sem build, para rodar direto no navegador' },
      { label: 'Interface', value: 'HTML + CSS + DOM nativo' },
      { label: 'Armazenamento', value: 'localStorage' },
      { label: 'Testes', value: 'Vitest para as regras puras (src/tarefas.js)' },
    ],
    decisions: [
      { decision: 'Framework de UI', choice: 'Nenhum (DOM nativo)', alternatives: 'React, Vue', why: 'Escopo pequeno; constituição prefere APIs nativas' },
      { decision: 'Separação', choice: 'Regras puras em tarefas.js', alternatives: 'Tudo em app.js', why: 'Permite testar os CAs sem DOM' },
    ],
    structure: 'index.html\nsrc/\n  styles.css\n  tarefas.js   # regras puras\n  app.js       # interface\ntests/\n  tarefas.test.js',
    phases: [
      { title: 'Fase 1: Setup', items: ['T001 Criar index.html e src/styles.css', 'T002 [P] Criar estrutura de pastas src/ e tests/'] },
      { title: 'Fase 2: Fundamentos', items: ['T003 Implementar criarTarefa, alternar, remover e filtrar em src/tarefas.js', 'T004 [P] Escrever testes CA1–CA3 em tests/tarefas.test.js'] },
      { title: 'Fase 3: US1 + US2 (MVP) 🎯', items: ['T005 [US1] Formulário de nova tarefa com mensagem de erro (CA1, CA2)', 'T006 [US2] Checkbox de concluir e contador (CA3)'], checkpoint: 'Adicionar e concluir funcionam de ponta a ponta.' },
      { title: 'Fase 4: US3 + US4', items: ['T007 [US3] Botões de filtro com aria-pressed (CA4)', 'T008 [US4] Botão remover'] },
      { title: 'Fase 5: Polimento', items: ['T009 [P] Persistência conforme clarify (RF-004)', 'T010 [P] Revisar foco visível e contraste'] },
    ],
    files: todoFiles,
  },
  {
    id: 'pomodoro',
    title: 'Timer Pomodoro',
    emoji: '🍅',
    pitch: 'Ciclos de foco e pausa com aviso sonoro.',
    summary:
      'Um timer Pomodoro para quem estuda ou trabalha em blocos de foco. Alterna automaticamente entre foco e pausa e conta os ciclos concluídos.',
    badPrompt: 'cria um pomodoro',
    goodPrompt:
      'Quero um timer Pomodoro no navegador para estudantes. Ele alterna entre foco e pausa automaticamente, ' +
      'mostra o tempo restante em mm:ss bem grande, tem botões Iniciar/Pausar e Zerar e conta quantos ciclos de foco foram concluídos. ' +
      'A cor da tela muda entre foco e pausa. O título da aba mostra o tempo. Fora de escopo: estatísticas e login.',
    stories: [
      'US1 (P1): Como estudante, quero iniciar um bloco de foco para estudar sem distração.',
      'US2 (P1): Como estudante, quero que a pausa comece sozinha quando o foco acabar.',
      'US3 (P2): Como estudante, quero ver quantos ciclos concluí.',
    ],
    criteria: [
      'CA1: Ao abrir, o timer mostra o tempo de foco configurado e o modo "Foco".',
      'CA2: Quando o foco chega a 00:00, o modo muda para "Pausa" e o contador de ciclos soma 1.',
      'CA3: Ao clicar em Zerar, o timer volta ao estado inicial.',
    ],
    functional: [
      'RF-001: O sistema DEVE contar o tempo de foco. [PRECISA ESCLARECER: quantos minutos de foco?]',
      'RF-002: O sistema DEVE iniciar a pausa automaticamente. [PRECISA ESCLARECER: quantos minutos de pausa?]',
      'RF-003: O sistema DEVE avisar a troca de modo. [PRECISA ESCLARECER: com som?]',
      'RF-004: O título da aba DEVE mostrar o tempo restante.',
    ],
    nonFunctional: ['RNF-001: Desvio máximo de 1 s por minuto.', 'RNF-002: Mudança de modo anunciada para leitores de tela (aria-live).'],
    edges: ['Aba em segundo plano.', 'Clicar Iniciar várias vezes.'],
    outOfScope: ['Estatísticas históricas', 'Pausa longa a cada 4 ciclos', 'Login'],
    entities: ['Sessão: modo (foco/pausa), segundos restantes, rodando, ciclos.'],
    questions: [
      { q: 'Quantos minutos dura o foco?', options: ['25 minutos (clássico)', '50 minutos'], recommended: 0 },
      { q: 'Quantos minutos dura a pausa?', options: ['5 minutos', '10 minutos'], recommended: 0 },
      { q: 'Tocar um som na troca de modo?', options: ['Sim, um bipe curto', 'Não, sem som'], recommended: 0 },
    ],
    stack: [
      { label: 'Linguagem', value: 'JavaScript (ES2022) sem build' },
      { label: 'Som', value: 'Web Audio API (nativo)' },
      { label: 'Testes', value: 'Vitest para src/timer.js' },
    ],
    decisions: [
      { decision: 'Relógio', choice: 'setInterval de 1 s + estado imutável', alternatives: 'requestAnimationFrame', why: 'Simples e suficiente para RNF-001' },
      { decision: 'Som', choice: 'Oscillator da Web Audio', alternatives: 'arquivo .mp3', why: 'Sem arquivo extra para baixar' },
    ],
    structure: 'index.html\nsrc/\n  styles.css\n  timer.js   # regras puras\n  app.js     # interface\ntests/\n  timer.test.js',
    phases: [
      { title: 'Fase 1: Setup', items: ['T001 Criar index.html e estilos'] },
      { title: 'Fase 2: Fundamentos', items: ['T002 Implementar novoEstado, tick e formatar em src/timer.js', 'T003 [P] Testes CA1 e CA2'] },
      { title: 'Fase 3: US1 + US2 (MVP) 🎯', items: ['T004 [US1] Botão Iniciar/Pausar', 'T005 [US2] Troca automática de modo e cor'], checkpoint: 'Um ciclo completo de foco → pausa funciona.' },
      { title: 'Fase 4: US3 + polimento', items: ['T006 [US3] Contador de ciclos', 'T007 [P] Som e título da aba', 'T008 [P] aria-live e foco visível'] },
    ],
    files: pomodoroFiles,
  },
  {
    id: 'gorjeta',
    title: 'Divide a conta',
    emoji: '🧾',
    pitch: 'Calcula gorjeta e divide o total entre pessoas.',
    summary:
      'Uma calculadora para dividir a conta do restaurante: informa o valor, escolhe a porcentagem de gorjeta e o número de pessoas, e vê quanto cada um paga.',
    badPrompt: 'calculadora de gorjeta',
    goodPrompt:
      'Quero uma calculadora para dividir a conta de restaurante entre amigos, em reais (R$). ' +
      'A pessoa informa o valor, escolhe a gorjeta entre opções fixas e o número de pessoas. ' +
      'O resultado (gorjeta, total e valor por pessoa) atualiza enquanto digita. Valor zero ou negativo mostra erro. ' +
      'Formato brasileiro (vírgula decimal). Fora de escopo: dividir itens individualmente.',
    stories: [
      'US1 (P1): Como cliente, quero saber quanto cada pessoa paga, incluindo a gorjeta.',
      'US2 (P2): Como cliente, quero escolher a porcentagem de gorjeta.',
    ],
    criteria: [
      'CA1: Dado R$ 100, gorjeta de 10% e 2 pessoas, então vejo gorjeta R$ 10,00, total R$ 110,00 e R$ 55,00 por pessoa.',
      'CA2: Dado valor 0, então vejo "Informe um valor maior que zero."',
      'CA3: Ao mudar qualquer campo, o resultado é recalculado sem clicar em botão.',
    ],
    functional: [
      'RF-001: O sistema DEVE oferecer opções de gorjeta. [PRECISA ESCLARECER: quais porcentagens?]',
      'RF-002: O sistema DEVE dividir o total pelo número de pessoas (mínimo 1).',
      'RF-003: O sistema DEVE arredondar o valor por pessoa. [PRECISA ESCLARECER: para cima ou para o mais próximo?]',
    ],
    nonFunctional: ['RNF-001: Valores no formato monetário brasileiro.', 'RNF-002: Resultado anunciado com aria-live.'],
    edges: ['Valor com vírgula e ponto (1.234,56).', 'Número de pessoas vazio.'],
    outOfScope: ['Divisão por item', 'Outras moedas'],
    entities: ['Conta: valor, percentual de gorjeta, pessoas.'],
    questions: [
      { q: 'Quais porcentagens de gorjeta oferecer?', options: ['10, 15 e 20%', 'Só 10%', '0, 10 e 12%'], recommended: 0 },
      { q: 'Como arredondar o valor por pessoa?', options: ['Para cima, no centavo (ninguém paga a menos)', 'Para o centavo mais próximo'], recommended: 0 },
    ],
    stack: [
      { label: 'Linguagem', value: 'JavaScript (ES2022) sem build' },
      { label: 'Formatação', value: 'Intl.NumberFormat pt-BR' },
      { label: 'Testes', value: 'Vitest para src/calculo.js' },
    ],
    decisions: [{ decision: 'Moeda', choice: 'toLocaleString pt-BR', alternatives: 'biblioteca de moeda', why: 'Nativo e suficiente' }],
    structure: 'index.html\nsrc/\n  styles.css\n  calculo.js  # regra pura\n  app.js\ntests/\n  calculo.test.js',
    phases: [
      { title: 'Fase 1: Setup', items: ['T001 Criar index.html e estilos'] },
      { title: 'Fase 2: Fundamentos', items: ['T002 Implementar calcular() e brl() em src/calculo.js', 'T003 [P] Testes CA1 e CA2'] },
      { title: 'Fase 3: US1 + US2 (MVP) 🎯', items: ['T004 [US1] Campos e cálculo ao digitar (CA3)', 'T005 [US2] Opções de gorjeta conforme clarify'], checkpoint: 'Cálculo correto para o exemplo do CA1.' },
      { title: 'Fase 4: Polimento', items: ['T006 [P] Mensagens de erro e aria-live'] },
    ],
    files: gorjetaFiles,
  },
];

/** Blueprint genérico para qualquer ideia digitada no chat (modo simulado). */
export function genericBlueprint(description: string): Blueprint {
  const clean = description.trim().replace(/\s+/g, ' ');
  const title = titleFrom(clean);
  return {
    id: 'generico',
    title,
    emoji: '💡',
    pitch: clean,
    summary: clean.charAt(0).toUpperCase() + clean.slice(1) + (clean.endsWith('.') ? '' : '.'),
    goodPrompt: clean,
    badPrompt: clean,
    stories: [
      `US1 (P1): Como usuário, quero ${lowerFirst(clean)} para resolver meu problema principal.`,
      'US2 (P2): Como usuário, quero ver mensagens claras quando algo der errado.',
    ],
    criteria: [
      'CA1: Dado que abro a aplicação, quando realizo a ação principal, então vejo o resultado esperado na tela.',
      'CA2: Dada uma entrada inválida, quando confirmo, então vejo uma mensagem de erro explicando o que corrigir.',
    ],
    functional: [
      `RF-001: O sistema DEVE permitir: ${lowerFirst(clean)}.`,
      'RF-002: O sistema DEVE validar as entradas do usuário.',
      'RF-003: Os dados DEVEM ser mantidos. [PRECISA ESCLARECER: salvar entre sessões?]',
      'RF-004: Quem usa o sistema? [PRECISA ESCLARECER: público-alvo e se precisa de login]',
    ],
    nonFunctional: ['RNF-001: Ações respondem em menos de 200 ms.', 'RNF-002: Acessível por teclado (WCAG 2.1 AA).'],
    edges: ['Entrada vazia.', 'Sem conexão de rede.'],
    outOfScope: ['[liste aqui o que NÃO será feito agora]'],
    entities: ['[Entidade principal]: [atributos-chave]'],
    questions: [
      { q: 'Os dados precisam ficar salvos entre sessões?', options: ['Sim, no navegador (localStorage)', 'Não, só na sessão'], recommended: 0 },
      { q: 'Quem usa e precisa de login?', options: ['Uso pessoal, sem login', 'Vários usuários, com login'], recommended: 0 },
    ],
    stack: [
      { label: 'Linguagem', value: 'JavaScript (ES2022)' },
      { label: 'Interface', value: 'HTML + CSS + DOM nativo' },
      { label: 'Testes', value: 'Vitest' },
    ],
    decisions: [{ decision: 'Framework', choice: 'Nenhum no MVP', alternatives: 'React', why: 'Começar simples; reavaliar após US1' }],
    structure: 'index.html\nsrc/\n  regras.js\n  app.js\ntests/\n  regras.test.js',
    phases: [
      { title: 'Fase 1: Setup', items: ['T001 Criar index.html e estrutura src/ e tests/'] },
      { title: 'Fase 2: Fundamentos', items: ['T002 Criar regras puras em src/regras.js', 'T003 [P] Testes para CA1 e CA2'] },
      { title: 'Fase 3: US1 (MVP) 🎯', items: ['T004 [US1] Implementar fluxo principal (CA1)', 'T005 [US2] Mensagens de erro (CA2)'], checkpoint: 'Fluxo principal demonstrável.' },
    ],
    files: () => ({
      'index.html': `<!doctype html>
<html lang="pt-BR">
  <head><meta charset="UTF-8" /><title>${title}</title><link rel="stylesheet" href="src/styles.css" /></head>
  <body>
    <main>
      <h1>${title}</h1>
      <p>${clean}</p>
      <p class="aviso">Esqueleto gerado pelo copiloto simulado. Conecte um modelo local em Configurações do copiloto para gerar o código completo.</p>
      <form id="form"><input id="entrada" placeholder="Digite algo" /><button>Executar</button></form>
      <p id="saida" aria-live="polite"></p>
    </main>
    <script src="src/regras.js"></script>
    <script src="src/app.js"></script>
  </body>
</html>
`,
      'src/styles.css': `body{font-family:system-ui,sans-serif;max-width:560px;margin:40px auto;padding:0 16px}.aviso{background:#fff6d6;padding:8px;border-radius:6px}`,
      'src/regras.js': `// RF-002: validar entradas
function processar(entrada) {
  if (!entrada || !entrada.trim()) return { erro: 'Preencha o campo.' }; // CA2
  return { resultado: 'Você digitou: ' + entrada.trim() };            // CA1 (substituir pela regra real)
}
`,
      'src/app.js': `document.getElementById('form').onsubmit = (e) => {
  e.preventDefault();
  const r = processar(document.getElementById('entrada').value);
  document.getElementById('saida').textContent = r.erro || r.resultado;
};
`,
      'tests/regras.test.js': `import { it, expect } from 'vitest';
it('CA2: entrada vazia gera erro', () => { expect(processar('').erro).toBeTruthy(); });
`,
    }),
  };
}

function titleFrom(s: string) {
  const words = s
    .replace(/^(quero|criar|crie|fazer|faça|faz|um|uma|app|aplicativo|de|para)\s+/gi, '')
    .split(' ')
    .slice(0, 5)
    .join(' ');
  const t = words.replace(/[.,;:!?]+$/, '');
  return t.charAt(0).toUpperCase() + t.slice(1) || 'Nova funcionalidade';
}

function lowerFirst(s: string) {
  const t = s.replace(/[.]+$/, '');
  return t.charAt(0).toLowerCase() + t.slice(1);
}
