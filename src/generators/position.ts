/** „Position benennen" (Konzept 4): Tisch mit 6–10 Sitzen, Button markiert, ein Sitz hervorgehoben. */
import type { ChoiceQuestion } from '../data/types';
import { type Rng, shuffle } from '../engine/cards';
import { positionLongName, positionOf, positionOrder } from '../engine/positions';
import { genId } from './common';

export function generatePosition(rng: Rng): ChoiceQuestion {
  const seats = 6 + Math.floor(rng() * 5); // 6 … 10
  const button = 1 + Math.floor(rng() * seats);
  const hero = 1 + Math.floor(rng() * seats);
  const correct = positionLongName(positionOf(seats, button, hero));
  const all = positionOrder(seats).map(positionLongName);
  const distractors = shuffle(
    all.filter((n) => n !== correct),
    rng,
  ).slice(0, 3);
  const options = shuffle([correct, ...distractors], rng);
  // Reihenfolge im Uhrzeigersinn ab dem Small Blind mit Sitznummern
  const listing = positionOrder(seats)
    .map((p, i) => `${positionLongName(p)} (Sitz ${((button + i) % seats) + 1})`)
    .join(' · ');
  return {
    id: genId('position'),
    chapter: 5,
    stoff: 'grund',
    points: 3,
    type: 'table',
    question: `Tisch mit ${seats} Spielern, der Button liegt auf Sitz ${button}. Wie heißt die Position des markierten Sitzes?`,
    table: { seats, button, hero, ask: 'position' },
    answers: options.map((text) => ({ text, correct: text === correct })),
    explanation:
      `Im Uhrzeigersinn ab dem Small Blind (links vom Button): ${listing}. Der markierte Sitz ${hero} ist ${correct}.`,
    tip: 'Merkhilfe: Vom Button rückwärts heißen die Plätze Cutoff, Hijack, Lojack; nach dem Big Blind kommt immer Under the Gun.',
    tags: ['generiert', 'position'],
  };
}
