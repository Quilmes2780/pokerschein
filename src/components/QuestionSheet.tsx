import { type ReactNode, useEffect, useMemo } from 'react';
import type { ChoiceQuestion, NumberQuestion, OrderQuestion, PickCardsQuestion, Question } from '../data/types';
import { type Response, hasResponse, isCorrect } from '../exam/grading';
import { parseCards } from '../engine/cards';
import { describeHand, determineWinners } from '../engine/evaluator';
import { PlayingCard } from './PlayingCard';
import { QuestionCards } from './QuestionCards';
import { PokerTable } from './PokerTable';
import { NumberPad } from './NumberPad';
import { OrderList, initialOrder } from './OrderList';
import { PickCards, pickOrder, shownSolution, togglePick } from './PickCards';
import { useSettings } from '../state/settings';
import { GlossaryText } from './GlossaryText';
import { targetedTerms } from '../data/glossary';

/**
 * Prüfungsbogen für eine Frage: Fragennummer, Punktwert-Kasten, Karten/Tisch, Antwortbereich,
 * „Abgeben" und – erst danach – Auflösung mit Erklärung (Konzept 1.2: nie vor der eigenen Antwort).
 */
export interface QuestionSheetProps {
  question: Question;
  /** z. B. „Frage 3 von 10" */
  position: string;
  response: Response | undefined;
  onResponse: (r: Response) => void;
  submitted: boolean;
  onSubmit: () => void;
  onNext?: () => void;
  /**
   * Prüfungsmodus: kein „Abgeben" je Frage, keine Auflösung; Enter springt zur nächsten Frage.
   * Die Aktionsleiste (Zurück/Markieren/Weiter) liefert der Aufrufer.
   */
  examActions?: ReactNode;
}

export function defaultResponse(q: Question): Response {
  if (q.type === 'number') return { kind: 'number', value: null };
  if (q.type === 'order') return { kind: 'order', order: initialOrder(q) };
  if (q.type === 'pick-cards') return { kind: 'pick', picked: [] };
  return { kind: 'choice', selected: [] };
}

