/**
 * Belege für Zahlen und Pot-Aufteilungen in Kapitel 1 (Regeln & Ablauf) und 11 (Etikette).
 */
import { describe, expect, it } from 'vitest';
import { parseCards } from '../src/engine/cards';
import { determineWinners, evaluateBest, handClassNameDe } from '../src/engine/evaluator';
import q01 from '../src/data/questions/01.json';
import q11 from '../src/data/questions/11.json';

/** Pots aus Gesamteinsätzen je Spieler bilden (Hauptpot zuerst). Rückgabe: Betrag und berechtigte Spieler. */
function buildPots(contributions: number[]): { amount: number; eligible: number[] }[] {
  const levels = [...new Set(contributions.filter((c) => c > 0))].sort((a, b) => a - b);
  const pots: { amount: number; eligible: number[] }[] = [];
  let prev = 0;
  for (const level of levels) {
    const eligible = contributions.map((c, i) => (c >= level ? i : -1)).filter((i) => i >= 0);
    pots.push({ amount: (level - prev) * eligible.length, eligible });
    prev = level;
  }
  return pots;
}

/** Aufteilung nach TDA: Rest in kleinster Chipeinheit an den ersten Gewinner links vom Button. */
function splitPot(pot: number, winners: number, smallestChip: number): number[] {
  const chips = pot / smallestChip;
  const each = Math.floor(chips / winners);
  const rest = chips - each * winners;
  return Array.from({ length: winners }, (_, i) => (each + (i < rest ? 1 : 0)) * smallestChip);
}

const answerOf = (id: string) => (q01 as { id: string; answer?: number }[]).find((q) => q.id === id)?.answer;

describe('Kapitel 1 – Pots', () => {
  it('01-012: A 200, B 500 All-in, C callt → Hauptpot 600, Side-Pot B/C 600, C setzt nur 500', () => {
    // C muss nur so viel bringen wie der größte gegnerische Einsatz (500)
    const pots = buildPots([200, 500, 500]);
    expect(pots).toEqual([
      { amount: 600, eligible: [0, 1, 2] },
      { amount: 600, eligible: [1, 2] },
    ]);
    expect(500 - 200).toBe(300);
    expect(answerOf('01-012')).toBe(600);
  });

  it('01-013: 1.025 bei kleinstem Chip 25 geteilt → 525 / 500 (41 Chips, je 20, einer übrig)', () => {
    expect(1025 / 25).toBe(41);
    expect(splitPot(1025, 2, 25)).toEqual([525, 500]);
    expect(answerOf('01-013')).toBe(525);
  });

  it('01-014: 2 × 600 + Blinds 50 + 100 = 1.350, nur ein Pot', () => {
    // UTG 600, Button 600, SB 50, BB 100 (gefoldet, Geld bleibt im Pot)
    const pots = buildPots([600, 600, 50, 100]);
    const total = pots.reduce((s, p) => s + p.amount, 0);
    expect(total).toBe(1350);
    expect(2 * 600).toBe(1200);
    // Alle Pots, um die gespielt wird, haben dieselben aktiven Spieler (UTG, Button) → faktisch ein Pot
    for (const p of pots) expect(p.eligible).toEqual(expect.arrayContaining([0, 1]));
    expect(answerOf('01-014')).toBe(1350);
  });

  it('01-007 (vorhanden): 3 × 500 = 1.500 Hauptpot', () => {
    expect(buildPots([500, 2000, 2000])[0].amount).toBe(1500);
  });
});

describe('Kapitel 1 – Showdowns', () => {
  it('01-016: Hauptpot Spieler 1 (Asse), Side-Pot Spieler 2 (Könige gegen Damen)', () => {
    const board = parseCards(['2c', '7d', '9h', 'Jc', '4s']);
    const p1 = parseCards(['As', 'Ah']);
    const p2 = parseCards(['Kd', 'Kh']);
    const p3 = parseCards(['Qs', 'Qd']);
    expect(determineWinners(board, [p1, p2, p3]).winners).toEqual([0]);
    expect(determineWinners(board, [p2, p3]).winners).toEqual([0]);
  });

  it('01-017: Spieler 1 und 2 teilen (Paar Asse, Beikarten K-9-5), Spieler 3 Paar Könige', () => {
    const board = parseCards(['Ac', 'Kd', '9h', '5s', '2c']);
    const sd = determineWinners(board, [parseCards(['Ah', '3d']), parseCards(['As', '3h']), parseCards(['Kc', 'Qh'])]);
    expect(sd.winners).toEqual([0, 1]);
  });
});

describe('Kapitel 11 – Handangaben in Erklärungen', () => {
  const cardsOf = (id: string) => (q11 as { id: string; cards?: { hero: string[]; board: string[] } }[]).find((q) => q.id === id)!.cards!;

  it('11-009: Ah Kh auf Qh Jh Th 2c 3d ist ein Royal Flush', () => {
    const c = cardsOf('11-009');
    expect(handClassNameDe(evaluateBest(parseCards([...c.hero, ...c.board])))).toMatch(/Royal Flush/);
  });

  it('11-010: Ah 7h auf Kh 7c 2h 9h Qs ist ein Flush', () => {
    const c = cardsOf('11-010');
    expect(handClassNameDe(evaluateBest(parseCards([...c.hero, ...c.board])))).toBe('Flush');
  });
});
