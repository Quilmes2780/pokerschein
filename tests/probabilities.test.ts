/**
 * Belegt die Zahlen in Fragen und Erklärungen durch exakte Aufzählung (Konzept 3.4).
 * Wer eine Zahl in einer Frage ändert, muss sie hier nachrechnen.
 */
import { describe, expect, it } from 'vitest';
import { type Card, type Rank, createRng, fullDeck, parseCards } from '../src/engine/cards';
import { evaluateBest, HandCategory } from '../src/engine/evaluator';
import { choose, countOuts, exactEquity, monteCarloEquity, scoreBest } from '../src/engine/equity';
import { suitVariants } from './helpers';

const pct = (x: number) => x * 100;

describe('scoreBest (schneller Bewerter) stimmt mit evaluateBest überein', () => {
  it('für 100.000 zufällige 7-Karten-Hände und 20.000 5- und 6-Karten-Hände', () => {
    const rng = createRng(2026);
    const deck = fullDeck();
    for (const [n, count] of [[7, 100_000], [6, 20_000], [5, 20_000]] as const) {
      for (let t = 0; t < count; t++) {
        const d = deck.slice();
        const cards: Card[] = [];
        for (let i = 0; i < n; i++) cards.push(d.splice(Math.floor(rng() * d.length), 1)[0]);
        const s = scoreBest(cards);
        const e = evaluateBest(cards).score;
        if (s !== e) throw new Error(`Abweichung bei ${cards.map((c) => c.rank + c.suit).join(' ')}: ${s} vs ${e}`);
      }
    }
  });
});

describe('Kombinatorik (Kapitel 3)', () => {
  it('03-001: 1.326 Starthände, 169 strategisch verschieden (13 Paare, 78 suited, 78 offsuit)', () => {
    expect(choose(52, 2)).toBe(1326);
    expect(13 + choose(13, 2) * 2).toBe(169);
    expect(choose(13, 2)).toBe(78);
  });

  it('03-002 / 03-003: 6 Kombinationen je Paar, 4 suited, 12 offsuit, 1.326 ÷ 6 = 221', () => {
    const deck = fullDeck();
    const pairs: Card[][] = [];
    for (let i = 0; i < 52; i++) for (let j = i + 1; j < 52; j++) pairs.push([deck[i], deck[j]]);
    const is = (h: Card[], r1: Rank, r2: Rank) =>
      (h[0].rank === r1 && h[1].rank === r2) || (h[0].rank === r2 && h[1].rank === r1);
    expect(pairs.filter((h) => is(h, 14, 14))).toHaveLength(6);
    expect(pairs.filter((h) => is(h, 14, 13) && h[0].suit === h[1].suit)).toHaveLength(4);
    expect(pairs.filter((h) => is(h, 14, 13) && h[0].suit !== h[1].suit)).toHaveLength(12);
    expect(pairs.filter((h) => is(h, 14, 13))).toHaveLength(16);
    expect(1326 / 6).toBe(221);
  });

  it('03-004: Set auf dem Flop ≈ 11,8 %, Gegenquote ≈ 7,5 : 1', () => {
    const p = 1 - choose(48, 3) / choose(50, 3);
    expect(pct(p)).toBeCloseTo(11.8, 1);
    expect((1 - p) / p).toBeCloseTo(7.5, 1);
  });

  it('03-006 / 06-003: 9 Outs → Flop bis River ≈ 35 %, eine Karte ≈ 19,6 %', () => {
    expect(pct(1 - choose(38, 2) / choose(47, 2))).toBeCloseTo(35, 0);
    expect(pct(9 / 46)).toBeCloseTo(19.6, 1);
    expect(pct(9 / 47)).toBeCloseTo(19.1, 1); // Flop → Turn
    // Faustregel-Werte aus der Erklärung
    expect(9 * 4).toBe(36);
    expect(9 * 2).toBe(18);
  });

  it('03-005 / 03-007: Outs der Draws (nächste Karte macht die Hand)', () => {
    const outs = (hand: string, flop: string, minCategory: number) => {
      const known = parseCards(`${hand} ${flop}`);
      return fullDeck().filter(
        (c) => !known.some((k) => k.rank === c.rank && k.suit === c.suit) && evaluateBest([...known, c]).category >= minCategory,
      ).length;
    };
    expect(outs('Ah 7h', 'Kh 9h 2c', HandCategory.Flush)).toBe(9); // Flush-Draw
    expect(outs('7c 8d', '6s 9h Kd', HandCategory.Straight)).toBe(8); // OESD
    expect(outs('7c 8d', '5s 9h Kd', HandCategory.Straight)).toBe(4); // Gutshot
    expect(outs('9c 7d', 'Js 8h 5d', HandCategory.Straight)).toBe(8); // Double Gutshot
  });
});

