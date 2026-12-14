/**
 * Equity-Berechnung: exakte Aufzählung aller Boards bzw. Monte-Carlo.
 *
 * Für Geschwindigkeit nutzt dies scoreBest (allokationsfrei). Ein Test stellt sicher, dass scoreBest
 * für zufällige 5–7-Karten-Hände exakt denselben Wert liefert wie evaluateBest(...).score.
 */
import { type Card, type Rng, cardIndex, findDuplicates, fullDeck, cardsToString } from './cards';

const SUIT_IDX: Record<string, number> = { s: 0, h: 1, d: 2, c: 3 };

function packScore(category: number, r0 = 0, r1 = 0, r2 = 0, r3 = 0, r4 = 0): number {
  return ((((category * 15 + r0) * 15 + r1) * 15 + r2) * 15 + r3) * 15 + r4;
}

/** Höchste Straße in einer Rang-Bitmaske (Bit r gesetzt = Rang r vorhanden); 0 = keine. Wheel → 5. */
function straightHigh(mask: number): number {
  for (let hi = 14; hi >= 6; hi--) {
    const need = 0b11111 << (hi - 4);
    if ((mask & need) === need) return hi;
  }
  const wheel = (1 << 14) | (1 << 2) | (1 << 3) | (1 << 4) | (1 << 5);
  return (mask & wheel) === wheel ? 5 : 0;
}

const counts = new Int8Array(15);
const suitCounts = new Int8Array(4);
const suitMasks = new Int32Array(4);

/** Score der besten Fünferhand aus 5–7 Karten; gleiche Skala wie HandResult.score. */
export function scoreBest(cards: readonly Card[]): number {
  counts.fill(0);
  suitCounts.fill(0);
  suitMasks.fill(0);
  let rankMask = 0;
  for (const c of cards) {
    counts[c.rank]++;
    const s = SUIT_IDX[c.suit];
    suitCounts[s]++;
    suitMasks[s] |= 1 << c.rank;
    rankMask |= 1 << c.rank;
  }

  // Flush / Straight Flush
  let flushMask = 0;
  for (let s = 0; s < 4; s++) if (suitCounts[s] >= 5) flushMask = suitMasks[s];
  if (flushMask) {
    const sf = straightHigh(flushMask);
    if (sf) return packScore(8, sf);
  }

  let quad = 0;
  let trip1 = 0;
  let trip2 = 0;
  let pair1 = 0;
  let pair2 = 0;
  let pair3 = 0;
  for (let r = 14; r >= 2; r--) {
    const n = counts[r];
    if (n === 4) quad = r;
    else if (n === 3) {
      if (!trip1) trip1 = r;
      else if (!trip2) trip2 = r;
    } else if (n === 2) {
      if (!pair1) pair1 = r;
      else if (!pair2) pair2 = r;
      else if (!pair3) pair3 = r;
    }
  }

  // höchste Ränge außer den ausgeschlossenen
  const kickers = (n: number, ex1 = 0, ex2 = 0): number[] => {
    const out: number[] = [];
    for (let r = 14; r >= 2 && out.length < n; r--) if (counts[r] > 0 && r !== ex1 && r !== ex2) out.push(r);
    return out;
  };

  if (quad) return packScore(7, quad, kickers(1, quad)[0]);
  if (trip1 && (trip2 || pair1)) return packScore(6, trip1, Math.max(trip2, pair1));
  if (flushMask) {
    const f: number[] = [];
    for (let r = 14; r >= 2 && f.length < 5; r--) if (flushMask & (1 << r)) f.push(r);
    return packScore(5, f[0], f[1], f[2], f[3], f[4]);
  }
  const st = straightHigh(rankMask);
  if (st) return packScore(4, st);
  if (trip1) {
    const k = kickers(2, trip1);
    return packScore(3, trip1, k[0], k[1]);
  }
  if (pair1 && pair2) return packScore(2, pair1, pair2, kickers(1, pair1, pair2)[0]);
  if (pair1) {
    const k = kickers(3, pair1);
    return packScore(1, pair1, k[0], k[1], k[2]);
  }
  const k = kickers(5);
  return packScore(0, k[0], k[1], k[2], k[3], k[4]);
}

export interface EquityResult {
  /** Anzahl ausgewerteter Boards. */
  boards: number;
  /** Je Spieler: Anzahl alleiniger Siege. */
  wins: number[];
  /** Je Spieler: Anteil am Pot aus Split-Boards (1/k bei k Gewinnern), summiert. */
  tieShares: number[];
  /** Anzahl Boards mit Split. */
  ties: number;
  /** Equity je Spieler = (Siege + Split-Anteile) / Boards. */
  equity: number[];
  /** Reine Gewinnquote je Spieler (ohne Split) = Siege / Boards. */
  winRate: number[];
}

