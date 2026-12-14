import { useCallback, useEffect, useState } from 'react';
import type { Question } from '../data/types';
import { ALL_QUESTIONS } from '../data/questions';
import type { Response } from '../exam/grading';
import { type ExamResult, type ExamRules, MAX_ERROR_POINTS, SIMULATION_RULES, evaluateExam, selectExamQuestions } from '../exam/exam';
import { QuestionSheet } from '../components/QuestionSheet';
import { createRng } from '../engine/cards';
import { shuffleSession } from '../exam/shuffle';
import { navigate } from '../router';
import { useProgress } from '../state/ProgressContext';
import { recordAnswer, recordExam } from '../state/progress';
import { computeBadges, newBadges } from '../state/badges';
import { BadgeShelf } from '../components/BadgeShelf';
import { Mascot } from '../components/Mascot';

/**
 * Prüfungssimulation (Konzept 1.2): 30 Fragen (20 Grundstoff, 10 Klasse T), keine Zwischenauflösung,
 * Überspringen und Markieren möglich, Abgabe am Ende. Bestanden bei höchstens 10 Fehlerpunkten
 * und weniger als zwei Showdown-Fehlern.
 */
const STRICT_MINUTES = 30;

type Phase =
  | { kind: 'intro' }
  | { kind: 'running'; questions: Question[]; deadline: number | null }
  | { kind: 'result'; result: ExamResult; newBadgeIds: string[] };

export function ExamScreen() {
  const [phase, setPhase] = useState<Phase>({ kind: 'intro' });
  const { progress, answerMany, addExam } = useProgress();

  const start = (strict: boolean) => {
    const rng = createRng(Date.now());
    const selected = selectExamQuestions(ALL_QUESTIONS, progress, rng);
    // Grundstoff vor Klasse T, innerhalb gemischt; Antworten gemischt
    const questions = [
      ...shuffleSession(selected.filter((q) => q.stoff === 'grund'), rng),
      ...shuffleSession(selected.filter((q) => q.stoff !== 'grund'), rng),
    ];
    setPhase({ kind: 'running', questions, deadline: strict ? Date.now() + STRICT_MINUTES * 60_000 : null });
    window.scrollTo(0, 0);
  };

  const finish = useCallback(
    (questions: Question[], responses: Record<string, Response>) => {
      const result = evaluateExam(questions, responses);
      // Neu verdiente Abzeichen: Stand vorher gegen Stand nachher (gleiche reinen Funktionen wie der Kontext)
      let after = progress;
      for (const o of result.outcomes) after = recordAnswer(after, o.question.id, o.correct);
      after = recordExam(after, {
        date: Date.now(),
        errorPoints: result.errorPoints,
        showdownErrors: result.showdownErrors,
        passed: result.passed,
        questionCount: questions.length,
      });
      const newBadgeIds = newBadges(progress, after, ALL_QUESTIONS).map((b) => b.id);
      answerMany(result.outcomes.map((o) => ({ id: o.question.id, correct: o.correct })));
      addExam({
        date: Date.now(),
        errorPoints: result.errorPoints,
        showdownErrors: result.showdownErrors,
        passed: result.passed,
        questionCount: questions.length,
      });
      setPhase({ kind: 'result', result, newBadgeIds });
      window.scrollTo(0, 0);
    },
    [answerMany, addExam, progress],
  );

  if (phase.kind === 'intro') return <ExamIntro onStart={start} />;
  if (phase.kind === 'running') return <ExamRunning questions={phase.questions} deadline={phase.deadline} onFinish={finish} />;
  return (
    <ExamResultView
      result={phase.result}
      newBadgeIds={phase.newBadgeIds}
      rules={SIMULATION_RULES}
      onRestart={() => setPhase({ kind: 'intro' })}
    />
  );
}

