/** Rechenaufgaben: Pot Odds, Stack in Big Blinds, M-Ratio (Konzept 4). */
import type { NumberQuestion } from '../data/types';
import type { Rng } from '../engine/cards';
import { genId, pickOne } from './common';

const fmt = (n: number) => n.toLocaleString('de-DE');
const fmt1 = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 1 });

/**
 * Pot Odds: benötigte Equity = Einsatz ÷ (Pot + Einsatz des Gegners + eigener Call).
 * Stufe 1: runde Zahlen und typische Einsatzgrößen · Stufe 2: krumme Zahlen
 */
export function generatePotOdds(rng: Rng, level: 1 | 2): NumberQuestion {
  let pot: number;
  let bet: number;
  if (level === 1) {
    const fractions: [number, number][] = [[1, 4], [1, 3], [1, 2], [2, 3], [3, 4], [1, 1], [2, 1]];
    const [num, den] = pickOne(rng, fractions);
    const k = den === 3 ? pickOne(rng, [3, 6, 9]) : 1 + Math.floor(rng() * 10);
    pot = 100 * k;
    bet = (pot * num) / den;
  } else {
    pot = 10 * (13 + Math.floor(rng() * 235)); // 130 … 2.470
    bet = 10 * (2 + Math.floor(rng() * Math.max(1, Math.floor((pot * 1.5) / 10) - 1)));
  }
  const total = pot + 2 * bet;
  const exact = (100 * bet) / total;
  const answer = Math.round(exact);
  return {
    id: genId('potodds'),
    chapter: 6,
    stoff: 'grund',
    points: 4,
    difficulty: level,
    type: 'number',
    question: `Im Pot liegen ${fmt(pot)}. Dein Gegner setzt ${fmt(bet)}. Wie viel Equity brauchst du mindestens für einen Call? (ganze Prozent)`,
    answer,
    tolerance: 1,
    unit: '%',
    explanation:
      `Du zahlst ${fmt(bet)}, um einen Pot von ${fmt(pot)} + ${fmt(bet)} + ${fmt(bet)} = ${fmt(total)} zu gewinnen. ` +
      `${fmt(bet)} ÷ ${fmt(total)} = ${fmt1(exact)} %, gerundet ${answer} %.` +
      (level === 1 ? ` Merkhilfe: ${betSizeHint(pot, bet)}` : ''),
    check: { kind: 'pot-odds', pot, bet },
    tags: ['generiert', 'pot-odds'],
  };
}

export function betSizeHint(pot: number, bet: number): string {
  const r = bet / pot;
  const table: [number, string][] = [
    [0.25, 'Viertel-Pot → rund 17 %.'],
    [1 / 3, 'Drittel-Pot → 20 %.'],
    [0.5, 'halber Pot → 25 %.'],
    [2 / 3, 'Zwei-Drittel-Pot → rund 29 %.'],
    [0.75, 'Dreiviertel-Pot → 30 %.'],
    [1, 'Pot-Bet → rund 33 %.'],
    [2, 'doppelter Pot → 40 %.'],
  ];
  return table.find(([x]) => Math.abs(x - r) < 1e-9)?.[1] ?? '';
}

const LEVELS: [number, number][] = [
  [25, 50], [50, 100], [75, 150], [100, 200], [150, 300], [200, 400], [300, 600], [400, 800], [500, 1000], [1000, 2000],
];

/** Stack in Big Blinds oder M-Ratio (abwechselnd zufällig). */
export function generateStack(rng: Rng): NumberQuestion {
  const [sb, bb] = pickOne(rng, LEVELS);
  if (rng() < 0.5) {
    const k = 3 + Math.floor(rng() * 78); // 3 … 80 BB
    const stack = k * bb;
    return {
      id: genId('stack'),
      chapter: 8,
      stoff: 'klasseT',
      points: 3,
      type: 'number',
      question: `Dein Stack: ${fmt(stack)}. Blinds ${fmt(sb)}/${fmt(bb)}. Wie viele Big Blinds hast du?`,
      answer: k,
      tolerance: 0,
      unit: 'BB',
      explanation:
        `${fmt(stack)} ÷ ${fmt(bb)} = ${k} Big Blinds.` +
        (k <= 15 ? ' Faustregel: Unter etwa 10–15 BB spielt man meist nur noch Push or Fold.' : ''),
      check: { kind: 'stack-bb', stack, bb },
      tags: ['generiert', 'stack-in-bb'],
    };
  }
  const players = 6 + Math.floor(rng() * 4); // 6 … 9
  const anteKind = pickOne(rng, ['keine', 'bb-ante', 'klassisch'] as const);
  const ante = anteKind === 'klassisch' ? bb / 10 : 0;
  const antePerRound = anteKind === 'bb-ante' ? bb : anteKind === 'klassisch' ? ante * players : 0;
  const stack = 25 * Math.round(((5 + rng() * 55) * bb) / 25);
  const m = Math.round((10 * stack) / (sb + bb + antePerRound)) / 10;
  const anteText =
    anteKind === 'keine'
      ? 'ohne Ante'
      : anteKind === 'bb-ante'
        ? `mit Big-Blind-Ante (${fmt(bb)})`
        : `mit Ante ${fmt1(ante)} pro Spieler, ${players} Spieler am Tisch`;
  const perRound = sb + bb + antePerRound;
  return {
    id: genId('mratio'),
    chapter: 8,
    stoff: 'klasseT',
    points: 4,
    type: 'number',
    question: `Dein Stack: ${fmt(stack)}. Blinds ${fmt(sb)}/${fmt(bb)} ${anteText}. Wie groß ist deine M-Ratio? (eine Nachkommastelle)`,
    answer: m,
    tolerance: 0.1,
    explanation:
      `Eine Runde kostet ${fmt(sb)} + ${fmt(bb)}${antePerRound ? ` + ${fmt1(antePerRound)} Ante` : ''} = ${fmt1(perRound)}. ` +
      `M = ${fmt(stack)} ÷ ${fmt1(perRound)} ≈ ${fmt1(m)} – so viele Umläufe überlebst du, ohne eine Hand zu spielen.`,
    check: { kind: 'm-ratio', stack, sb, bb, antePerRound },
    tags: ['generiert', 'm-ratio'],
  };
}
