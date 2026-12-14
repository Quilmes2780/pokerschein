/**
 * Belege für alle Zahlen in Kapitel 8 (08-009 … 08-022), Kapitel 9 (09-003 … 09-020)
 * und der Final-Table-Prüfung (src/data/finaltable.json).
 * Wer eine Zahl in einer dieser Fragen ändert, muss sie hier nachrechnen.
 */
import { describe, expect, it } from 'vitest';
import { type Card, createRng, fullDeck, parseCards } from '../src/engine/cards';
import { choose, exactEquity, scoreBest } from '../src/engine/equity';

const pct = (x: number) => x * 100;
/** M-Ratio wie in src/data/validate.ts: eine Nachkommastelle. */
const mRatio = (stack: number, sb: number, bb: number, antePerRound: number) =>
  Math.round((10 * stack) / (sb + bb + antePerRound)) / 10;
/** Benötigte Equity in % wie im Validator: Einsatz ÷ (Pot + 2 × Einsatz). */
const potOdds = (pot: number, bet: number) => (100 * bet) / (pot + 2 * bet);

/** ICM nach Malmuth-Harville: erwartetes Preisgeld je Spieler (exakt, rekursiv). */
function icm(stacks: number[], payouts: number[]): number[] {
  const ev = new Array<number>(stacks.length).fill(0);
  const rec = (alive: number[], place: number, prob: number) => {
    if (place >= payouts.length || alive.length === 0) return;
    const total = alive.reduce((s, i) => s + stacks[i], 0);
    for (const i of alive) {
      const p = (prob * stacks[i]) / total;
      ev[i] += p * payouts[place];
      rec(
        alive.filter((j) => j !== i),
        place + 1,
        p,
      );
    }
  };
  rec(
    stacks.map((_, i) => i),
    0,
    1,
  );
  return ev;
}

/** Monte-Carlo-Equity einer Hand gegen eine zufällige Gegnerhand (≥ 200.000 Durchläufe). */
function equityVsRandom(hero: Card[], iterations: number, seed: number): number {
  const rng = createRng(seed);
  const key = (c: Card) => `${c.rank}${c.suit}`;
  const used = new Set(hero.map(key));
  const deck = fullDeck().filter((c) => !used.has(key(c)));
  let score = 0;
  for (let it = 0; it < iterations; it++) {
    for (let k = 0; k < 7; k++) {
      const j = k + Math.floor(rng() * (deck.length - k));
      [deck[k], deck[j]] = [deck[j], deck[k]];
    }
    const board = deck.slice(2, 7);
    const h = scoreBest([...hero, ...board]);
    const v = scoreBest([deck[0], deck[1], ...board]);
    score += h > v ? 1 : h === v ? 0.5 : 0;
  }
  return score / iterations;
}

