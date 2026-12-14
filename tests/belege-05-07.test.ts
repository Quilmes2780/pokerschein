/**
 * Belege für die Zahlen in Kapitel 5 (Position & Preflop) und 7 (Postflop-Strategie).
 */
import { describe, expect, it } from 'vitest';
import { fullDeck, parseCards } from '../src/engine/cards';
import { evaluateBest, HandCategory } from '../src/engine/evaluator';
import { positionLongName, positionOf, positionOrder } from '../src/engine/positions';
import q05 from '../src/data/questions/05.json';
import q07 from '../src/data/questions/07.json';

type Q = { id: string; answer?: number; answers?: { text: string; correct: boolean }[] };
const byId = (list: Q[], id: string) => {
  const q = list.find((x) => x.id === id);
  if (!q) throw new Error(`${id} fehlt`);
  return q;
};
const correctText = (q: Q) => q.answers!.filter((a) => a.correct).map((a) => a.text);

describe('Kapitel 5', () => {
  it('05-010: nach Sitz 6 ist Sitz 7 dran, Sitz 7 ist der Lojack (9 Spieler, Button 1)', () => {
    expect(positionOf(9, 1, 2)).toBe('SB');
    expect(positionOf(9, 1, 3)).toBe('BB');
    expect(positionOf(9, 1, 4)).toBe('UTG');
    expect(positionLongName(positionOf(9, 1, 7))).toBe('Lojack');
    expect(correctText(byId(q05 as Q[], '05-010'))).toEqual(['Sitz 7 (Lojack)']);
  });

  it('05-011 / 05-012: Sitze der Blinds und des Helden passen zur Tischgrafik', () => {
    expect([positionOf(9, 9, 1), positionOf(9, 9, 2), positionOf(9, 9, 3), positionOf(9, 9, 9)]).toEqual(['SB', 'BB', 'UTG', 'BTN']);
    expect([positionOf(6, 6, 1), positionOf(6, 6, 2)]).toEqual(['SB', 'BB']);
  });

  it('05-013: Nach dem Hijack handeln am 9er-Tisch vor dem Flop noch 4 Spieler', () => {
    const order = positionOrder(9); // SB, BB, UTG, …, BTN
    const preflop = [...order.slice(2), order[0], order[1]]; // UTG zuerst, Blinds zuletzt
    const after = preflop.length - 1 - preflop.indexOf('HJ');
    expect(after).toBe(4);
    expect(byId(q05 as Q[], '05-013').answer).toBe(after);
  });

  it('05-014: 2,5 × 200 = 500', () => {
    expect(2.5 * 200).toBe(500);
    expect(byId(q05 as Q[], '05-014').answer).toBe(500);
  });

  it('05-020: Under the Gun am 9er-Tisch sitzen noch 8 Spieler hinter dir', () => {
    const order = positionOrder(9);
    const preflop = [...order.slice(2), order[0], order[1]];
    expect(preflop[0]).toBe('UTG');
    expect(preflop.length - 1).toBe(8);
  });
});

describe('Kapitel 7', () => {
  it('07-009: Ah 5h auf Kh 9h 3c hat neun Outs zum Flush (oder besser)', () => {
    const known = parseCards('Ah 5h Kh 9h 3c');
    const outs = fullDeck().filter(
      (c) => !known.some((k) => k.rank === c.rank && k.suit === c.suit) && evaluateBest([...known, c]).category >= HandCategory.Flush,
    );
    expect(outs).toHaveLength(9);
    expect(outs.every((c) => c.suit === 'h')).toBe(true);
  });

  it('07-013: Im 6er-Tisch mit Button 6 ist Sitz 2 der Big Blind', () => {
    expect(positionOf(6, 6, 2)).toBe('BB');
  });

  it('07-012: Button auf Sitz 4, Blinds auf 5 und 6', () => {
    expect([positionOf(6, 4, 4), positionOf(6, 4, 5), positionOf(6, 4, 6)]).toEqual(['BTN', 'SB', 'BB']);
  });

  it('07-014: halber Pot von 1.200 = 600', () => {
    expect(1200 / 2).toBe(600);
    expect(byId(q07 as Q[], '07-014').answer).toBe(600);
  });

  it('07-015: zwei Drittel von 900 = 600', () => {
    expect((900 / 3) * 2).toBe(600);
    expect(byId(q07 as Q[], '07-015').answer).toBe(600);
  });
});
