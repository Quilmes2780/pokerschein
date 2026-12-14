/**
 * Belege für die Zahlen der Fragen 03-011 … 03-022 und 06-005 … 06-022 (Kapitel 3 und 6).
 * Exakt per Aufzählung (choose, countOuts, exactEquity); Preflop-Spannen über alle Farbvarianten.
 */
import { describe, expect, it } from 'vitest';
import { type Card, type Rank, fullDeck, parseCards } from '../src/engine/cards';
import { evaluateBest, HandCategory } from '../src/engine/evaluator';
import { choose, countOuts, exactEquity } from '../src/engine/equity';
import { suitVariants } from './helpers';

const pct = (x: number) => x * 100;
const needed = (pot: number, bet: number) => bet / (pot + 2 * bet);
const isKnown = (known: Card[], c: Card) => known.some((k) => k.rank === c.rank && k.suit === c.suit);
const unseen = (known: string) => {
  const k = parseCards(known);
  return fullDeck().filter((c) => !isKnown(k, c));
};
/** Flop → River: Wahrscheinlichkeit, mit n Outs mindestens einmal zu treffen (47 unbekannte Karten). */
const flopToRiver = (outs: number) => 1 - choose(47 - outs, 2) / choose(47, 2);
const outsOf = (hero: string, villain: string, board: string) => countOuts(parseCards(hero), parseCards(villain), parseCards(board));

describe('Kapitel 3: Kombinatorik und Blocker', () => {
  it('03-011: A-K ohne Blocker 16, mit einem Ass in der Hand 12', () => {
    expect(4 * 4).toBe(16);
    const rest = unseen('As Qd');
    const aces = rest.filter((c) => c.rank === 14).length;
    const kings = rest.filter((c) => c.rank === 13).length;
    expect(aces * kings).toBe(12);
  });

  it('03-012: Ein Ass auf dem Board, keines in der Hand → 3 Kombinationen A-A (vorher 6)', () => {
    const rest = unseen('Kd Ks Ah 7c 2d');
    expect(choose(rest.filter((c) => c.rank === 14).length, 2)).toBe(3);
    expect(choose(4, 2)).toBe(6);
  });

  it('03-013: irgendein Pocket Pair = 78 von 1.326 = 1/17 ≈ 5,9 %', () => {
    expect(13 * choose(4, 2)).toBe(78);
    expect(choose(52, 2) / 78).toBe(17);
    expect(pct(78 / 1326)).toBeCloseTo(5.9, 1);
    // falsche Optionen: bestimmtes Paar 1/221 ≈ 0,45 %
    expect(pct(6 / 1326)).toBeCloseTo(0.45, 2);
  });

  it('03-020: K-K in der Hand → 1 Kombination K-K; 78 Paar-Kombos; ein Ass in der Hand → 3 Kombos A-A; offsuit 12', () => {
    expect(choose(2, 2)).toBe(1);
    expect(13 * 6).toBe(78);
    expect(choose(3, 2)).toBe(3);
    expect(4 * 4 - 4).toBe(12);
  });
});