describe('Pot Odds (Kapitel 6) und Turnier (Kapitel 8)', () => {
  const needed = (pot: number, bet: number) => bet / (pot + bet + bet);
  it('06-001: Pot 100, Bet 100 → 33 %', () => expect(pct(needed(100, 100))).toBeCloseTo(33.3, 1));
  it('06-002: Pot 100, Bet 50 → 25 %', () => expect(pct(needed(100, 50))).toBe(25));
  it('06-003: Pot 200, Bet 100 → 25 %', () => expect(pct(needed(200, 100))).toBe(25));
  it('01-007: Hauptpot 3 × 500 = 1.500', () => expect(3 * Math.min(500, 2000, 2000)).toBe(1500));
  it('04-001: Mindest-Re-Raise auf 500', () => expect(300 + (300 - 100)).toBe(500));
  it('04-005: All-in von 800 ist keine volle Erhöhung über 600 (+400)', () => expect(800 - 600).toBeLessThan(600 - 200));
  it('08-001: 4.500 ÷ 300 = 15 BB', () => expect(4500 / 300).toBe(15));
});

describe('Preflop-Duelle (exakte Aufzählung aller 1.712.304 Boards)', () => {
  const range = (variants: ReturnType<typeof suitVariants>) => {
    const rs = variants.map(({ a, b }) => exactEquity([a, b]));
    for (const r of rs) expect(r.boards).toBe(choose(48, 5));
    const win = rs.map((r) => pct(r.winRate[0]));
    const eq = rs.map((r) => pct(r.equity[0]));
    const tie = rs.map((r) => pct(r.ties / r.boards));
    return {
      win: [Math.min(...win), Math.max(...win)],
      eq: [Math.min(...eq), Math.max(...eq)],
      tie: [Math.min(...tie), Math.max(...tie)],
    };
  };
  const offsuit = (h: Card[]) => h[0].suit !== h[1].suit;

  it('03-008: A-A gewinnt gegen K-K je nach Farben 81,1 % bis 82,4 %, rund 0,5 % Split', () => {
    const r = range(suitVariants([14, 14], [13, 13]));
    expect(r.win[0]).toBeGreaterThanOrEqual(81.0);
    expect(r.win[0]).toBeLessThan(81.1);
    expect(r.win[1]).toBeGreaterThanOrEqual(82.3);
    expect(r.win[1]).toBeLessThan(82.4);
    expect(r.tie[0]).toBeGreaterThan(0.3);
    expect(r.tie[1]).toBeLessThan(0.6);
  });

  it('03-009: Q-Q hat gegen A-K offsuit 56,4 % bis 57,2 % Equity', () => {
    const r = range(suitVariants([12, 12], [14, 13], (_a, b) => offsuit(b)));
    expect(r.eq[0]).toBeGreaterThanOrEqual(56.3);
    expect(r.eq[0]).toBeLessThan(56.4);
    expect(r.eq[1]).toBeGreaterThanOrEqual(57.1);
    expect(r.eq[1]).toBeLessThan(57.2);
  });

  it('03-010: A-K hat gegen A-Q offsuit 74 % bis 75,6 % Equity (≈ 3 : 1); gegen A-Q suited mindestens knapp 70 %', () => {
    const r = range(suitVariants([14, 13], [14, 12], (_a, b) => offsuit(b)));
    expect(r.eq[0]).toBeGreaterThanOrEqual(73.9);
    expect(r.eq[0]).toBeLessThan(74.0);
    expect(r.eq[1]).toBeGreaterThanOrEqual(75.5);
    expect(r.eq[1]).toBeLessThan(75.6);
    const s = range(suitVariants([14, 13], [14, 12], (_a, b) => !offsuit(b)));
    expect(s.eq[0]).toBeGreaterThan(69.5);
    expect(s.eq[0]).toBeLessThan(70);
  });
});

describe('Equity-Werkzeuge', () => {
  it('Monte-Carlo (200.000 Durchläufe) liegt nahe an der exakten Rechnung', () => {
    const hands = [parseCards('As Ah'), parseCards('Kd Kc')];
    const exact = exactEquity(hands);
    const mc = monteCarloEquity(hands, [], 200_000, createRng(1));
    expect(Math.abs(mc.equity[0] - exact.equity[0])).toBeLessThan(0.005);
  });

  it('countOuts zählt Gewinn- und Split-Karten am Turn exakt', () => {
    // Hero Flush-Draw gegen Ass-Paar: genau die 9 restlichen Herz gewinnen.
    const r = countOuts(parseCards('Qh Jh'), parseCards('As Kd'), parseCards('Ah 7h 2c 4s'));
    expect(r.total).toBe(44);
    expect(r.wins).toHaveLength(9);
    expect(r.splits).toHaveLength(0);
  });
});

describe('Pot-Odds-Merkhilfen im Generator (Trainingsplatz)', () => {
  it('jede Merkhilfe stimmt mit Einsatz ÷ (Pot + 2 × Einsatz) überein', async () => {
    const { betSizeHint } = await import('../src/generators/numbers');
    const cases: [number, number][] = [[1, 4], [1, 3], [1, 2], [2, 3], [3, 4], [1, 1], [2, 1]];
    for (const [num, den] of cases) {
      const pot = 300;
      const bet = (pot * num) / den;
      const hint = betSizeHint(pot, bet);
      const pct = Number(/(\d+) %/.exec(hint)![1]);
      expect(Math.round((100 * bet) / (pot + 2 * bet))).toBe(pct);
    }
  });
});
