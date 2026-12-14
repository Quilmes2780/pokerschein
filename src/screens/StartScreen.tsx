import { ALL_QUESTIONS, questionsOfChapter } from '../data/questions';
import { CHAPTERS } from '../data/types';
import { navigate } from '../router';
import { useSettings } from '../state/settings';

export function StartScreen() {
  return (
    <div className="page">
      <header className="page-header hero">
        <h1>Der Pokerschein</h1>
        <p className="subtitle">Theorieprüfung No-Limit Texas Hold'em</p>
      </header>
      <section className="sheet menu">
        <button type="button" className="menu-item" onClick={() => navigate('/lernen')}>
          <strong>Lernmodus nach Themen</strong>
          <span>{ALL_QUESTIONS.length} Fragen in 12 Kapiteln, Erklärung nach jeder Antwort</span>
        </button>
        <div className="menu-item disabled" aria-disabled="true">
          <strong>Prüfungssimulation</strong>
          <span>kommt in Phase 3</span>
        </div>
        <div className="menu-item disabled" aria-disabled="true">
          <strong>Trainingsplatz</strong>
          <span>kommt in Phase 4</span>
        </div>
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
            const n = questionsOfChapter(c.nr).length;
            return (
              <li key={c.nr}>
                <button type="button" className="chapter-item" disabled={n === 0} onClick={() => navigate(`/lernen/${c.nr}`)}>
                  <span className="chapter-nr">{String(c.nr).padStart(2, '0')}</span>
                  <span className="chapter-title">{c.title}</span>
                  {c.stoff === 'klasseT' && <span className="badge">Klasse T</span>}
                  <span className="chapter-count">{n} Fragen</span>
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
    </section>
  );
}