describe('Kapitel 8 – Stack, M-Ratio, Chips', () => {
  it('08-009: 9.000 ÷ 400 = 22,5 BB; Start 10.000 ÷ 50 = 200 BB', () => {
    expect(9000 / 400).toBe(22.5);
    expect(10000 / 50).toBe(200);
  });

  it('08-010: Runde 200 + 400 + 9 × 50 = 1.050, M ≈ 11,4; ohne Ante wäre M = 20', () => {
    expect(200 + 400 + 9 * 50).toBe(1050);
    expect(mRatio(12000, 200, 400, 450)).toBe(11.4);
    expect(mRatio(12000, 200, 400, 0)).toBe(20);
  });

  it('08-011: Runde 300 + 600 + 600 = 1.500, M = 10,0; 25 BB', () => {
    expect(300 + 600 + 600).toBe(1500);
    expect(mRatio(15000, 300, 600, 600)).toBe(10);
    expect(15000 / 600).toBe(25);
  });

  it('08-012: (16 + 4) × 10.000 = 200.000 Chips, Durchschnitt bei 10 Spielern 20.000', () => {
    expect((16 + 4) * 10000).toBe(200000);
    expect(200000 / 10).toBe(20000);
  });

  it('08-013: 11 × 25 = 275 → zwei 100er sicher, Rest 75', () => {
    expect(11 * 25).toBe(275);
    expect(Math.floor(275 / 100)).toBe(2);
    expect(275 % 100).toBe(75);
  });

  it('08-014: Blinds 12.000 = 15 BB, 14.400 = 18 BB, Pot 400 + 800 = 1.200', () => {
    expect(12000 / 800).toBe(15);
    expect(14400 / 800).toBe(18);
    expect(400 + 800).toBe(1200);
  });

  it('08-015: 4.800 = 8 BB, Pot 1.500, Raise auf 3.000 = über die Hälfte des Stacks', () => {
    expect(4800 / 600).toBe(8);
    expect(300 + 600 + 600).toBe(1500);
    expect(3000 / 4800).toBeGreaterThan(0.5);
  });

  it('08-019: ICM 10.000/5.000/5.000 bei 50/30/20 € → 38,33 / 30,83 / 30,83 €, Summe 100 €', () => {
    const ev = icm([10000, 5000, 5000], [50, 30, 20]);
    expect(ev[0]).toBeCloseTo(38.333, 2);
    expect(ev[1]).toBeCloseTo(30.833, 2);
    expect(ev[2]).toBeCloseTo(30.833, 2);
    expect(ev[0] + ev[1] + ev[2]).toBeCloseTo(100, 9);
    expect(Math.round(ev[0])).toBe(38);
    expect(Math.round(ev[1])).toBe(31);
    expect(ev[1]).toBeGreaterThan(25); // mehr als 25 % des Pools
  });

  it('08-020: BB zahlt 600 + 600 = 1.200, Pot vor der ersten Aktion 1.500', () => {
    expect(600 + 600).toBe(1200);
    expect(300 + 600 + 600).toBe(1500);
  });

  it('08-022: 900 = 1,5 BB; nächster BB kostet 1.200 > 900; Limp lässt 300 übrig', () => {
    expect(900 / 600).toBe(1.5);
    expect(600 + 600).toBeGreaterThan(900);
    expect(900 - 600).toBe(300);
  });

  it('08-022: Q8 offsuit liegt gegen eine zufällige Hand vorne (Monte-Carlo 200.000)', () => {
    expect(equityVsRandom(parseCards('Qs 8h'), 200_000, 822)).toBeGreaterThan(0.5);
  });
});

describe('Kapitel 9 – Pay Jumps, Heads-up, ICM', () => {
  it('09-003: 80 − 50 = 30 €; 220 − 130 = 90 €', () => {
    expect(80 - 50).toBe(30);
    expect(220 - 130).toBe(90);
  });

  it('09-004: Auszahlung summiert sich zu 1.000 €, Platz 4 statt 6 = 60 € mehr', () => {
    expect(400 + 250 + 150 + 100 + 60 + 40).toBe(1000);
    expect(100 - 40).toBe(60);
  });

  it('09-005: effektiver Stack 30.000 ÷ 3.000 = 10 BB', () => {
    expect(Math.min(130000, 30000) / 3000).toBe(10);
  });

  it('09-008: Pot 6.000 + 6.000 = 12.000', () => {
    expect(6000 + 6000).toBe(12000);
  });

  it('09-009: Call 2.000 um 8.000 → 25 % Equity nötig; Pot vor dem Call 6.000; über 40 BB', () => {
    expect(4000 - 2000).toBe(2000);
    expect(4000 + 2000 + 2000).toBe(8000);
    expect(2000 / 8000).toBe(0.25);
    expect(4000 + 2000).toBe(6000);
  });

  it('09-010: A-2 gegen K-Q exakt ≈ 57,7 % (rund 58 %)', () => {
    const r = exactEquity([parseCards('Ah 2c'), parseCards('Kd Qs')]);
    expect(pct(r.equity[0])).toBeCloseTo(57.7, 1);
    expect(Math.round(pct(r.equity[0]))).toBe(58);
  });

  it('09-015: Hand ohne Paar trifft den Flop (Paar mit einer Handkarte oder besser) in ≈ 32,4 % – rund ein Drittel', () => {
    const p = 1 - choose(44, 3) / choose(50, 3);
    expect(pct(p)).toBeCloseTo(32.4, 1);
  });

  it('09-016: 240.000 ÷ 8 = 30.000 = 25 BB, Runde 3.000 → M = 10, bei 2.000 BB nur 15 BB', () => {
    expect(240000 / 8).toBe(30000);
    expect(30000 / 1200).toBe(25);
    expect(600 + 1200 + 1200).toBe(3000);
    expect(mRatio(30000, 600, 1200, 1200)).toBe(10);
    expect(30000 / 2000).toBe(15);
  });

  it('09-019: Heads-up 75 % der Chips bei 220/130 € → 197,50 € (ICM); Fehlantworten 165 / 262,50 / 175', () => {
    const ev = icm([75, 25], [220, 130]);
    expect(ev[0]).toBeCloseTo(197.5, 9);
    expect(130 + 0.75 * 90).toBe(197.5);
    expect(0.75 * 220).toBe(165);
    expect(0.75 * 350).toBe(262.5);
    expect(262.5).toBeGreaterThan(220);
    expect((220 + 130) / 2).toBe(175);
  });

  it('09-020: ICM-Deal 120.000/40.000 bei 160/96 € → Shortstack 112 €, Chip-Chop 64 € < 96 €', () => {
    const ev = icm([120000, 40000], [160, 96]);
    expect(ev[1]).toBeCloseTo(112, 9);
    expect(ev[0]).toBeCloseTo(144, 9);
    expect(160 - 96).toBe(64);
    expect(0.25 * 64).toBe(16);
    expect(0.25 * (160 + 96)).toBe(64);
    expect((160 + 96) / 2).toBe(128);
  });
});