export function QuestionSheet({
  question: q,
  position,
  response,
  onResponse,
  submitted,
  onSubmit,
  onNext,
  examActions,
}: QuestionSheetProps) {
  const examMode = examActions !== undefined;
  const r = response ?? defaultResponse(q);
  const canSubmit = !submitted && hasResponse(r);
  const targeted = useMemo(() => targetedTerms(q), [q]);
  const correct = submitted ? isCorrect(q, r) : null;

  // Tastatur: 1–9 kreuzt Antworten an, Enter gibt ab bzw. geht weiter (Konzept 7.6)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const target = e.target as HTMLElement | null;
      const inInput = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';
      if (e.key === 'Enter') {
        // Abgeben/Weiter lösen Enter selbst aus (nativer Klick). Auf allen anderen Elementen (Antworten,
        // Fragennummern, Pfeile) gibt Enter ab bzw. geht weiter, statt das fokussierte Element erneut zu klicken.
        if (target?.classList.contains('exam-primary')) return;
        const action = examMode ? onNext : canSubmit ? onSubmit : submitted ? onNext : undefined;
        if (!action) return; // nichts zu tun → Enter nicht abfangen (z. B. in der Auswertung)
        e.preventDefault();
        action();
        return;
      }
      if (inInput || submitted) return;
      if (q.type === 'pick-cards' && /^[1-7]$/.test(e.key)) {
        e.preventDefault();
        const card = pickOrder(q)[Number(e.key) - 1];
        onResponse({ kind: 'pick', picked: togglePick(r.kind === 'pick' ? r.picked : [], card) });
        return;
      }
      if ((q.type === 'single' || q.type === 'multi' || q.type === 'table') && /^[1-9]$/.test(e.key)) {
        const i = Number(e.key) - 1;
        if (i < q.answers.length) {
          e.preventDefault();
          onResponse(toggle(q, r, i));
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [q, r, canSubmit, submitted, onSubmit, onNext, onResponse, examMode]);

  return (
    <article className={`exam-sheet ${submitted ? (correct ? 'is-correct' : 'is-wrong') : ''}`} aria-labelledby={`q-${q.id}`}>
      <header className="exam-head">
        <div className="exam-meta">
          <span className="exam-id">Nr. {q.id}</span>
          <span className="exam-pos">{position}</span>
          {q.stoff === 'klasseT' && <span className="badge">Klasse T</span>}
        </div>
        <div className="points-box" title="Fehlerpunkte">
          <span className="points-value">{q.points}</span>
          <span className="points-label">Fehlerpunkte</span>
        </div>
      </header>

      <h2 className="exam-question" id={`q-${q.id}`}>
        {/* Vor der Antwort keine Erläuterung zu Begriffen, nach denen gefragt wird */}
        <GlossaryText text={q.question} exclude={submitted ? undefined : targeted} />
      </h2>
      {q.type === 'multi' && <p className="exam-hint">Mehrere Antworten können richtig sein.</p>}
      {q.type === 'order' && <p className="exam-hint">Am Griff ⠿ ziehen oder mit den Pfeilen sortieren – das Stärkste nach oben.</p>}

      {q.cards && q.type !== 'pick-cards' && <QuestionCards cards={q.cards} animateKey={q.id} />}
      {q.type === 'table' && q.table && <PokerTable table={q.table} />}

      <div className="exam-answers">
        {(q.type === 'single' || q.type === 'multi' || q.type === 'table') && (
          <ChoiceAnswers q={q} r={r} submitted={submitted} onResponse={onResponse} />
        )}
        {q.type === 'number' && <NumberAnswer q={q} r={r} submitted={submitted} onResponse={onResponse} />}
        {q.type === 'order' && r.kind === 'order' && (
          <OrderList q={q} order={r.order} disabled={submitted} onChange={(order) => onResponse({ kind: 'order', order })} />
        )}
        {q.type === 'pick-cards' && (
          <PickCards
            q={q}
            picked={r.kind === 'pick' ? r.picked : []}
            submitted={submitted}
            onChange={(picked) => onResponse({ kind: 'pick', picked })}
          />
        )}
      </div>

      {examMode ? (
        <div className="exam-actions">
          {examActions}
          <span className="key-hint">{keyHint(q)} · Enter = nächste Frage</span>
        </div>
      ) : (
      <div className="exam-actions">
        {!submitted ? (
          <button type="button" className="btn primary exam-primary" disabled={!canSubmit} onClick={onSubmit}>
            Abgeben
          </button>
        ) : (
          onNext && (
            <button type="button" className="btn primary exam-primary" onClick={onNext} autoFocus>
              Weiter
            </button>
          )
        )}
        <span className="key-hint">
          {submitted && !onNext ? '' : `${keyHint(q)} · Enter = Abgeben/Weiter`}
        </span>
      </div>
      )}

      {submitted && <Feedback q={q} r={r} correct={!!correct} />}
    </article>
  );
}

function keyHint(q: Question): string {
  if (q.type === 'pick-cards') return 'Karten anklicken oder Tasten 1–7';
  if (q.type === 'number') return 'Zahl eintippen';
  if (q.type === 'order') return 'Ziehen oder Pfeile';
  return 'Tasten 1–9 = ankreuzen';
}

function toggle(q: ChoiceQuestion, r: Response, i: number): Response {
  const selected = r.kind === 'choice' ? r.selected : [];
  if (q.type === 'multi') {
    return { kind: 'choice', selected: selected.includes(i) ? selected.filter((x) => x !== i) : [...selected, i].sort() };
  }
  return { kind: 'choice', selected: selected.includes(i) ? [] : [i] };
}

function ChoiceAnswers({
  q,
  r,
  submitted,
  onResponse,
}: {
  q: ChoiceQuestion;
  r: Response;
  submitted: boolean;
  onResponse: (r: Response) => void;
}) {
  const { fourColor, indexStyle } = useSettings();
  const selected = r.kind === 'choice' ? r.selected : [];
  const single = q.type !== 'multi';
  return (
    <ul className="answer-list" role={single ? 'radiogroup' : 'group'} aria-label="Antworten">
      {q.answers.map((a, i) => {
        const checked = selected.includes(i);
        let state = '';
        if (submitted) {
          if (a.correct && checked) state = 'is-right';
          else if (a.correct && !checked) state = 'is-missed';
          else if (!a.correct && checked) state = 'is-wrong';
        }
        return (
          <li key={i}>
            <button
              type="button"
              role={single ? 'radio' : 'checkbox'}
              aria-checked={checked}
              disabled={submitted}
              className={`answer ${checked ? 'is-checked' : ''} ${state}`}
              onClick={() => onResponse(toggle(q, r, i))}
            >
              <span className="answer-key">{i + 1}</span>
              <span className="checkbox" aria-hidden="true">
                {checked && (
                  <svg viewBox="0 0 20 20">
                    <path d="M3 3 L17 17 M17 3 L3 17" />
                  </svg>
                )}
              </span>
              <span className="answer-text">
                {a.cards ? (
                  <span className="card-row small" aria-label={a.text}>
                    {a.cards.map((c, k) => (
                      <PlayingCard key={k} card={c} width={42} fourColor={fourColor} indexStyle={indexStyle} />
                    ))}
                  </span>
                ) : submitted ? (
                  <GlossaryText text={a.text} />
                ) : (
                  a.text
                )}
              </span>
              {submitted && a.correct && <span className="answer-mark">richtig</span>}
              {submitted && !a.correct && checked && <span className="answer-mark wrong">falsch</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function NumberAnswer({
  q,
  r,
  submitted,
  onResponse,
}: {
  q: NumberQuestion;
  r: Response;
  submitted: boolean;
  onResponse: (r: Response) => void;
}) {
  return (
    <NumberPad
      key={q.id}
      unit={q.unit}
      disabled={submitted}
      value={r.kind === 'number' ? r.value : null}
      onChange={(value) => onResponse({ kind: 'number', value })}
    />
  );
}

function Feedback({ q, r, correct }: { q: Question; r: Response; correct: boolean }) {
  return (
    <section className={`feedback ${correct ? 'ok' : 'bad'}`} aria-live="polite">
      <p className="feedback-title">
        {correct ? 'Richtig!' : `Falsch – ${q.points} Fehlerpunkte.`}
        {!correct && q.showdownError && <span className="badge danger">Showdown-Fehler</span>}
      </p>
      {q.type === 'number' && !correct && (
        <p>
          Richtige Antwort: <strong>{formatNumber(q.answer)}{q.unit ? ` ${q.unit}` : ''}</strong>
          {q.tolerance ? ` (± ${formatNumber(q.tolerance)} wird akzeptiert)` : ''}
          {r.kind === 'number' && r.value !== null && <> · Deine Antwort: {formatNumber(r.value)}</>}
        </p>
      )}
      {q.type === 'order' && !correct && <OrderSolution q={q} />}
      {q.type === 'pick-cards' && !correct && <PickSolution q={q} r={r} />}
      <ShowdownBreakdown q={q} />
      <p className="explanation">
        <GlossaryText text={q.explanation} />
      </p>
      {q.tip && (
        <p className="tip">
          <strong>Praxistipp:</strong> <GlossaryText text={q.tip} />
        </p>
      )}
      {q.houseRuleNote && (
        <p className="house-rule">
          <strong>Hausregel:</strong> <GlossaryText text={q.houseRuleNote} />
        </p>
      )}
    </section>
  );
}

function PickSolution({ q, r }: { q: PickCardsQuestion; r: Response }) {
  const { fourColor, indexStyle } = useSettings();
  const picked = r.kind === 'pick' ? r.picked : [];
  const row = (cs: string[]) => (
    <span className="card-row small">
      {cs.map((c) => (
        <PlayingCard key={c} card={c} width={40} fourColor={fourColor} indexStyle={indexStyle} />
      ))}
    </span>
  );
  return (
    <div className="pick-solution">
      <div>
        <span>Richtig{q.solutions.length > 1 ? ' (eine von mehreren gleichwertigen Lösungen)' : ''}:</span>
        {row(shownSolution(q, picked))}
      </div>
      {picked.length > 0 && (
        <div>
          <span>Deine Auswahl:</span>
          {row(picked)}
        </div>
      )}
    </div>
  );
}

function OrderSolution({ q }: { q: OrderQuestion }) {
  return (
    <p>
      Richtige Reihenfolge: <strong>{q.items.join(' > ')}</strong>
    </p>
  );
}

/** Bei „Wer gewinnt?"-Fragen: beste Fünferhand jedes Spielers, berechnet vom Evaluator. */
function ShowdownBreakdown({ q }: { q: Question }) {
  const { fourColor, indexStyle } = useSettings();
  const sd = useMemo(() => {
    const b = q.cards?.board;
    const v = q.cards?.villain;
    if (!b || b.length !== 5 || !v || v.length < 2) return null;
    return determineWinners(parseCards(b), v.map((h) => parseCards(h)));
  }, [q]);
  if (!sd) return null;
  return (
    <div className="showdown-breakdown">
      {sd.players.map((p, i) => (
        <div key={i} className={`sd-player ${sd.winners.includes(i) ? 'is-winner' : ''}`}>
          <span className="sd-name">
            Spieler {i + 1}: {describeHand(p.hand)}
          </span>
          <span className="card-row small">
            {p.hand.cards.map((c, k) => (
              <PlayingCard key={k} card={c} width={40} fourColor={fourColor} indexStyle={indexStyle} />
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}

function formatNumber(n: number): string {
  return n.toLocaleString('de-DE');
}
