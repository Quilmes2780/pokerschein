/**
 * „Wer gewinnt?" (Konzept 4): Zufallsboard + 2–4 Hände.
 * Stufe 1: alle Hände in verschiedenen Handklassen
 * Stufe 2: Gewinner und Zweiter in derselben Handklasse – Kicker bzw. Ränge entscheiden
 * Stufe 3: Fallen – Split/Board spielt, Wheel, Flush gegen Flush
 *
 * Zwei Spieler: Einfachauswahl mit „Split-Pot". Drei oder vier Spieler: alle Gewinner ankreuzen.
 */
import type { ChoiceQuestion } from '../data/types';
import { type Card, type Rng, ranksToString } from '../engine/cards';
import { HandCategory, type HandResult, determineWinners, evaluateBest, handClassNameDe } from '../engine/evaluator';
import { attempt, deal, genId, handText, joinDe, str } from './common';

export function generateWinner(rng: Rng, level: 1 | 2 | 3): ChoiceQuestion {
  const players = level === 1 ? 2 + Math.floor(rng() * 2) : 2 + Math.floor(rng() * 3); // L1: 2–3, sonst 2–4
  const found = attempt(rng, (r) => {
    const cards = deal(r, 5 + players * 2);
    const board = cards.slice(0, 5);
    const hands = Array.from({ length: players }, (_, i) => cards.slice(5 + i * 2, 7 + i * 2));
    const sd = determineWinners(board, hands);
    const evals = sd.players.map((p) => p.hand);
    const ranked = [...evals].sort((a, b) => b.score - a.score);

    if (level === 1) {
      if (new Set(evals.map((e) => e.category)).size !== evals.length) return null;
      if (ranked[0].category === HandCategory.HighCard) return null;
    } else if (level === 2) {
      if (sd.winners.length !== 1 || ranked[0].category !== ranked[1].category) return null;
      if (ranked[0].category === HandCategory.HighCard && r() < 0.7) return null; // nicht zu viele Höchste-Karte-Duelle
    } else {
      const split = sd.winners.length > 1;
      const wheel = evals.some(
        (e) => (e.category === HandCategory.Straight || e.category === HandCategory.StraightFlush) && e.ranks[0] === 5,
      );
      const flushVsFlush = evals.filter((e) => e.category === HandCategory.Flush).length >= 2;
      if (!split && !wheel && !flushVsFlush) return null;
    }
    return { board, hands, evals, winners: sd.winners };
  });
  return build(found.board, found.hands, found.evals, found.winners, level);
}

function build(board: Card[], hands: Card[][], evals: HandResult[], winners: number[], level: 1 | 2 | 3): ChoiceQuestion {
  const n = hands.length;
  const split = winners.length > 1;
  const names = winners.map((w) => `Spieler ${w + 1}`);

  const lines = evals.map((e, i) => `Spieler ${i + 1}: ${handText(e)}.`);
  let verdict: string;
  if (split) {
    const boardBest = evaluateBest(board);
    const boardPlays = boardBest.score === evals[winners[0]].score;
    verdict =
      `Split-Pot: ${joinDe(names)} haben dieselbe Fünferhand (${ranksToString(evals[winners[0]].cards)}).` +
      (boardPlays ? ' Das Board spielt – keine eigene Karte verbessert es.' : ' Farben haben im Hold’em keinen Rang.');
  } else {
    const w = winners[0];
    const others = evals.map((e, i) => ({ e, i })).filter((x) => x.i !== w).sort((a, b) => b.e.score - a.e.score);
    const runnerUp = others[0];
    if (runnerUp.e.category !== evals[w].category) {
      verdict = `Spieler ${w + 1} gewinnt: ${handClassNameDe(evals[w])} schlägt ${handClassNameDe(runnerUp.e)}.`;
    } else {
      verdict =
        `Spieler ${w + 1} gewinnt: Beide besten Hände sind ${handClassNameDe(evals[w])}, verglichen wird Karte für Karte – ` +
        `${ranksToString(evals[w].cards)} schlägt ${ranksToString(runnerUp.e.cards)}.`;
    }
  }

  const multi = n > 2;
  const answers: ChoiceQuestion['answers'] = hands.map((_, i) => ({
    text: `Spieler ${i + 1}`,
    correct: multi ? winners.includes(i) : !split && winners[0] === i,
    result: i + 1,
  }));
  if (!multi) answers.push({ text: 'Split-Pot', correct: split, result: 'split' });

  return {
    id: genId('wer'),
    chapter: 2,
    stoff: 'grund',
    points: 5,
    showdownError: true,
    difficulty: level,
    type: multi ? 'multi' : 'single',
    question: multi ? 'Wer gewinnt? Bei Split-Pot alle Gewinner ankreuzen.' : 'Wer gewinnt?',
    cards: { board: str(board), villain: hands.map(str) },
    answers,
    explanation: [...lines, verdict].join(' '),
    tags: ['generiert', 'wer-gewinnt'],
  };
}