function ExamIntro({ onStart }: { onStart: (strict: boolean) => void }) {
  const [strict, setStrict] = useState(false);
  const { progress } = useProgress();
  const last = progress.exams.slice(-5).reverse();
  return (
    <div className="page">
      <header className="page-header">
        <button type="button" className="link-btn" onClick={() => navigate('/')}>
          ← Start
        </button>
        <h1>Prüfungssimulation</h1>
        <p className="subtitle">30 Fragen · 20 Grundstoff · 10 Klasse T</p>
      </header>
      <section className="sheet rules">
        <h2>So läuft die Prüfung</h2>
        <ul>
          <li>Du siehst die Auflösung erst nach der Abgabe des ganzen Bogens.</li>
          <li>Fragen kannst du überspringen und markieren und später zurückkehren.</li>
          <li>
            <strong>Bestanden</strong> bei höchstens {MAX_ERROR_POINTS} Fehlerpunkten <strong>und</strong> weniger als zwei
            Showdown-Fehlern.
          </li>
          <li>Ein Showdown-Fehler ist eine falsch beantwortete Frage zu Handwertigkeit, Showdown oder zwingenden Setzregeln.</li>
          <li>Unbeantwortete Fragen zählen als falsch.</li>
          <li>Bevorzugt kommen Fragen, die du noch nicht sicher (grün) beherrschst.</li>
        </ul>
        <label className="strict">
          <input type="checkbox" checked={strict} onChange={(e) => setStrict(e.target.checked)} /> Prüfungsmodus streng:{' '}
          {STRICT_MINUTES} Minuten Zeit, danach wird automatisch abgegeben
        </label>
        <div className="exam-actions">
          <button type="button" className="btn primary" onClick={() => onStart(strict)} autoFocus>
            Prüfung starten
          </button>
        </div>
      </section>
      {last.length > 0 && (
        <section className="sheet">
          <h2>Letzte Prüfungen</h2>
          <ul className="exam-history">
            {last.map((e, i) => (
              <li key={i} className={e.passed ? 'ok' : 'bad'}>
                <span>{new Date(e.date).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })}</span>
                <strong>{e.passed ? 'bestanden' : 'nicht bestanden'}</strong>
                <span>
                  {e.errorPoints} Fehlerpunkte · {e.showdownErrors} Showdown-Fehler
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export function ExamRunning({
  questions,
  deadline,
  onFinish,
  title = 'Prüfungssimulation',
  stageOf,
}: {
  questions: Question[];
  deadline: number | null;
  title?: string;
  /** Optionaler Abschnittsname je Frage (Final-Table-Prüfung: Turnierphase). */
  stageOf?: (index: number) => string | undefined;
  onFinish: (q: Question[], r: Record<string, Response>) => void;
}) {
  const [index, setIndex] = useState(0);
  const [responses, setResponses] = useState<Record<string, Response>>({});
  const [marked, setMarked] = useState<Set<string>>(new Set());
  const [confirming, setConfirming] = useState(false);
  const [now, setNow] = useState(Date.now());

  const q = questions[index];
  const isAnswered = (x: Question) => {
    const r = responses[x.id];
    if (!r) return false;
    if (r.kind === 'choice') return r.selected.length > 0;
    if (r.kind === 'number') return r.value !== null;
    return true;
  };
  const unanswered = questions.filter((x) => !isAnswered(x)).length;

  // Zeitlimit im strengen Modus
  useEffect(() => {
    if (deadline === null) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [deadline]);
  const remaining = deadline === null ? null : Math.max(0, deadline - now);
  useEffect(() => {
    if (remaining === 0) onFinish(questions, responses);
  }, [remaining, onFinish, questions, responses]);

  const go = useCallback(
    (i: number) => {
      setIndex(Math.max(0, Math.min(questions.length - 1, i)));
      setConfirming(false);
      window.scrollTo(0, 0);
    },
    [questions.length],
  );
  const onResponse = useCallback((r: Response) => setResponses((s) => ({ ...s, [q.id]: r })), [q]);
  const onNext = useCallback(() => {
    if (index < questions.length - 1) go(index + 1);
    else setConfirming(true);
  }, [index, questions.length, go]);
  const toggleMark = () =>
    setMarked((m) => {
      const n = new Set(m);
      if (n.has(q.id)) n.delete(q.id);
      else n.add(q.id);
      return n;
    });

  const mm = remaining === null ? '' : `${Math.floor(remaining / 60000)}:${String(Math.floor((remaining % 60000) / 1000)).padStart(2, '0')}`;

  return (
    <div className="page">
      <header className="page-header row">
        <div>
          <h1>{title}</h1>
          <p className="subtitle">
            {questions.length - unanswered}/{questions.length} beantwortet · {marked.size} markiert
            {remaining !== null && <> · Restzeit {mm}</>}
          </p>
        </div>
        <button type="button" className="btn ghost" onClick={() => setConfirming(true)}>
          Bogen abgeben
        </button>
      </header>

      <nav className="q-nav" aria-label="Fragen der Prüfung">
        {questions.map((x, i) => (
          <button
            key={x.id}
            type="button"
            className={`q-pill exam ${i === index ? 'is-current' : ''} ${isAnswered(x) ? 'answered' : ''} ${marked.has(x.id) ? 'marked' : ''}`}
            aria-current={i === index ? 'step' : undefined}
            aria-label={`Frage ${i + 1}${isAnswered(x) ? ', beantwortet' : ', offen'}${marked.has(x.id) ? ', markiert' : ''}`}
            onClick={() => go(i)}
          >
            {i + 1}
            {x.stoff === 'klasseT' && <span className="pill-t">T</span>}
          </button>
        ))}
      </nav>

      {confirming && (
        <section className="sheet confirm" role="alertdialog" aria-labelledby="confirm-title">
          <h2 id="confirm-title">Bogen abgeben?</h2>
          {unanswered > 0 ? (
            <p>
              <strong>{unanswered === 1 ? 'Eine Frage ist noch unbeantwortet' : `${unanswered} Fragen sind noch unbeantwortet`}</strong> – {unanswered === 1 ? 'sie zählt' : 'sie zählen'} als falsch.
            </p>
          ) : (
            <p>Alle Fragen sind beantwortet.</p>
          )}
          {marked.size > 0 && <p>{marked.size === 1 ? 'Eine Frage hast du markiert.' : `${marked.size} Fragen hast du markiert.`}</p>}
          <div className="exam-actions">
            <button type="button" className="btn primary" onClick={() => onFinish(questions, responses)} autoFocus>
              Jetzt abgeben
            </button>
            <button type="button" className="btn" onClick={() => setConfirming(false)}>
              Weiter bearbeiten
            </button>
            {unanswered > 0 && (
              <button type="button" className="btn" onClick={() => go(questions.findIndex((x) => !isAnswered(x)))}>
                Zur ersten offenen Frage
              </button>
            )}
          </div>
        </section>
      )}

      <QuestionSheet
        key={q.id}
        question={q}
        position={`Frage ${index + 1} von ${questions.length}${stageOf?.(index) ? ` · ${stageOf(index)}` : ''}`}
        response={responses[q.id]}
        onResponse={onResponse}
        submitted={false}
        onSubmit={() => {}}
        onNext={onNext}
        examActions={
          <>
            <button type="button" className="btn" disabled={index === 0} onClick={() => go(index - 1)}>
              ← Zurück
            </button>
            <button type="button" className={`btn ${marked.has(q.id) ? 'marked-btn' : ''}`} onClick={toggleMark} aria-pressed={marked.has(q.id)}>
              {marked.has(q.id) ? '★ Markiert' : '☆ Markieren'}
            </button>
            <button type="button" className="btn primary exam-primary" onClick={onNext}>
              {index < questions.length - 1 ? (isAnswered(q) ? 'Weiter →' : 'Überspringen →') : 'Zur Abgabe'}
            </button>
          </>
        }
      />
    </div>
  );
}

export function ExamResultView({
  result,
  newBadgeIds,
  onRestart,
  rules,
  variant = 'simulation',
}: {
  result: ExamResult;
  newBadgeIds: string[];
  onRestart: () => void;
  rules: ExamRules;
  variant?: 'simulation' | 'final-table';
}) {
  const ft = variant === 'final-table';
  const { progress } = useProgress();
  const earnedNow = computeBadges(progress, ALL_QUESTIONS).filter((b) => newBadgeIds.includes(b.id));
  const wrong = result.outcomes.filter((o) => !o.correct);
  const comment = ft
    ? result.passed
      ? result.errorPoints === 0
        ? 'Turniersieg ohne einen einzigen Fehler – Respekt!'
        : 'Final Table gemeistert! Schau dir die Fehler unten trotzdem noch einmal an.'
      : 'Diesmal kurz vor dem Ziel ausgeschieden. Kapitel 8 und 9 im Lernmodus helfen für den nächsten Anlauf.'
    : result.passed
    ? result.errorPoints === 0
      ? 'Fehlerfrei! Damit bist du für euren Pokerabend bestens vorbereitet.'
      : 'Bestanden – schau dir die Fehler unten trotzdem noch einmal an.'
    : result.failReasons.includes('showdown')
      ? `${result.showdownErrors} Showdown-Fehler – an eurem Pokerabend hätte das den Pot gekostet. Wiederhole die Handwertigkeiten.`
      : 'Zu viele Fehlerpunkte. Das Fehlertraining hilft, genau diese Fragen zu festigen.';

  return (
    <div className="page">
      <header className="page-header">
        <h1>{ft ? 'Auswertung Final Table' : 'Auswertung'}</h1>
      </header>
      <section className={`sheet result-box ${result.passed ? 'passed' : 'failed'}`} aria-live="polite">
        <div className="stamp">{result.passed ? 'Bestanden' : 'Nicht bestanden'}</div>
        <dl className="result-stats">
          <div>
            <dt>Fehlerpunkte</dt>
            <dd className={result.errorPoints > rules.maxErrorPoints ? 'bad' : ''}>
              {result.errorPoints} <small>/ max. {rules.maxErrorPoints}</small>
            </dd>
          </div>
          <div>
            <dt>Showdown-Fehler</dt>
            <dd className={result.showdownErrors > rules.maxShowdownErrors ? 'bad' : ''}>
              {result.showdownErrors} <small>/ max. {rules.maxShowdownErrors}</small>
            </dd>
          </div>
          <div>
            <dt>Richtig</dt>
            <dd>
              {result.outcomes.length - result.wrongCount} <small>/ {result.outcomes.length}</small>
            </dd>
          </div>
        </dl>
        <Mascot mood={result.passed ? 'happy' : 'sad'}>{comment}</Mascot>
        {earnedNow.length > 0 && (
          <div className="new-badges">
            <h2 className="sheet-title">Neue Abzeichen</h2>
            <BadgeShelf badges={earnedNow} highlight={newBadgeIds} />
          </div>
        )}
        <div className="result-pills" aria-label="Übersicht aller Fragen">
          {result.outcomes.map((o, i) => (
            <a
              key={o.question.id}
              href={o.correct ? undefined : `#fehler-${o.question.id}`}
              onClick={(e) => {
                if (o.correct) return;
                e.preventDefault();
                document.getElementById(`fehler-${o.question.id}`)?.scrollIntoView({ behavior: 'smooth' });
              }}
              className={`q-pill ${o.correct ? 'ok' : 'bad'}`}
              title={`${o.question.id}: ${o.correct ? 'richtig' : o.answered ? 'falsch' : 'nicht beantwortet'}`}
            >
              {i + 1}
            </a>
          ))}
        </div>
        <div className="exam-actions">
          {result.passed && !ft && (
            <button type="button" className="btn primary" onClick={() => navigate('/urkunde')}>
              Zur Urkunde
            </button>
          )}
          <button type="button" className={`btn ${result.passed && !ft ? '' : 'primary'}`} onClick={onRestart}>
            {ft ? 'Turnier neu spielen' : 'Neue Prüfung'}
          </button>
          {!ft && (
            <button type="button" className="btn" onClick={() => navigate('/fehlertraining')}>
              Fehlertraining
            </button>
          )}
          <button type="button" className="btn" onClick={() => navigate('/')}>
            Zum Start
          </button>
        </div>
      </section>

      {wrong.length > 0 && (
        <>
          <h2 className="section-title">Deine Fehler mit Erklärung</h2>
          {wrong.map((o) => (
            <div key={o.question.id} id={`fehler-${o.question.id}`} className="review-item">
              {!o.answered && <p className="unanswered-note">Nicht beantwortet – zählt als falsch.</p>}
              <QuestionSheet
                question={o.question}
                position={`Frage ${result.outcomes.indexOf(o) + 1} von ${result.outcomes.length}`}
                response={o.response}
                onResponse={() => {}}
                submitted
                onSubmit={() => {}}
              />
            </div>
          ))}
        </>
      )}
    </div>
  );
}