describe('Kapitel 3: Outs und Trefferchancen', () => {
  it('03-014: 9h 8h gegen As Ad auf 7h 6c 2h Ks → 15 Outs (9 Herz + 3 Zehnen + 3 Fünfen)', () => {
    const r = outsOf('9h 8h', 'As Ad', '7h 6c 2h Ks');
    expect(r.wins).toHaveLength(15);
    expect(r.wins.filter((c) => c.suit === 'h')).toHaveLength(9);
    expect(r.wins.filter((c) => c.suit !== 'h' && (c.rank === 10 || c.rank === 5))).toHaveLength(6);
  });

  it('03-015: Ah Kh gegen 7s 7c auf 7d Qh 4h 2s → 7 Outs (Herz-Sieben und Herz-Zwei helfen dem Set)', () => {
    const r = outsOf('Ah Kh', '7s 7c', '7d Qh 4h 2s');
    expect(r.wins).toHaveLength(7);
    const hearts = unseen('Ah Kh 7s 7c 7d Qh 4h 2s').filter((c) => c.suit === 'h');
    expect(hearts).toHaveLength(9);
    const notWinning = hearts.filter((h) => !r.wins.some((w) => w.rank === h.rank && w.suit === h.suit));
    expect(notWinning.map((c) => c.rank).sort((a, b) => a - b)).toEqual([2, 7]);
  });

  it('03-016: 15 Outs Flop → River exakt ≈ 54,1 % (Vierer-Regel: 60 %)', () => {
    expect(15 * 4).toBe(60);
    expect(choose(47 - 15, 2)).toBe(choose(32, 2));
    expect(pct(flopToRiver(15))).toBeCloseTo(54.1, 1);
    expect(pct(flopToRiver(15))).toBeLessThan(55);
  });

  it('03-017: 8 ÷ 46 ≈ 17,4 %; Gutshot Flop → River ≈ 16,5 %; Flush-Draw ≈ 35 %', () => {
    expect(pct(8 / 46)).toBeCloseTo(17.4, 1);
    expect(pct(flopToRiver(4))).toBeCloseTo(16.5, 1);
    expect(pct(flopToRiver(9))).toBeCloseTo(35, 0);
    expect(pct(flopToRiver(9))).toBeLessThan(50);
  });

  it('03-021: 8h 7h auf 9s 6d Kc → 8 Straßen-Outs; 8 × 4 = 32 %; exakt ≈ 31,5 %', () => {
    const known = parseCards('8h 7h 9s 6d Kc');
    const outs = unseen('8h 7h 9s 6d Kc').filter((c) => evaluateBest([...known, c]).category >= HandCategory.Straight);
    expect(outs).toHaveLength(8);
    expect(8 * 4).toBe(32);
    expect(pct(flopToRiver(8))).toBeCloseTo(31.5, 1);
    // Gegenprobe: exakte Aufzählung aller Turn-River-Paare
    const rest = unseen('8h 7h 9s 6d Kc');
    let hit = 0;
    let all = 0;
    for (let i = 0; i < rest.length; i++)
      for (let j = i + 1; j < rest.length; j++) {
        all++;
        if (evaluateBest([...known, rest[i], rest[j]]).category >= HandCategory.Straight) hit++;
      }
    expect(all).toBe(choose(47, 2));
    // Straße oder besser (inkl. seltener Zufallstreffer ohne Out) – mindestens die 8-Outs-Treffer
    expect(hit).toBeGreaterThanOrEqual(choose(47, 2) - choose(39, 2));
  });

  it('03-022: Ah Kd auf 8c 5s 2h → 6 Outs für ein Ass- oder Königspaar, 6 ÷ 47 ≈ 12,8 %', () => {
    const rest = unseen('Ah Kd 8c 5s 2h');
    expect(rest).toHaveLength(47);
    expect(rest.filter((c) => c.rank === 14 || c.rank === 13)).toHaveLength(6);
    expect(pct(6 / 47)).toBeCloseTo(12.8, 1);
  });
});

describe('Kapitel 3: Preflop-Duelle (exakte Aufzählung aller 1.712.304 Boards)', () => {
  const range = (r1: [Rank, Rank], r2: [Rank, Rank], filter?: (a: Card[], b: Card[]) => boolean) => {
    const rs = suitVariants(r1, r2, filter).map(({ a, b }) => exactEquity([a, b]));
    for (const r of rs) expect(r.boards).toBe(choose(48, 5));
    const eq = rs.map((r) => pct(r.equity[0]));
    return [Math.min(...eq), Math.max(...eq)];
  };

  it('03-018: J-J gegen 7-7 je nach Farben 80,2 % bis 81,6 % Equity (≈ 4 : 1)', () => {
    const [lo, hi] = range([11, 11], [7, 7]);
    expect(lo).toBeGreaterThanOrEqual(80.15);
    expect(lo).toBeLessThan(80.25);
    expect(hi).toBeGreaterThanOrEqual(81.55);
    expect(hi).toBeLessThan(81.65);
  }, 120_000);

  it('03-019: 2-2 gegen A-K offsuit je nach Farben 52,3 % bis 53,0 % Equity', () => {
    const [lo, hi] = range([2, 2], [14, 13], (_a, b) => b[0].suit !== b[1].suit);
    expect(lo).toBeGreaterThanOrEqual(52.25);
    expect(lo).toBeLessThan(52.35);
    expect(hi).toBeGreaterThanOrEqual(52.95);
    expect(hi).toBeLessThan(53.05);
  }, 120_000);
});

