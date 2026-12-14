import type { PickCardsQuestion } from '../data/types';
import { PlayingCard } from './PlayingCard';
import { useSettings } from '../state/settings';

/**
 * „Beste fünf Karten" (Fragetyp pick-cards): Hand und Board anklicken, höchstens fünf.
 * Tasten 1–7 schalten die Karten in Anzeigereihenfolge um (erst Board 1–5, dann eigene Hand 6–7).
 * Nach dem Abgeben: gewertete Karten hervorgehoben, übrige abgeblendet.
 */
export function pickOrder(q: PickCardsQuestion): string[] {
  return [...q.cards.board, ...q.cards.hero];
}

export function togglePick(picked: readonly string[], card: string): string[] {
  if (picked.includes(card)) return picked.filter((c) => c !== card);
  if (picked.length >= 5) return [...picked];
  return [...picked, card];
}

/** Lösung, die zur Auswahl passt (bei richtiger Antwort), sonst die erste. */
export function shownSolution(q: PickCardsQuestion, picked: readonly string[]): string[] {
  const key = (cs: readonly string[]) => [...cs].sort().join(' ');
  return q.solutions.find((s) => key(s) === key(picked)) ?? q.solutions[0];
}

export function PickCards({
  q,
  picked,
  onChange,
  submitted,
}: {
  q: PickCardsQuestion;
  picked: string[];
  onChange: (picked: string[]) => void;
  submitted: boolean;
}) {
  const { fourColor, indexStyle, animations } = useSettings();
  const solution = submitted ? shownSolution(q, picked) : [];
  let key = 0;
  const card = (c: string) => {
    const k = ++key;
    const isPicked = picked.includes(c);
    const inSolution = solution.includes(c);
    return (
      <div key={c} className={`pick-slot ${submitted && isPicked && !inSolution ? 'pick-wrong' : ''}`}>
        <PlayingCard
          card={c}
          width={72}
          fourColor={fourColor}
          indexStyle={indexStyle}
          selected={!submitted && isPicked}
          highlighted={submitted && inSolution}
          dimmed={submitted && !inSolution}
          animateDelay={animations && !submitted ? k * 60 : null}
          onClick={submitted ? undefined : () => onChange(togglePick(picked, c))}
        />
        <span className="pick-key" aria-hidden="true">
          {k}
        </span>
      </div>
    );
  };
  return (
    <div className="pick-cards q-cards" key={q.id}>
      <div className="q-cards-group board-group">
        <span className="q-cards-label">Board</span>
        <div className="card-row">{q.cards.board.map(card)}</div>
      </div>
      <div className="q-cards-group">
        <span className="q-cards-label">Deine Hand</span>
        <div className="card-row">{q.cards.hero.map(card)}</div>
      </div>
      <p className="pick-count" aria-live="polite">
        {submitted ? 'Hervorgehoben: die beste Fünferhand.' : `${picked.length} von 5 Karten gewählt`}
      </p>
    </div>
  );
}
