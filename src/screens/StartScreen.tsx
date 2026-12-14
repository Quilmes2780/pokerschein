import { useState } from 'react';
import { ALL_QUESTIONS, questionsOfChapter } from '../data/questions';
import { CHAPTERS } from '../data/types';
import { navigate } from '../router';
import { useSettings } from '../state/settings';
import { useProgress } from '../state/ProgressContext';
import { countAmpel, trainingQueue } from '../state/progress';
import { AmpelBar } from '../components/Ampel';

export function StartScreen() {
  const { progress } = useProgress();
  const ids = ALL_QUESTIONS.map((q) => q.id);
  const total = countAmpel(progress, ids);
  const training = trainingQueue(progress, ids).length;
  const last = progress.exams[progress.exams.length - 1];
  return (
    <div className="page">
      <header className="page-header hero">
        <h1>Der Pokerschein</h1>
        <p className="subtitle">Theorieprüfung No-Limit Texas Hold'em</p>
      </header>
      <section className="sheet">
        <h2 className="sheet-title">Dein Lernstand</h2>
        <AmpelBar counts={total} />
      </section>
      <section className="sheet menu">
        <button type="button" className="menu-item" onClick={() => navigate('/lernen')}>
          <strong>Lernmodus nach Themen</strong>
          <span>{ALL_QUESTIONS.length} Fragen in 12 Kapiteln, Erklärung nach jeder Antwort</span>
        </button>
        <button type="button" className="menu-item" onClick={() => navigate('/pruefung')}>
          <strong>Prüfungssimulation</strong>
          <span>
            30 Fragen, Auflösung erst am Ende
            {last && ` · zuletzt: ${last.passed ? 'bestanden' : 'nicht bestanden'} (${last.errorPoints} Fehlerpunkte)`}
          </span>
        </button>
        <button type="button" className="menu-item" onClick={() => navigate('/fehlertraining')} disabled={training === 0}>
          <strong>Fehlertraining</strong>
          <span>{training === 0 ? 'Keine roten oder gelben Fragen' : `${training} rote und gelbe Fragen wiederholen`}</span>
        </button>
        <button type="button" className="menu-item" onClick={() => navigate('/trainingsplatz')}>
          <strong>Trainingsplatz</strong>
          <span>Unendlich viele Zufallsaufgaben: Wer gewinnt?, beste fünf Karten, Outs, Pot Odds …</span>
        </button>
        <button type="button" className="menu-item" onClick={() => navigate('/kartentest')}>
          <strong>Kartentest</strong>
          <span>Zufällige Boards: Wer gewinnt? (Phase 1)</span>
        </button>
      </section>
      <SettingsPanel />
    </div>
  );
}

export function ChapterSelect() {
  const { progress } = useProgress();
  return (
    <div className="page">
      <header className="page-header">
        <button type="button" className="link-btn" onClick={() => navigate('/')}>
          ← Start
        </button>
        <h1>Kapitel wählen</h1>
        <p className="subtitle">Grundstoff und Zusatzstoff „Klasse T" (Turnier)</p>
      </header>
      <section className="sheet">
        <ul className="chapter-list">
          {CHAPTERS.map((c) => {
            const qs = questionsOfChapter(c.nr);
            const counts = countAmpel(progress, qs.map((q) => q.id));
            return (
              <li key={c.nr}>
                <button type="button" className="chapter-item" disabled={qs.length === 0} onClick={() => navigate(`/lernen/${c.nr}`)}>
                  <span className="chapter-nr">{String(c.nr).padStart(2, '0')}</span>
                  <span className="chapter-main">
                    <span className="chapter-title">
                      {c.title} {c.stoff === 'klasseT' && <span className="badge">Klasse T</span>}
                    </span>
                    <AmpelBar counts={counts} compact />
                  </span>
                  <span className="chapter-count">{qs.length} Fragen</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

function SettingsPanel() {
  const s = useSettings();
  const { reset } = useProgress();
  const [confirmReset, setConfirmReset] = useState(false);
  return (
    <section className="sheet settings">
      <h2>Einstellungen</h2>
      <label>
        <input type="checkbox" checked={s.fourColor} onChange={(e) => s.update({ fourColor: e.target.checked })} /> Vierfarbiges
        Deck (Karo blau, Kreuz grün)
      </label>
      <label>
        <input
          type="checkbox"
          checked={s.indexStyle === 'deutsch'}
          onChange={(e) => s.update({ indexStyle: e.target.checked ? 'deutsch' : 'international' })}
        />{' '}
        Deutsche Eckzeichen (B, D, K statt J, Q, K)
      </label>
      <label>
        <input type="checkbox" checked={s.animations} onChange={(e) => s.update({ animations: e.target.checked })} /> Animationen
      </label>
      <div className="reset-row">
        {!confirmReset ? (
          <button type="button" className="btn small" onClick={() => setConfirmReset(true)}>
            Lernstand zurücksetzen …
          </button>
        ) : (
          <>
            <span>Wirklich alle Ampeln und Prüfungsergebnisse löschen? Das lässt sich nicht rückgängig machen.</span>
            <button
              type="button"
              className="btn small danger"
              onClick={() => {
                reset();
                setConfirmReset(false);
              }}
            >
              Ja, löschen
            </button>
            <button type="button" className="btn small" onClick={() => setConfirmReset(false)}>
              Abbrechen
            </button>
          </>
        )}
      </div>
    </section>
  );
}
