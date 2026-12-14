/**
 * „Hände sortieren" (Fragetyp order mit Karten): vier Fünferhände nach Stärke ordnen.
 * Stufe 1: vier verschiedene Handklassen · Stufe 2: mindestens zwei Hände in derselben Klasse
 */
import type { OrderQuestion } from '../data/types';
import { type Card, type Rng, shuffledDeck } from '../engine/cards';
import { type HandResult, evaluate5 } from '../engine/evaluator';
import { attempt, genId, handText, str } from './common';

const LABELS = ['Hand A', 'Hand B', 'Hand C', 'Hand D'];

export function generateSortHands(rng: Rng, level: 1 | 2): OrderQuestion {
  const hands = attempt(
    rng,
    (r) => {
      const deck = shuffledDeck(r);
      const hs: { cards: Card[]; e: HandResult }[] = [];
      for (let i = 0; i < 4; i++) {
        const cards = deck.slice(i * 5, i * 5 + 5);
        hs.push({ cards, e: evaluate5(cards) });
      }
      const scores = new Set(hs.map((h) => h.e.score));
      if (scores.size !== 4) return null; // keine Gleichstände
      const cats = new Set(hs.map((h) => h.e.category));
      if (level === 1 && cats.size !== 4) return null;
      if (level === 2 && cats.size === 4) return null;
      return hs;
    },
    500_000,
  );
  // Buchstaben zufällig vergeben, damit „A" nicht immer die stärkste ist
  const labeled = hands.map((h, i) => ({ ...h, label: LABELS[i] }));
  const sorted = [...labeled].sort((a, b) => b.e.score - a.e.score);
  return {
    id: genId('sortieren'),
    chapter: 2,
    stoff: 'grund',
    points: 5,
    showdownError: true,
    difficulty: level,
    type: 'order',
    question: 'Sortiere die Hände von stark nach schwach.',
    items: sorted.map((h) => h.label),
    itemCards: sorted.map((h) => str(h.cards)),
    explanation: sorted.map((h, i) => `${i + 1}. ${h.label}: ${handText(h.e)}`).join(' · '),
    tags: ['generiert', 'sortieren'],
  };
}