function check(hands: readonly (readonly Card[])[], board: readonly Card[]): Card[] {
  const used = [...hands.flat(), ...board];
  const dups = findDuplicates(used);
  if (dups.length) throw new Error(`Doppelte Karte(n): ${cardsToString(dups)}.`);
  const usedIdx = new Set(used.map(cardIndex));
  return fullDeck().filter((c) => !usedIdx.has(cardIndex(c)));
}

function makeAccumulator(players: number) {
  const wins = new Array<number>(players).fill(0);
  const tieShares = new Array<number>(players).fill(0);
  let ties = 0;
  let boards = 0;
  const scores = new Array<number>(players).fill(0);
  return {
    add(hands: readonly (readonly Card[])[], full: Card[], boardLen: number) {
      let best = -1;
      let nBest = 0;
      for (let p = 0; p < players; p++) {
        full[0] = hands[p][0];
        full[1] = hands[p][1];
        const s = scoreBest(full.length === boardLen + 2 ? full : full.slice(0, boardLen + 2));
        scores[p] = s;
        if (s > best) {
          best = s;
          nBest = 1;
        } else if (s === best) nBest++;
      }
      boards++;
      if (nBest === 1) {
        for (let p = 0; p < players; p++) if (scores[p] === best) wins[p]++;
      } else {
        ties++;
        for (let p = 0; p < players; p++) if (scores[p] === best) tieShares[p] += 1 / nBest;
      }
    },
    result(): EquityResult {
      return {
        boards,
        wins,
        tieShares,
        ties,
        equity: wins.map((w, p) => (w + tieShares[p]) / boards),
        winRate: wins.map((w) => w / boards),
      };
    },
  };
}

/** Exakte Equity: zählt alle möglichen Vervollständigungen des Boards auf (Hände je zwei Karten). */
export function exactEquity(hands: readonly (readonly Card[])[], board: readonly Card[] = []): EquityResult {
  const rest = check(hands, board);
  const missing = 5 - board.length;
  const acc = makeAccumulator(hands.length);
  const full: Card[] = new Array(7);
  for (let i = 0; i < board.length; i++) full[2 + i] = board[i];
  const base = 2 + board.length;
  const n = rest.length;
  const rec = (start: number, depth: number) => {
    if (depth === missing) {
      acc.add(hands, full, 5);
      return;
    }
    for (let i = start; i <= n - (missing - depth); i++) {
      full[base + depth] = rest[i];
      rec(i + 1, depth + 1);
    }
  };
  rec(0, 0);
  return acc.result();
}

/** Monte-Carlo-Equity mit seedbarem Zufall. */
export function monteCarloEquity(
  hands: readonly (readonly Card[])[],
  board: readonly Card[],
  iterations: number,
  rng: Rng,
): EquityResult {
  const rest = check(hands, board);
  const missing = 5 - board.length;
  const acc = makeAccumulator(hands.length);
  const full: Card[] = new Array(7);
  for (let i = 0; i < board.length; i++) full[2 + i] = board[i];
  const deck = rest.slice();
  for (let it = 0; it < iterations; it++) {
    // partielles Fisher-Yates für die fehlenden Karten
    for (let k = 0; k < missing; k++) {
      const j = k + Math.floor(rng() * (deck.length - k));
      [deck[k], deck[j]] = [deck[j], deck[k]];
      full[2 + board.length + k] = deck[k];
    }
    acc.add(hands, full, 5);
  }
  return acc.result();
}

/**
 * Outs exakt (Turn → River): Für jede der restlichen Karten wird geprüft, ob Hero danach allein vorne liegt
 * bzw. splittet. Hero = hands[0].
 */
export function countOuts(hero: readonly Card[], villain: readonly Card[], board4: readonly Card[]) {
  if (board4.length !== 4) throw new Error('countOuts erwartet genau vier Boardkarten.');
  const rest = check([hero, villain], board4);
  const wins: Card[] = [];
  const splits: Card[] = [];
  for (const river of rest) {
    const b = [...board4, river];
    const h = scoreBest([...hero, ...b]);
    const v = scoreBest([...villain, ...b]);
    if (h > v) wins.push(river);
    else if (h === v) splits.push(river);
  }
  return { wins, splits, total: rest.length };
}

/** Binomialkoeffizient (exakt für die hier benötigten Größen). */
export function choose(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return Math.round(r);
}
