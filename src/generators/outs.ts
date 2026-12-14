/**
 * „Outs zählen (Turn → River)" (Konzept 4): eigene Hand, Gegnerhand offen, vier Boardkarten.
 * Gezählt wird exakt über alle 44 restlichen Karten, Split-Karten separat ausgewiesen.
 * Stufe 1: reine Flush-/Straßen-Draws – genau die Karten, die den Draw vervollständigen, gewinnen
 * Stufe 2: mit „vergifteten" Outs – manche Draw-Karten helfen dem Gegner mehr
 */
import type { NumberQuestion } from '../data/types';
import { type Card, type Rng, cardIndex, cardNameDe, fullDeck } from '../engine/cards';
import { HandCategory, describeHand, evaluateBest } from '../engine/evaluator';
import { countOuts, scoreBest } from '../engine/equity';
import { attempt, deal, genId, str } from './common';

const STRAIGHT_SCORE_MIN = (() => {
  // kleinster Score einer Straße: Kategorie 4, Ränge [5]
  let s = HandCategory.Straight;
  for (let i = 0; i < 5; i++) s = s * 15 + (i === 0 ? 5 : 0);
  return s;
})();

/** River-Karten, mit denen hero mindestens eine Straße bekommt (der „Draw"). */
function drawCards(hero: Card[], board: Card[], rest: Card[]): Card[] {
  return rest.filter((c) => scoreBest([...hero, ...board, c]) >= STRAIGHT_SCORE_MIN);
}

const names = (cs: readonly Card[]) => cs.map(cardNameDe).join(', ');

export function generateOuts(rng: Rng, level: 1 | 2): NumberQuestion {
  const found = attempt(rng, (r) => {
    const cards = deal(r, 8);
    const hero = cards.slice(0, 2);
    const villain = cards.slice(2, 4);
    const board = cards.slice(4, 8);
    const heroNow = scoreBest([...hero, ...board]);
    const villainNow = scoreBest([...villain, ...board]);
    if (heroNow >= villainNow) return null; // hero muss am Turn hinten liegen
    if (heroNow >= STRAIGHT_SCORE_MIN) return null; // hero hat noch keine Straße oder besser
    const used = new Set(cards.map(cardIndex));
    const rest = fullDeck().filter((c) => !used.has(cardIndex(c)));
    const draws = drawCards(hero, board, rest);
    if (draws.length === 0) return null;
    const outs = countOuts(hero, villain, board);
    const winSet = new Set(outs.wins.map(cardIndex));
    const drawSet = new Set(draws.map(cardIndex));
    const poisoned = draws.filter((c) => !winSet.has(cardIndex(c)));
    if (level === 1) {
      if (outs.splits.length > 0) return null;
      if (winSet.size !== drawSet.size || [...winSet].some((i) => !drawSet.has(i))) return null;
    } else {
      if (poisoned.length === 0 || outs.wins.length === 0) return null;
    }
    return { hero, villain, board, outs, draws, poisoned };
  });

  const { hero, villain, board, outs, poisoned } = found;
  const villainHand = evaluateBest([...villain, ...board]);
  const parts = [
    `Der Gegner liegt vorn (${describeHand(villainHand)}).`,
    `Du gewinnst am River mit ${outs.wins.length} von 44 Karten: ${names(outs.wins)}.`,
  ];
  if (poisoned.length > 0)
    parts.push(
      `Vergiftet sind ${poisoned.length === 1 ? 'eine Karte' : `${poisoned.length} Karten`} (${names(poisoned)}): ` +
        'Sie vervollständigen zwar deinen Draw, verbessern aber auch den Gegner mindestens gleich stark.',
    );
  if (outs.splits.length > 0) parts.push(`Split statt Sieg gäbe es mit ${names(outs.splits)} – das zählt hier nicht mit.`);
  parts.push(`Trefferchance am River: ${outs.wins.length} ÷ 44 ≈ ${(Math.round((outs.wins.length / 44) * 1000) / 10).toLocaleString('de-DE')} %.`);

  return {
    id: genId('outs'),
    chapter: 3,
    stoff: 'grund',
    points: 4,
    difficulty: level,
    type: 'number',
    question: 'Turn: Wie viele River-Karten lassen dich allein gewinnen? (Split zählt nicht.)',
    cards: { hero: str(hero), villain: [str(villain)], board: str(board) },
    answer: outs.wins.length,
    tolerance: 0,
    unit: 'Outs',
    explanation: parts.join(' '),
    check: { kind: 'outs', hero: str(hero), villain: str(villain), board: str(board) },
    tags: ['generiert', 'outs'],
  };
}
