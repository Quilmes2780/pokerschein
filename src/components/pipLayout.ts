import type { Rank } from '../engine/cards';

/**
 * Klassische Anordnung der Farbsymbole auf Zahlenkarten (2–10).
 * Koordinaten im Kartenraster 200 × 280; Symbole unterhalb der Mitte stehen auf dem Kopf.
 * Ein Test stellt sicher, dass die Anzahl der Symbole immer dem Rang entspricht.
 */
export interface PipPos {
  x: number;
  y: number;
  inverted: boolean;
}

const L = 66;
const C = 100;
const Rx = 134;
const TOP = 64;
const BOT = 216;
const MID = 140;
const Q1 = 115; // 9 und 10: vier Reihen
const Q2 = 165;

const p = (x: number, y: number): PipPos => ({ x, y, inverted: y > MID });

const LAYOUTS: Partial<Record<Rank, PipPos[]>> = {
  2: [p(C, TOP), p(C, BOT)],
  3: [p(C, TOP), p(C, MID), p(C, BOT)],
  4: [p(L, TOP), p(Rx, TOP), p(L, BOT), p(Rx, BOT)],
  5: [p(L, TOP), p(Rx, TOP), p(C, MID), p(L, BOT), p(Rx, BOT)],
  6: [p(L, TOP), p(Rx, TOP), p(L, MID), p(Rx, MID), p(L, BOT), p(Rx, BOT)],
  7: [p(L, TOP), p(Rx, TOP), p(C, 102), p(L, MID), p(Rx, MID), p(L, BOT), p(Rx, BOT)],
  8: [p(L, TOP), p(Rx, TOP), p(C, 102), p(L, MID), p(Rx, MID), p(C, 178), p(L, BOT), p(Rx, BOT)],
  9: [p(L, TOP), p(Rx, TOP), p(L, Q1), p(Rx, Q1), p(C, MID), p(L, Q2), p(Rx, Q2), p(L, BOT), p(Rx, BOT)],
  10: [
    p(L, TOP), p(Rx, TOP), p(C, 90), p(L, Q1), p(Rx, Q1),
    p(L, Q2), p(Rx, Q2), p(C, 190), p(L, BOT), p(Rx, BOT),
  ],
};

/** Symbolpositionen für Zahlenkarten 2–10; leer für Bildkarten und Ass. */
export function pipLayout(rank: Rank): PipPos[] {
  return LAYOUTS[rank] ?? [];
}
