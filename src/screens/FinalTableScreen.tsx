import { useCallback, useState } from 'react';
import type { Question } from '../data/types';
import { ALL_QUESTIONS } from '../data/questions';
import { FINAL_TABLE_QUESTIONS } from '../data/finaltable';
import type { Response } from '../exam/grading';
import { shuffleAllAnswers } from '../exam/shuffle';
import { type ExamResult, FINAL_TABLE_RULES, evaluateExam } from '../exam/exam';
import { navigate } from '../router';
import { useProgress } from '../state/ProgressContext';
import { hasPassedExam, hasPassedFinalTable, recordFinalTable } from '../state/progress';
import { newBadges } from '../state/badges';
import { Mascot } from '../components/Mascot';
import { ExamResultView, ExamRunning } from './ExamScreen';

/**
 * Final-Table-Prüfung (Konzept 1.2 Nr. 5): Bonus, freigeschaltet nach bestandener Prüfungssimulation.
 * 10 zusammenhängende Szenariofragen in fester Reihenfolge: frühe Phase → Bubble → Tischauflösung →
 * Final Table → Heads-up. Zählt nicht für die Ampel, nur als eigenes Ergebnis (und Abzeichen „Final Table").
 */
const STAGES: Record<string, string> = {
  'phase-frueh': 'Frühe Phase',
  'phase-mitte': 'Mittlere Phase',
  'phase-bubble': 'Bubble',
  'phase-tischaufloesung': 'Tischauflösung',
  'phase-final-table': 'Final Table',
  'phase-heads-up': 'Heads-up',
};

export function stageOfQuestion(q: Question | undefined): string | undefined {
  const tag = q?.tags?.find((t) => t in STAGES);
  return tag ? STAGES[tag] : undefined;
}

type Phase = { kind: 'intro' } | { kind: 'running' } | { kind: 'result'; result: ExamResult; newBadgeIds: string[] };

export function FinalTableScreen() {
  const [phase, setPhase] = useState<Phase>({ kind: 'intro' });
  const { progress, addFinalTable } = useProgress();
  const unlocked = hasPassedExam(progress);
  // Feste Turnier-Reihenfolge, aber Antworten bei jedem Durchgang neu gemischt
  const [questions, setQuestions] = useState<Question[]>(() => shuffleAllAnswers(FINAL_TABLE_QUESTIONS, Math.random));

  const finish = useCallback(
    (qs: Question[], responses: Record<string, Response>) => {
      const result = evaluateExam(qs, responses, FINAL_TABLE_RULES);
      const record = {
        date: Date.now(),
        errorPoints: result.errorPoints,
        showdownErrors: result.showdownErrors,
        passed: result.passed,
        questionCount: qs.length,
      };
      const newBadgeIds = newBadges(progress, recordFinalTable(progress, record), ALL_QUESTIONS).map((b) => b.id);
      addFinalTable(record);
      setPhase({ kind: 'result', result, newBadgeIds });
      window.scrollTo(0, 0);
    },
    [progress, addFinalTable],
  );

  if (phase.kind === 'running')
    return (
      <ExamRunning
        questions={questions}
        deadline={null}
        onFinish={finish}
        title="Final-Table-Prüfung"
        stageOf={(i) => stageOfQuestion(questions[i])}
      />
    );
  if (phase.kind === 'result')
    return (
      <ExamResultView
        result={phase.result}
        newBadgeIds={phase.newBadgeIds}
        rules={FINAL_TABLE_RULES}
        variant="final-table"
        onRestart={() => setPhase({ kind: 'intro' })}
      />
    );

  const last = progress.finalTables.slice(-5).reverse();
  return (
    <div className="page">
      <header className="page-header">
        <button type="button" className="link-btn" onClick={() => navigate('/')}>
          ← Start
        </button>
        <h1>Final-Table-Prüfung</h1>
        <p className="subtitle">Bonus · {questions.length} Szenariofragen eines Turnierabends</p>
      </header>
      {!unlocked ? (
        <section className="sheet">
          <Mascot mood="neutral">
            Der Final Table ist reserviert für alle mit Pokerschein. Bestehe zuerst eine Prüfungssimulation – dann geht's hier
            weiter.
          </Mascot>
          <div className="exam-actions">
            <button type="button" className="btn primary" onClick={() => navigate('/pruefung')}>
              Zur Prüfungssimulation
            </button>
          </div>
        </section>
      ) : (
        <section className="sheet rules">
          <h2>So läuft das Turnier</h2>
          <ul>
            <li>Du spielst ein Turnier von der frühen Phase über die Bubble und die Tischauflösung bis zum Heads-up.</li>
            <li>Die Fragen bauen aufeinander auf und kommen immer in derselben Reihenfolge.</li>
            <li>
              <strong>Bestanden</strong> bei höchstens {FINAL_TABLE_RULES.maxErrorPoints} Fehlerpunkten und weniger als zwei
              Showdown-Fehlern.
            </li>
            <li>Auflösung erst am Ende. Die Ergebnisse zählen nicht für die Ampel, bringen aber das Abzeichen „Final Table“.</li>
          </ul>
          <div className="exam-actions">
            <button
              type="button"
              className="btn primary"
              autoFocus
              onClick={() => {
                setQuestions(shuffleAllAnswers(FINAL_TABLE_QUESTIONS, Math.random));
                setPhase({ kind: 'running' });
                window.scrollTo(0, 0);
              }}
            >
              {hasPassedFinalTable(progress) ? 'Turnier noch einmal spielen' : 'Turnier starten'}
            </button>
          </div>
        </section>
      )}
      {last.length > 0 && (
        <section className="sheet">
          <h2>Letzte Turniere</h2>
          <ul className="exam-history">
            {last.map((e, i) => (
              <li key={i} className={e.passed ? 'ok' : 'bad'}>
                <span>{new Date(e.date).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })}</span>
                <strong>{e.passed ? 'bestanden' : 'nicht bestanden'}</strong>
                <span>{e.errorPoints} Fehlerpunkte</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