describe('Final-Table-Prüfung (finaltable.json)', () => {
  it('Turnier: 24 × 10.000 = 240.000 Chips; Heads-up-Stacks 150.000 + 90.000 passen dazu', () => {
    expect(24 * 10000).toBe(240000);
    expect(150000 + 90000).toBe(240000);
  });

  it('08-901: 10.000 ÷ 50 = 200 BB', () => {
    expect(10000 / 50).toBe(200);
  });

  it('08-902: 10.000 = 100 BB bei 50/100; Set auf dem Flop ≈ 11,8 %', () => {
    expect(10000 / 100).toBe(100);
    expect(pct(1 - choose(48, 3) / choose(50, 3))).toBeCloseTo(11.8, 1);
  });

  it('08-903: Runde 1.000, M = 13,6, 34 BB', () => {
    expect(200 + 400 + 400).toBe(1000);
    expect(mRatio(13600, 200, 400, 400)).toBe(13.6);
    expect(13600 / 400).toBe(34);
  });

  it('08-904: 12.000 = 20 BB, Pot 300 + 600 + 600 + 1.500 = 3.000, Raise auf 3.500 ≈ 29 % des Stacks', () => {
    expect(12000 / 600).toBe(20);
    expect(300 + 600 + 600 + 1500).toBe(3000);
    expect(3500 / 12000).toBeCloseTo(0.292, 3); // „fast ein Drittel"
    expect(18 / 3).toBe(6);
  });

  it('08-905: 30.000 = 37,5 BB, 1.600 = 2 BB, Blinds 15 und 18 BB, Pot 2.000', () => {
    expect(30000 / 800).toBe(37.5);
    expect(1600 / 800).toBe(2);
    expect(12000 / 800).toBe(15);
    expect(14400 / 800).toBe(18);
    expect(400 + 800 + 800).toBe(2000);
  });

  it('08-907: Durchschnitt am Final Table 240.000 ÷ 8 = 30.000', () => {
    expect(240000 / 8).toBe(30000);
  });

  it('Auszahlung im Szenario (220/130/80/50/40/30/25/25) = 24 × 25 € = 600 €', () => {
    expect([220, 130, 80, 50, 40, 30, 25, 25].reduce((a, b) => a + b, 0)).toBe(600);
    expect(24 * 25).toBe(600);
  });

  it('09-901: 33.000 = 27,5 BB, „unter 4 BB" = unter 4.800; A-T gegen J-J exakt ≈ 28,7 % (rund 29 %)', () => {
    expect(33000 / 1200).toBe(27.5);
    expect(4 * 1200).toBe(4800);
    const r = exactEquity([parseCards('Ad Tc'), parseCards('Js Jh')]);
    expect(pct(r.equity[0])).toBeCloseTo(28.7, 1);
    expect(Math.round(pct(r.equity[0]))).toBe(29);
  });

  it('09-902: Pot 13.000, Call 6.000, um 19.000 → 31,6 % ≈ 32 %', () => {
    expect(1000 + 2000 + 2000 + 8000).toBe(13000);
    expect(8000 - 2000).toBe(6000);
    expect(13000 + 6000).toBe(19000);
    expect(potOdds(7000, 6000)).toBeCloseTo(31.6, 1);
    expect(Math.round(potOdds(7000, 6000))).toBe(32);
  });

  it('09-903: effektiv 90.000 = 22,5 BB, Pot 2.000 + 4.000 + 4.000 = 10.000; K-8 vorne gegen zufällige Hand (MC 200.000)', () => {
    expect(Math.min(150000, 90000) / 4000).toBe(22.5);
    expect(2000 + 4000 + 4000).toBe(10000);
    expect(equityVsRandom(parseCards('Kh 8c'), 200_000, 903)).toBeGreaterThan(0.5);
  });
});
