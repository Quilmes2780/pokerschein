import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  type AnteType,
  type BlindLevel,
  DEFAULT_RULES,
  type HouseRules,
  PUSH_FOLD_BB,
  SHORT_BB,
  anteText,
  briefingFacts,
  briefingQuestions,
  fmt,
  minutesText,
  validateRules,
} from '../briefing/houseRules';
import { navigate } from '../router';
import { QuestionSheet, defaultResponse } from '../components/QuestionSheet';
import { type Response, isCorrect } from '../exam/grading';
import { shuffleSession } from '../exam/shuffle';
import { Mascot } from '../components/Mascot';

/**
 * Turnier-Briefing für den Pokerabend (Konzept 1.2 Nr. 6, 7.5): Hausregeln eintragen →
 * Spickzettel (druckbar) und rund 10 Fragen zu genau eurer Struktur. Zählt nicht für die Ampel.
 */
const KEY = 'pokerschein.houserules.v1';

function loadRules(): HouseRules {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(DEFAULT_RULES);
    const r = { ...structuredClone(DEFAULT_RULES), ...(JSON.parse(raw) as Partial<HouseRules>) };
    return validateRules(r).length === 0 ? r : structuredClone(DEFAULT_RULES);
  } catch {
    return structuredClone(DEFAULT_RULES);
  }
}
function saveRules(r: HouseRules) {
  try {
    localStorage.setItem(KEY, JSON.stringify(r));
  } catch {
    /* Speichern nicht möglich – Regeln gelten nur für diese Sitzung */
  }
}

type View = 'form' | 'sheet' | 'quiz';

export function BriefingScreen() {
  const [rules, setRules] = useState<HouseRules>(loadRules);
  const [view, setView] = useState<View>('form');
  const errors = useMemo(() => validateRules(rules), [rules]);
  useEffect(() => {
    if (errors.length === 0) saveRules(rules);
  }, [rules, errors]);

  return (
    <div className="page briefing">
      <header className="page-header no-print">
        <button type="button" className="link-btn" onClick={() => navigate('/')}>
          ← Start
        </button>
        <h1>Turnier-Briefing</h1>
        <p className="subtitle">Eure Hausregeln → Spickzettel und Fragen zu genau eurer Struktur</p>
        <div className="level-switch" role="tablist" aria-label="Ansicht">
          {(
            [
              ['form', '1. Hausregeln'],
              ['sheet', '2. Spickzettel'],
              ['quiz', '3. Fragen'],
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={view === v}
              className={`btn ${view === v ? 'primary' : 'ghost'}`}
              disabled={v !== 'form' && errors.length > 0}
              onClick={() => setView(v)}
            >
              {label}
            </button>
          ))}
        </div>
      </header>
      {view === 'form' && <RulesForm rules={rules} onChange={setRules} errors={errors} onDone={() => setView('sheet')} />}
      {view === 'sheet' && errors.length === 0 && <CheatSheet rules={rules} onQuiz={() => setView('quiz')} />}
      {view === 'quiz' && errors.length === 0 && <BriefingQuiz rules={rules} onBack={() => setView('sheet')} />}
    </div>
  );
}

// ---------- Formular ----------

function NumField({
  label,
  value,
  onChange,
  min = 0,
  step = 1,
  suffix,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  step?: number;
  suffix?: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <span className="field-input">
        <input
          type="number"
          inputMode="numeric"
          min={min}
          step={step}
          value={Number.isFinite(value) ? value : ''}
          onChange={(e) => onChange(e.target.value === '' ? NaN : Number(e.target.value))}
        />
        {suffix && <small>{suffix}</small>}
      </span>
    </label>
  );
}

