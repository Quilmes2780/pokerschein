import { type Card, type Rng, cardToString, ranksToString, shuffledDeck } from '../engine/cards';
import { type HandResult, describeHand } from '../engine/evaluator';

/** Zieht n Karten aus einem frisch gemischten Deck (optional ohne bestimmte Karten). */
export function deal(rng: Rng, n: number, exclude: readonly Card[] = []): Card[] {
  return shuffledDeck(rng, exclude).slice(0, n);
}

export const str = (cs: readonly Card[]) => cs.map(cardToString);

/** Wiederholt einen Versuch, bis er ein Ergebnis liefert (Ablehnungsverfahren). */
export function attempt<T>(rng: Rng, fn: (rng: Rng) => T | null, maxTries = 20_000): T {
  for (let i = 0; i < maxTries; i++) {
    const r = fn(rng);
    if (r !== null) return r;
  }
  throw new Error('Generator hat nach vielen Versuchen keine passende Aufgabe gefunden.');
}

export const pickOne = <T>(rng: Rng, xs: readonly T[]): T => xs[Math.floor(rng() * xs.length)];

/** „Straße 5-6-7-8-9" bzw. „Zwei Paare: Damen und Neunen, Kicker König (Q-Q-9-9-K)" */
export function handText(h: HandResult): string {
  return `${describeHand(h)} (${ranksToString(h.cards)})`;
}

/** Fortlaufende IDs für generierte Aufgaben. */
let counter = 0;
export function genId(kind: string): string {
  counter = (counter + 1) % 1_000_000;
  return `G-${kind}-${counter}`;
}

export function joinDe(items: readonly string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} und ${items[items.length - 1]}`;
}
