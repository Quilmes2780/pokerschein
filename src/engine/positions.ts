/**
 * Positionsnamen am Tisch.
 *
 * Konvention: Nach den Blinds folgt immer „Under the Gun" (UTG); vom Button rückwärts heißen die Plätze
 * Cutoff, Hijack, Lojack; dazwischen UTG+1, UTG+2 …
 * Neun Spieler (Konzept 5.5): SB · BB · UTG · UTG+1 · UTG+2 · LJ · HJ · CO · BTN.
 * Heads-up: Der Button ist zugleich Small Blind.
 */

export type PositionShort = string;

export const POSITION_LONG: Record<string, string> = {
  BTN: 'Button',
  SB: 'Small Blind',
  BB: 'Big Blind',
  UTG: 'Under the Gun',
  LJ: 'Lojack',
  HJ: 'Hijack',
  CO: 'Cutoff',
};

/** Positionen in Spielreihenfolge ab dem Small Blind (bzw. Button heads-up). */
export function positionOrder(players: number): PositionShort[] {
  if (players < 2 || players > 10) throw new Error(`Spieleranzahl ${players} nicht unterstützt (2–10).`);
  if (players === 2) return ['BTN/SB', 'BB'];
  if (players === 3) return ['SB', 'BB', 'BTN'];
  const back = ['CO', 'HJ', 'LJ'];
  const middleCount = players - 3; // ohne SB, BB, BTN
  // Von hinten so viele Namen wie möglich vergeben, aber UTG bleibt immer der erste Platz nach dem BB.
  const named = back.slice(0, Math.max(0, middleCount - 1)).reverse();
  const utgCount = middleCount - named.length;
  const utgs = Array.from({ length: utgCount }, (_, i) => (i === 0 ? 'UTG' : `UTG+${i}`));
  return ['SB', 'BB', ...utgs, ...named, 'BTN'];
}

/**
 * Positionsname eines Sitzes. Sitze 1…seats im Uhrzeigersinn; links vom Button (nächster Sitz im Uhrzeigersinn)
 * sitzt der Small Blind.
 */
export function positionOf(seats: number, button: number, seat: number): PositionShort {
  const order = positionOrder(seats);
  // Abstand im Uhrzeigersinn vom Button: 1 = SB, 2 = BB, …, seats = Button
  const dist = ((seat - button + seats) % seats) || seats;
  if (seats === 2) return dist === 2 ? 'BTN/SB' : 'BB';
  return order[dist - 1];
}

export function positionLongName(short: PositionShort): string {
  if (short === 'BTN/SB') return 'Button (zugleich Small Blind)';
  return POSITION_LONG[short] ?? short;
}