describe('Kapitel 6: Pot Odds, Equity, EV', () => {
  it('06-005: Pot 100, Bet 75 → 30 %', () => expect(pct(needed(100, 75))).toBe(30));
  it('06-006: Pot 300, Bet 200 → 28,6 % ≈ 29 %', () => {
    expect(pct(needed(300, 200))).toBeCloseTo(28.6, 1);
    expect(Math.round(pct(needed(300, 200)))).toBe(29);
  });
  it('06-007: Pot 60, Bet 20 → 20 %', () => expect(pct(needed(60, 20))).toBe(20));

  it('06-008: EV = 0,3 × 150 − 0,7 × 50 = 0,3 × 200 − 50 = +10', () => {
    expect(0.3 * 150 - 0.7 * 50).toBeCloseTo(10, 9);
    expect(0.3 * 200 - 50).toBeCloseTo(10, 9);
    expect(0.3 * 150).toBeCloseTo(45, 9);
    expect(0.7 * 50).toBeCloseTo(35, 9);
  });

  it('06-009: Pot 300, Bet 100 → 4 : 1 = 20 %', () => {
    expect((300 + 100) / 100).toBe(4);
    expect(pct(needed(300, 100))).toBe(20);
  });

  it('06-010 / 06-021: halber Pot 25 %, Pot ≈ 33 %, doppelter Pot 40 %, nie 50 %', () => {
    expect(pct(needed(100, 50))).toBe(25);
    expect(pct(needed(100, 100))).toBeCloseTo(33.3, 1);
    expect(pct(needed(100, 200))).toBe(40);
    expect(pct(needed(100, 1e9))).toBeLessThan(50);
    // monoton steigend
    expect(needed(100, 200)).toBeGreaterThan(needed(100, 100));
  });

  it('06-011: Jh Th gegen Qh Kd auf Qs 9d 3c 2h → 7 Outs (3 Könige + 4 Achten)', () => {
    const r = outsOf('Jh Th', 'Qh Kd', 'Qs 9d 3c 2h');
    expect(r.wins).toHaveLength(7);
    expect(r.wins.filter((c) => c.rank === 13)).toHaveLength(3);
    expect(r.wins.filter((c) => c.rank === 8)).toHaveLength(4);
  });

  it('06-012: Pot 100, Bet 25 → 16,7 % (≈ 17 %); 9 Outs ÷ 46 ≈ 19,6 %', () => {
    expect(pct(needed(100, 25))).toBeCloseTo(16.7, 1);
    expect(pct(9 / 46)).toBeCloseTo(19.6, 1);
    const hearts = unseen('Kh Jh Ah 8h 4c 2s').filter((c) => c.suit === 'h');
    expect(hearts).toHaveLength(9);
  });

  it('06-013: Pot 100, All-in 100 → 33,3 %; 8 Outs Flop → River ≈ 31,5 %', () => {
    expect(pct(needed(100, 100))).toBeCloseTo(33.3, 1);
    expect(pct(flopToRiver(8))).toBeCloseTo(31.5, 1);
    const known = parseCards('8c 7d 9s 6h Kd');
    expect(unseen('8c 7d 9s 6h Kd').filter((c) => evaluateBest([...known, c]).category >= HandCategory.Straight)).toHaveLength(8);
  });

  it('06-014: 6d 5d gegen Kc Ks auf Kd 7c 4d 2h → 13 Outs von 44 ≈ 29,5 %; Pot 200, All-in 100 → 25 %', () => {
    const r = outsOf('6d 5d', 'Kc Ks', 'Kd 7c 4d 2h');
    expect(r.total).toBe(44);
    expect(r.wins).toHaveLength(13);
    expect(pct(13 / 44)).toBeCloseTo(29.5, 1);
    expect(pct(needed(200, 100))).toBe(25);
    // falsche Option: 15 Outs ÷ 44 ≈ 34 %
    expect(Math.round(pct(15 / 44))).toBe(34);
    // Karo-Zwei und Karo-Sieben geben dem Gegner ein Full House
    expect(r.wins.some((c) => c.suit === 'd' && (c.rank === 2 || c.rank === 7))).toBe(false);
  });

  it('06-015: Pot 240, Bet 80 → 20 % (falsch: 80 ÷ 320 = 25 %)', () => {
    expect(pct(needed(240, 80))).toBe(20);
    expect(pct(80 / 320)).toBe(25);
  });

  it('06-016: Pot 500, All-in 250 → 25 %; 9 Outs am Turn ≈ 19,6 %', () => {
    expect(pct(needed(500, 250))).toBe(25);
    expect(pct(9 / 46)).toBeCloseTo(19.6, 1);
  });

  it('06-022: Pot 100, All-in 100 → 33,3 %; 9 Outs Flop → River ≈ 35 %, nur Turn ≈ 19 %', () => {
    expect(pct(needed(100, 100))).toBeCloseTo(33.3, 1);
    expect(pct(flopToRiver(9))).toBeCloseTo(35, 0);
    expect(pct(9 / 47)).toBeCloseTo(19.1, 1);
    const spades = unseen('Js Ts 8s 3s 2d').filter((c) => c.suit === 's');
    expect(spades).toHaveLength(9);
  });
});
