import { type ReactNode, useCallback, useMemo, useState } from 'react';
import { CHAPTERS, type Question } from '../data/types';
import { ALL_QUESTIONS, questionsOfChapter } from '../data/questions';
import { type Response, isCorrect } from '../exam/grading';
import { QuestionSheet, defaultResponse } from '../components/QuestionSheet';
import { AmpelDot, AmpelBar } from '../components/Ampel';
import { Mascot } from '../components/Mascot';
import { shuffleAllAnswers, shuffleSession } from '../exam/shuffle';
import { navigate } from '../router';
import { useProgress } from '../state/ProgressContext';
import { ampelOf, countAmpel, trainingQueue } from '../state/progress';

/**
 * Lernmodus nach Themen (Konzept 1.2): Fragen in beliebiger Reihenfolge, Erklärung sofort nach dem Antworten.
 */
export function LearnMode({ chapter }: { chapter: number }) {
  const info = CHAPTERS.find((c) => c.nr === chapter);
  const questions = useMemo(() => questionsOfChapter(chapter), [chapter]);
  if (!info || questions.length === 0) return <NotFound text="Kapitel nicht gefunden." />;
  return (
    <QuestionSession
      title={`Kapitel ${chapter}: ${info.title}`}
      modeLabel="Lernmodus"
      questions={questions}
      back={{ label: '← Kapitelwahl', path: '/lernen' }}
      allowShuffle
    />
  );
}

/**
 * Fehlertraining (Konzept 1.2): nur rote und gelbe Fragen, Leitner-System mit drei Fächern.
 * Die Liste wird beim Start festgelegt; was grün wird, fällt beim nächsten Start heraus.
 */
export function ErrorTraining() {
  const { progress } = useProgress();
  // Liste beim Start festhalten (sonst verschwinden Fragen mitten im Durchgang)
  const [queue] = useState(() => trainingQueue(progress, ALL_QUESTIONS.map((q) => q.id)));
  const questions = useMemo(() => queue.map((id) => ALL_QUESTIONS.find((q) => q.id === id)!), [queue]);
  if (questions.length === 0) {
    return (
      <NotFound
        text="Keine roten oder gelben Fragen – nichts zu wiederholen. Beantworte zuerst Fragen im Lernmodus oder in der Prüfung."
      />
    );
  }
  return (
    <QuestionSession
      title="Fehlertraining"
      modeLabel="Fach 1 (rot) zuerst, dann Fach 2 (gelb)"
      questions={questions}
      back={{ label: '← Start', path: '/' }}
      footer={<p className="hint-light">Zweimal in Folge richtig → grün → die Frage verlässt das Fehlertraining.</p>}
    />
  );
}

function NotFound({ text }: { text: string }) {
  return (
    <div className="page">
      <header className="page-header">
        <button type="button" className="link-btn" onClick={() => navigate('/')}>
          ← Start
        </button>
      </header>
      <p className="sheet">{text}</p>
    </div>
  );
}

interface SessionProps {
  title: string;
  modeLabel: string;
  questions: Question[];
  back: { label: string; path: string };
  allowShuffle?: boolean;
  footer?: ReactNode;
}

function QuestionSession({ title, modeLabel, questions: base, back, allowShuffle, footer }: SessionProps) {
  const { progress, answer } = useProgress();
  // Bei jeder Abfrage neu mischen: Antworten immer, die Fragen im Lernmodus auch
  const prepare = (mix: boolean) => (mix ? shuffleSession(base, Math.random) : shuffleAllAnswers(base, Math.random));
  const [order, setOrder] = useState<Question[]>(() => prepare(!!allowShuffle));
  const [index, setIndex] = useState(0);
  const [responses, setResponses] = useState<Record<string, Response>>({});
  const [submitted, setSubmitted] = useState<Record<string, boolean>>({});
  const [finished, setFinished] = useState(false);

  const q = order[index];
  const results = order.map((x) => (submitted[x.id] ? isCorrect(x, responses[x.id] ?? defaultResponse(x)) : null));
  const answered = results.filter((x) => x !== null).length;
  const right = results.filter((x) => x === true).length;
  const errorPoints = order.reduce((sum, x, i) => sum + (results[i] === false ? x.points : 0), 0);
  const ampel = countAmpel(progress, order.map((x) => x.id));

  const onResponse = useCallback((r: Response) => q && setResponses((s) => ({ ...s, [q.id]: r })), [q]);
  const onSubmit = useCallback(() => {
    if (!q || submitted[q.id]) return;
    const r = responses[q.id] ?? defaultResponse(q);
    setResponses((s) => ({ ...s, [q.id]: r }));
    setSubmitted((s) => ({ ...s, [q.id]: true }));
    answer(q.id, isCorrect(q, r));
  }, [q, responses, submitted, answer]);
  const onNext = useCallback(() => {
    const nextOpen = order.findIndex((x, i) => i > index && !submitted[x.id]);
    if (nextOpen >= 0) setIndex(nextOpen);
    else if (index < order.length - 1) setIndex(index + 1);
    else setFinished(true);
    window.scrollTo(0, 0);
  }, [order, index, submitted]);

  const restart = (mix: boolean) => {
    setOrder(prepare(mix));
    setIndex(0);
    setResponses({});
    setSubmitted({});
    setFinished(false);
  };

  return (
    <div className="page">
      <header className="page-header row">
        <div>
          <button type="button" className="link-btn" onClick={() => navigate(back.path)}>
            {back.label}
          </button>
          <h1>{title}</h1>
          <p className="subtitle">
            {modeLabel} · {answered}/{order.length} beantwortet · {right} richtig · {errorPoints} Fehlerpunkte
          </p>
        </div>
        {allowShuffle && (
          <button type="button" className="btn ghost" onClick={() => restart(true)}>
            Neu mischen
          </button>
        )}
      </header>

      <div className="session-ampel">
        <AmpelBar counts={ampel} />
      </div>

      <nav className="q-nav" aria-label="Fragen">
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
            <AmpelDot ampel={ampelOf(progress.questions[x.id])} />
          </button>
        ))}
      </nav>

      {finished ? (
        <section className="sheet summary">
          <h2>Durchgang beendet</h2>
          <Mascot mood={right === order.length ? 'happy' : right * 10 >= order.length * 7 ? 'neutral' : 'sad'}>
            {right} von {order.length} Fragen richtig, {errorPoints} Fehlerpunkte.{' '}
            {right === order.length
              ? 'Alles richtig – sauber gespielt!'
              : right * 10 >= order.length * 7
                ? 'Gut! Die roten Fragen holst du dir im Fehlertraining.'
                : 'Kein Problem – lies die Erklärungen noch einmal und probier es gemischt.'}
          </Mascot>
          <div className="exam-actions">
            <button type="button" className="btn primary" onClick={() => restart(!!allowShuffle)}>
              {allowShuffle ? 'Neu gemischt wiederholen' : 'Nochmal von vorn'}
            </button>
            <button type="button" className="btn" onClick={() => navigate(back.path)}>
              Zurück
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
      {footer}
    </div>
  );
}
