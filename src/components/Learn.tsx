import { useEffect, useState } from 'react';
import { useStore } from '../state/store';
import { modules, type Module } from '../content/modules';
import { Markdown, prefillChat } from '../lib/Markdown';

export default function LearnPage({ moduleId }: { moduleId: string }) {
  const mod = modules.find((m) => m.id === moduleId) ?? modules[0];
  const s = useStore();
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    setIdx(0);
  }, [mod.id]);
  const isQuiz = idx === mod.lessons.length;
  const lesson = mod.lessons[idx];
  const modIdx = modules.indexOf(mod);

  const tryIt = (t: { cmd: string; where?: string }) => {
    if (t.where === 'open') s.openFile(t.cmd);
    else if (t.where === 'tab') s.openFile(t.cmd);
    else prefillChat(t.cmd);
  };

  const next = () => {
    if (lesson) s.completeLesson(lesson.id);
    setIdx(idx + 1);
    document.querySelector('.editor-content .page')?.scrollTo(0, 0);
  };

  return (
    <div className="page">
      <div className="page-narrow">
        <div className="muted" style={{ fontSize: 12 }}>
          Aprender SDD · Módulo {modIdx + 1} de {modules.length}
        </div>
        <h1 style={{ margin: '4px 0' }}>
          {mod.icon} {mod.title.replace(/^\d+\.\s*/, '')}
        </h1>
        <p className="muted">{mod.summary}</p>
        <div className="lesson-nav">
          {mod.lessons.map((l, i) => (
            <button key={l.id} className={(i === idx ? 'active ' : '') + (s.completedLessons.includes(l.id) ? 'done' : '')} onClick={() => setIdx(i)}>
              {l.title}
            </button>
          ))}
          <button className={isQuiz ? 'active' : s.quizScores[mod.id] !== undefined ? 'done' : ''} onClick={() => setIdx(mod.lessons.length)}>
            📝 Quiz{s.quizScores[mod.id] !== undefined ? ` (${s.quizScores[mod.id]}%)` : ''}
          </button>
        </div>

        {!isQuiz && lesson && (
          <>
            <Markdown text={lesson.body} />
            {lesson.tryIt && (
              <div className="try-box">
                <b>🧪 Pratique agora</b>
                <div className="row" style={{ marginTop: 8 }}>
                  {lesson.tryIt.map((t) => (
                    <button key={t.label} className="btn secondary small" onClick={() => tryIt(t)}>
                      {t.where === 'open' ? '📄 ' : t.where === 'tab' ? '↗ ' : '💬 '}
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="row" style={{ justifyContent: 'space-between', marginTop: 24 }}>
              <button className="btn secondary" disabled={idx === 0} onClick={() => setIdx(idx - 1)}>
                ← Anterior
              </button>
              <button className="btn" onClick={next}>
                {idx === mod.lessons.length - 1 ? 'Concluir e ir para o quiz →' : 'Concluir lição →'}
              </button>
            </div>
          </>
        )}
        {isQuiz && <Quiz mod={mod} onNext={() => modules[modIdx + 1] ? s.openFile(`learn://${modules[modIdx + 1].id}`) : s.openFile('wizard://')} isLast={modIdx === modules.length - 1} />}
      </div>
    </div>
  );
}

function Quiz({ mod, onNext, isLast }: { mod: Module; onNext: () => void; isLast: boolean }) {
  const setScore = useStore((s) => s.setQuizScore);
  const [answers, setAnswers] = useState<(number | null)[]>(() => mod.quiz.map(() => null));
  useEffect(() => {
    setAnswers(mod.quiz.map(() => null));
  }, [mod.id]);
  const done = answers.every((a) => a !== null);
  const right = answers.filter((a, i) => a === mod.quiz[i].answer).length;
  const pct = Math.round((right / mod.quiz.length) * 100);
  useEffect(() => {
    if (done) setScore(mod.id, pct);
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      <h2>📝 Quiz: {mod.title.replace(/^\d+\.\s*/, '')}</h2>
      {mod.quiz.map((q, i) => (
        <div key={i} className="quiz-q">
          <b>
            {i + 1}. {q.q}
          </b>
          {q.options.map((o, k) => {
            const chosen = answers[i] === k;
            const cls = answers[i] === null ? '' : k === q.answer ? ' right' : chosen ? ' wrong' : '';
            return (
              <button
                key={k}
                className={'quiz-opt' + cls}
                disabled={answers[i] !== null}
                onClick={() => setAnswers((a) => a.map((v, j) => (j === i ? k : v)))}
              >
                {String.fromCharCode(65 + k)}) {o}
              </button>
            );
          })}
          {answers[i] !== null && (
            <div className="explain">
              {answers[i] === q.answer ? '✅ Correto. ' : '❌ Não exatamente. '}
              {q.explain}
            </div>
          )}
        </div>
      ))}
      {done && (
        <div className="card" style={{ marginTop: 20 }}>
          <h3>
            Resultado: {right}/{mod.quiz.length} ({pct}%) {pct >= 70 ? '🎉' : '📚'}
          </h3>
          <p>{pct >= 70 ? 'Muito bem! Você pode seguir.' : 'Vale revisar as lições e tentar de novo.'}</p>
          <div className="row">
            <button className="btn secondary" onClick={() => setAnswers(mod.quiz.map(() => null))}>
              Refazer quiz
            </button>
            <button className="btn" onClick={onNext}>
              {isLast ? '🚀 Ir para o projeto final' : 'Próximo módulo →'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
