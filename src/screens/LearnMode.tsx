import { useCallback, useMemo, useState } from 'react';
import { CHAPTERS, type Question } from '../data/types';
import { questionsOfChapter } from '../data/questions';
import { type Response, isCorrect } from '../exam/grading';
import { QuestionSheet, defaultResponse } from '../components/QuestionSheet';
import { createRng, shuffle } from '../engine/cards';
import { navigate } from '../router';

/**
 * Lernmodus nach Themen (Konzept 1.2): Fragen in beliebiger Reihenfolge, Erklärung sofort nach dem Antworten.
 * Der Lernstand wird ab Phase 3 gespeichert; hier zählt nur die laufende Sitzung.
 */
export function LearnMode({ chapter }: { chapter: number }) {
  const info = CHAPTERS.find((c) => c.nr === chapter);
  const base = useMemo(() => questionsOfChapter(chapter), [chapter]);
  const [order, setOrder] = useState<Question[]>(base);
  const [index, setIndex] = useState(0);
  const [responses, setResponses] = useState<Record<string, Response>>({});
  const [submitted, setSubmitted] = useState<Record<string, boolean>>({});
  const [finished, setFinished] = useState(false);

  const q = order[index];
  const results = order.map((x) => (submitted[x.id] ? isCorrect(x, responses[x.id] ?? defaultResponse(x)) : null));
  const answered = results.filter((x) => x !== null).length;
  const right = results.filter((x) => x === true).length;
  const errorPoints = order.reduce((sum, x, i) => sum + (results[i] === false ? x.points : 0), 0);

  const onResponse = useCallback((r: Response) => q && setResponses((s) => ({ ...s, [q.id]: r })), [q]);
  const onSubmit = useCallback(() => {
    if (!q) return;
    setResponses((s) => (s[q.id] ? s : { ...s, [q.id]: defaultResponse(q) }));
    setSubmitted((s) => ({ ...s, [q.id]: true }));
  }, [q]);
  const onNext = useCallback(() => {
    const nextOpen = order.findIndex((x, i) => i > index && !submitted[x.id]);
    if (nextOpen >= 0) setIndex(nextOpen);
    else if (index < order.length - 1) setIndex(index + 1);
    else setFinished(true);
  }, [order, index, submitted]);

  const restart = (mix: boolean) => {
    setOrder(mix ? shuffle(base, createRng(Date.now())) : base);
    setIndex(0);
    setResponses({});
    setSubmitted({});
    setFinished(false);
  };

  if (!info || base.length === 0) {
    return (
      <div className="page">
        <p className="sheet">Kapitel nicht gefunden.</p>
      </div>
    );
  }

  return (
    <div className="page">
      <header className="page-header row">
        <div>
          <button type="button" className="link-btn" onClick={() => navigate('/lernen')}>
            ← Kapitelwahl
          </button>
          <h1>
            Kapitel {chapter}: {info.title}
          </h1>
          <p className="subtitle">
            Lernmodus · {answered}/{order.length} beantwortet · {right} richtig · {errorPoints} Fehlerpunkte
          </p>
        </div>
        <button type="button" className="btn ghost" onClick={() => restart(true)}>
          Neu mischen
        </button>
      </header>

      <nav className="q-nav" aria-label="Fragen dieses Kapitels">
        {order.map((x, i) => (
          <button
            key={x.id}
            type="button"
            className={`q-pill ${i === index && !finished ? 'is-current' : ''} ${results[i] === true ? 'ok' : results[i] === false ? 'bad' : ''}`}
            aria-current={i === index && !finished ? 'step' : undefined}
            aria-label={`Frage ${i + 1}${results[i] === true ? ', richtig' : results[i] === false ? ', falsch' : ''}`}
            onClick={() => {
              setIndex(i);
              setFinished(false);
            }}
          >
            {i + 1}
          </button>
        ))}
      </nav>

      {finished ? (
        <section className="sheet summary">
          <h2>Kapitel durchgearbeitet</h2>
          <p>
            {right} von {order.length} Fragen richtig, {errorPoints} Fehlerpunkte.
          </p>
          <div className="exam-actions">
            <button type="button" className="btn primary" onClick={() => restart(false)}>
              Nochmal von vorn
            </button>
            <button type="button" className="btn" onClick={() => restart(true)}>
              Gemischt wiederholen
            </button>
            <button type="button" className="btn" onClick={() => navigate('/lernen')}>
              Zur Kapitelwahl
            </button>
          </div>
        </section>
      ) : (
        <QuestionSheet
          key={q.id}
          question={q}
          position={`Frage ${index + 1} von ${order.length}`}
          response={responses[q.id]}
          onResponse={onResponse}
          submitted={!!submitted[q.id]}
          onSubmit={onSubmit}
          onNext={onNext}
        />
      )}
    </div>
  );
}
