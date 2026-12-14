/** „Handklasse benennen" (Konzept 4): Hand + Board → Auswahl aus den zehn Handklassen. */
import type { ChoiceQuestion } from '../data/types';
import type { Card, Rng } from '../engine/cards';
import { HAND_CLASS_NAMES_DE, type HandClass, evaluateBest, handClass } from '../engine/evaluator';
import { attempt, deal, genId, handText, str } from './common';

const ORDER: HandClass[] = [
  'royal-flush',
  'straight-flush',
  'four-of-a-kind',
  'full-house',
  'flush',
  'straight',
  'three-of-a-kind',
  'two-pair',
  'one-pair',
  'high-card',
];

const WITH_ARTICLE: Record<HandClass, string> = {
  'royal-flush': 'ein Royal Flush',
  'straight-flush': 'ein Straight Flush',
  'four-of-a-kind': 'ein Vierling',
  'full-house': 'ein Full House',
  flush: 'ein Flush',
  straight: 'eine Straße',
  'three-of-a-kind': 'ein Drilling',
  'two-pair': '„Zwei Paare“',
  'one-pair': '„Ein Paar“',
  'high-card': '„Höchste Karte“ – keine Kombination',
};

export function generateHandClass(rng: Rng): ChoiceQuestion {
  // Seltene Klassen gezielt häufiger: zuerst eine Zielklasse ziehen, dann passend suchen.
  // Royal und Straight Flush sind per Zufall extrem selten, daher nur selten als Ziel.
  const weights: [HandClass, number][] = [
    ['high-card', 1], ['one-pair', 2], ['two-pair', 2], ['three-of-a-kind', 2], ['straight', 2],
    ['flush', 2], ['full-house', 2], ['four-of-a-kind', 1], ['straight-flush', 0.3], ['royal-flush', 0.1],
  ];
  const total = weights.reduce((s, [, w]) => s + w, 0);
  let x = rng() * total;
  let target: HandClass = 'one-pair';
  for (const [c, w] of weights) {
    if ((x -= w) < 0) {
      target = c;
      break;
    }
  }
  const { hero, board, h } = attempt(
    rng,
    (r) => {
      const cards = target === 'royal-flush' || target === 'straight-flush' ? forcedStraightFlush(r, target) : deal(r, 7);
      const h = evaluateBest(cards);
      return handClass(h) === target ? { hero: cards.slice(0, 2), board: cards.slice(2), h } : null;
    },
    200_000,
  );
  const name = HAND_CLASS_NAMES_DE[handClass(h)];
  return {
    id: genId('klasse'),
    chapter: 2,
    stoff: 'grund',
    points: 4,
    type: 'single',
    question: 'Welche Handklasse hast du (beste Fünferhand aus Hand und Board)?',
    cards: { hero: str(hero), board: str(board) },
    answers: ORDER.map((c) => ({ text: HAND_CLASS_NAMES_DE[c], correct: HAND_CLASS_NAMES_DE[c] === name })),
    explanation: `Deine beste Fünferhand: ${handText(h)}. Das ist ${WITH_ARTICLE[handClass(h)]}.`,
    check: { kind: 'hand-class' },
    tags: ['generiert', 'handklasse'],
  };
}

/** Baut sieben Karten mit (Royal/Straight) Flush ein, Rest zufällig – damit die seltene Klasse überhaupt vorkommt. */
function forcedStraightFlush(rng: Rng, target: 'royal-flush' | 'straight-flush') {
  const suits = ['s', 'h', 'd', 'c'] as const;
  const suit = suits[Math.floor(rng() * 4)];
  const high = target === 'royal-flush' ? 14 : 5 + Math.floor(rng() * 9); // 5…13
  const ranks = high === 5 ? [14, 2, 3, 4, 5] : [high - 4, high - 3, high - 2, high - 1, high];
  const sf = ranks.map((rank) => ({ rank, suit }) as Card);
  const rest = deal(rng, 2, sf);
  // gemischt verteilen: zwei Zufallsplätze für die eigenen Karten
  const all = [...sf, ...rest];
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all;
}