function RulesForm({
  rules,
  onChange,
  errors,
  onDone,
}: {
  rules: HouseRules;
  onChange: (r: HouseRules) => void;
  errors: string[];
  onDone: () => void;
}) {
  const set = (patch: Partial<HouseRules>) => onChange({ ...rules, ...patch });
  const setLevel = (i: number, j: 0 | 1 | 2, v: number) => {
    const levels = rules.blindLevels.map((l) => [...l] as BlindLevel);
    levels[i][j] = v;
    set({ blindLevels: levels });
  };
  const addLevel = () => {
    const last = rules.blindLevels[rules.blindLevels.length - 1] ?? [25, 50, 0];
    // Vorschlag: Blinds verdoppeln – kann jederzeit überschrieben werden
    set({ blindLevels: [...rules.blindLevels, [last[0] * 2, last[1] * 2, last[2] * 2]] });
  };
  const removeLevel = (i: number) => set({ blindLevels: rules.blindLevels.filter((_, k) => k !== i) });
  const [payoutText, setPayoutText] = useState(rules.payouts.join(', '));

  return (
    <section className="sheet briefing-form">
      <h2>Eure Hausregeln</h2>
      <p className="hint">Alles wird nur in deinem Browser gespeichert. Vorausgefüllt ist das Beispiel aus dem Konzept.</p>
      <div className="field-grid">
        <NumField label="Startstack" value={rules.startStack} onChange={(v) => set({ startStack: v })} min={1} step={100} suffix="Chips" />
        <NumField label="Spieler" value={rules.players} onChange={(v) => set({ players: v })} min={2} />
        <NumField label="Tische" value={rules.tables} onChange={(v) => set({ tables: v })} min={1} />
        <NumField label="Plätze pro Tisch" value={rules.seatsPerTable} onChange={(v) => set({ seatsPerTable: v })} min={2} />
        <NumField label="Leveldauer" value={rules.levelMinutes} onChange={(v) => set({ levelMinutes: v })} min={1} suffix="Min." />
        <NumField label="Buy-in (0 = ohne)" value={rules.buyIn} onChange={(v) => set({ buyIn: v })} suffix="€" />
        <label className="field">
          <span>Ante</span>
          <select value={rules.anteType} onChange={(e) => set({ anteType: e.target.value as AnteType })}>
            <option value="none">keine Ante</option>
            <option value="bb-ante">Big-Blind-Ante (BB zahlt für alle)</option>
            <option value="classic">klassisch (jeder Spieler)</option>
          </select>
        </label>
        <label className="field">
          <span>Auszahlung in % (Platz 1, 2 …)</span>
          <input
            type="text"
            inputMode="decimal"
            value={payoutText}
            onChange={(e) => {
              setPayoutText(e.target.value);
              const parts = e.target.value.split(/[;,\s]+/).filter(Boolean).map((x) => Number(x.replace(',', '.')));
              set({ payouts: parts });
            }}
          />
        </label>
      </div>
      <div className="rebuy-row">
        <label>
          <input
            type="checkbox"
            checked={rules.rebuy.allowed}
            onChange={(e) => set({ rebuy: { ...rules.rebuy, allowed: e.target.checked } })}
          />{' '}
          Rebuy erlaubt
        </label>
        {rules.rebuy.allowed && (
          <NumField
            label="bis einschließlich Level"
            value={rules.rebuy.untilLevel}
            onChange={(v) => set({ rebuy: { ...rules.rebuy, untilLevel: v } })}
            min={1}
          />
        )}
      </div>

      <h3>Blindstruktur</h3>
      <table className="level-table edit">
        <thead>
          <tr>
            <th>Level</th>
            <th>Small Blind</th>
            <th>Big Blind</th>
            <th>{rules.anteType === 'classic' ? 'Ante je Spieler' : rules.anteType === 'bb-ante' ? 'BB-Ante' : 'Ante'}</th>
            <th aria-label="Entfernen" />
          </tr>
        </thead>
        <tbody>
          {rules.blindLevels.map((l, i) => (
            <tr key={i}>
              <td>{i + 1}</td>
              {([0, 1, 2] as const).map((j) => (
                <td key={j}>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    aria-label={`Level ${i + 1} ${['Small Blind', 'Big Blind', 'Ante'][j]}`}
                    value={Number.isFinite(l[j]) ? l[j] : ''}
                    disabled={j === 2 && rules.anteType === 'none'}
                    onChange={(e) => setLevel(i, j, e.target.value === '' ? NaN : Number(e.target.value))}
                  />
                </td>
              ))}
              <td>
                <button type="button" className="btn small ghost" aria-label={`Level ${i + 1} entfernen`} onClick={() => removeLevel(i)}>
                  ✕
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="exam-actions">
        <button type="button" className="btn small" onClick={addLevel}>
          + Level hinzufügen
        </button>
        <button
          type="button"
          className="btn small ghost"
          onClick={() => {
            onChange(structuredClone(DEFAULT_RULES));
            setPayoutText(DEFAULT_RULES.payouts.join(', '));
          }}
        >
          Beispiel wiederherstellen
        </button>
      </div>

      {errors.length > 0 ? (
        <div className="form-errors" role="alert">
          <strong>Bitte noch korrigieren:</strong>
          <ul>
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="exam-actions">
          <button type="button" className="btn primary" onClick={onDone}>
            Spickzettel erstellen →
          </button>
        </div>
      )}
    </section>
  );
}

// ---------- Spickzettel ----------

function CheatSheet({ rules, onQuiz }: { rules: HouseRules; onQuiz: () => void }) {
  const f = briefingFacts(rules);
  const first = f.rows[0];
  const pf = f.pushFold;
  const zoneLabel = { tief: 'genug Spielraum', kurz: `unter ${SHORT_BB} BB – wird kurz`, 'push-fold': 'Push or Fold' };
  return (
    <>
      <section className="sheet cheat-sheet">
        <h2>Spickzettel für euren Pokerabend</h2>
        <ul className="cheat-facts">
          <li>
            Euer Startstack sind <strong>{fmt(first.stackBB)} BB</strong> im ersten Level ({fmt(rules.startStack)} Chips bei Blinds{' '}
            {fmt(first.sb)}/{fmt(first.bb)}).
          </li>
          {pf ? (
            <li>
              Bei <strong>Level {pf.level}</strong> sind es nur noch <strong>{fmt(pf.stackBB)} BB</strong>, wenn du bis dahin keinen Chip
              gewonnen hast – Faustregel: ab etwa {PUSH_FOLD_BB} BB meist nur noch Push or Fold. Das Level beginnt nach{' '}
              {minutesText(pf.startMinute)}.
            </li>
          ) : (
            <li>
              Auch im letzten eingetragenen Level hat der Startstack noch {fmt(f.rows[f.rows.length - 1].stackBB)} BB – Push or Fold
              (Faustregel: ab etwa {PUSH_FOLD_BB} BB) droht erst danach.
            </li>
          )}
          <li>
            {rules.players} Spieler an {rules.tables} {rules.tables === 1 ? 'Tisch' : 'Tischen'} · {fmt(f.totalChips)} Chips im Spiel (ohne
            Rebuys){f.finalTableAt !== undefined && <> · Final Table ab {f.finalTableAt} Spielern</>}.
          </li>
          <li>
            Ante: {rules.anteType === 'none' ? 'keine' : rules.anteType === 'bb-ante' ? 'Big-Blind-Ante – der Big Blind zahlt für den ganzen Tisch' : 'klassisch – jeder Spieler zahlt vor jeder Hand'}.
          </li>
          <li>
            Rebuy: {rules.rebuy.allowed ? `erlaubt bis zum Ende von Level ${rules.rebuy.untilLevel} (${minutesText(rules.rebuy.untilLevel * rules.levelMinutes)} Spielzeit)` : 'nicht erlaubt – raus ist raus'}.
          </li>
          <li>
            Bezahlt werden {f.paidPlaces} {f.paidPlaces === 1 ? 'Platz' : 'Plätze'}: Die <strong>Bubble</strong> ist bei {f.bubbleAt} Spielern.
          </li>
        </ul>

        <h3>Blinds und dein Startstack je Level</h3>
        <div className="table-scroll">
          <table className="level-table">
            <thead>
              <tr>
                <th>Level</th>
                <th>Start nach</th>
                <th>Blinds</th>
                <th>Ante</th>
                <th>Startstack in BB</th>
                <th>M-Ratio</th>
                <th>Lage</th>
              </tr>
            </thead>
            <tbody>
              {f.rows.map((l) => (
                <tr key={l.level} className={`zone-${l.zone}`}>
                  <td>{l.level}</td>
                  <td>{l.startMinute === 0 ? 'Start' : minutesText(l.startMinute)}</td>
                  <td>
                    {fmt(l.sb)}/{fmt(l.bb)}
                  </td>
                  <td>{anteText(rules, l.ante)}</td>
                  <td>{fmt(l.stackBB)}</td>
                  <td>{fmt(l.m)}</td>
                  <td>{zoneLabel[l.zone]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="hint">
          Werte für den unveränderten Startstack. M-Ratio = Stack ÷ (SB + BB + Antes einer Runde)
          {rules.anteType === 'classic' ? `, gerechnet für einen vollen Tisch mit ${rules.seatsPerTable} Plätzen` : ''}. Gesamtdauer der
          eingetragenen Level: {minutesText(f.scheduleMinutes)}.
        </p>

        <h3>Auszahlung</h3>
        <table className="level-table payout">
          <thead>
            <tr>
              <th>Platz</th>
              <th>Anteil</th>
              {rules.buyIn > 0 && <th>Betrag</th>}
            </tr>
          </thead>
          <tbody>
            {rules.payouts.map((p, i) => (
              <tr key={i}>
                <td>{i + 1}.</td>
                <td>{fmt(p)} %</td>
                {rules.buyIn > 0 && <td>≈ {fmt(f.payoutEuro[i])} €</td>}
              </tr>
            ))}
          </tbody>
        </table>
        {rules.buyIn > 0 && (
          <p className="hint">
            Preisgeld {rules.players} × {fmt(rules.buyIn)} € = {fmt(f.prizePool)} € ohne Rebuys, Beträge auf ganze Euro gerundet.
          </p>
        )}

        <h3>Merksätze für den Abend</h3>
        <ul className="cheat-facts">
          <li>Karten sprechen: Im Zweifel beide Karten offen hinlegen – der Dealer liest die beste Hand.</li>
          <li>Ein einzelner großer Chip ohne Ansage ist nur ein Call. Wer erhöhen will, sagt „Raise" und den Betrag.</li>
          <li>Mindest-Raise: mindestens so viel wie die letzte Erhöhung.</li>
          <li>Wer am River zuletzt gesetzt oder erhöht hat, zeigt zuerst.</li>
          <li>Deals, Rebuy-Details und Sonderregeln vorher absprechen – am Heimtisch weicht man oft von den TDA-Regeln ab.</li>
        </ul>
      </section>
      <div className="exam-actions no-print">
        <button type="button" className="btn primary" onClick={onQuiz}>
          Fragen zu eurer Struktur →
        </button>
        <button type="button" className="btn" onClick={() => window.print()}>
          Spickzettel drucken
        </button>
      </div>
    </>
  );
}

// ---------- Fragen ----------

function BriefingQuiz({ rules, onBack }: { rules: HouseRules; onBack: () => void }) {
  const [round, setRound] = useState(0);
  const questions = useMemo(() => shuffleSession(briefingQuestions(rules), Math.random), [rules, round]);
  const [index, setIndex] = useState(0);
  const [response, setResponse] = useState<Response | undefined>(undefined);
  const [submitted, setSubmitted] = useState(false);
  const [right, setRight] = useState(0);
  const done = index >= questions.length;
  const q = questions[Math.min(index, questions.length - 1)];

  const onSubmit = useCallback(() => {
    if (submitted) return;
    const r = response ?? defaultResponse(q);
    setResponse(r);
    setSubmitted(true);
    if (isCorrect(q, r)) setRight((n) => n + 1);
  }, [submitted, response, q]);
  const onNext = useCallback(() => {
    setIndex((i) => i + 1);
    setResponse(undefined);
    setSubmitted(false);
    window.scrollTo(0, 0);
  }, []);

  if (done)
    return (
      <section className="sheet">
        <Mascot mood={right === questions.length ? 'happy' : right >= questions.length * 0.7 ? 'neutral' : 'sad'}>
          {right} von {questions.length} Fragen zu eurer Struktur richtig.{' '}
          {right === questions.length ? 'Du kennst eure Hausregeln – der Abend kann kommen!' : 'Ein Blick auf den Spickzettel lohnt sich noch.'}
        </Mascot>
        <div className="exam-actions">
          <button type="button" className="btn primary" onClick={onBack}>
            Zum Spickzettel
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setIndex(0);
              setRight(0);
              setRound((n) => n + 1);
            }}
          >
            Noch einmal
          </button>
        </div>
      </section>
    );

  return (
    <QuestionSheet
      key={q.id}
      question={q}
      position={`Briefing-Frage ${index + 1} von ${questions.length}`}
      response={response}
      onResponse={setResponse}
      submitted={submitted}
      onSubmit={onSubmit}
      onNext={onNext}
    />
  );
}
