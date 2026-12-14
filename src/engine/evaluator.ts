/**
 * Hand-Bewertung für Texas Hold'em (Konzept 7.3).
 *
 * - evaluate5: genau fünf Karten → Handklasse, Rangvektor, geordnete Karten
 * - evaluateBest: 5–7 Karten → beste Fünferhand (alle Teilmengen werden geprüft)
 * - compareHands / determineWinners: Rangvergleich, Showdown inkl. Split
 *
 * Bewusst einfach gehalten (Aufzählung aller 21 Fünferkombinationen bei 7 Karten),
 * damit die Korrektheit leicht nachprüfbar ist.
 */
import {
  type Card,
  type Rank,
  RANK_NAMES_DE,
  RANK_NAMES_DE_PLURAL,
  findDuplicates,
  cardsToString,
} from './cards';

/** Handkategorien in aufsteigender Stärke. Ein Royal Flush ist der höchste Straight Flush. */
export const HandCategory = {
  HighCard: 0,
  OnePair: 1,
  TwoPair: 2,
  ThreeOfAKind: 3,
  Straight: 4,
  Flush: 5,
  FullHouse: 6,
  FourOfAKind: 7,
  StraightFlush: 8,
} as const;
export type HandCategory = (typeof HandCategory)[keyof typeof HandCategory];

/** Die zehn Handklassen, wie sie im Lernstoff genannt werden (Royal Flush eigens). */
export type HandClass =
  | 'high-card'
  | 'one-pair'
  | 'two-pair'
  | 'three-of-a-kind'
  | 'straight'
  | 'flush'
  | 'full-house'
  | 'four-of-a-kind'
  | 'straight-flush'
  | 'royal-flush';

export const HAND_CLASS_NAMES_DE: Record<HandClass, string> = {
  'high-card': 'Höchste Karte',
  'one-pair': 'Ein Paar',
  'two-pair': 'Zwei Paare',
  'three-of-a-kind': 'Drilling',
  straight: 'Straße',
  flush: 'Flush',
  'full-house': 'Full House',
  'four-of-a-kind': 'Vierling',
  'straight-flush': 'Straight Flush',
  'royal-flush': 'Royal Flush',
};

const CATEGORY_TO_CLASS: Record<HandCategory, HandClass> = {
  0: 'high-card',
  1: 'one-pair',
  2: 'two-pair',
  3: 'three-of-a-kind',
  4: 'straight',
  5: 'flush',
  6: 'full-house',
  7: 'four-of-a-kind',
  8: 'straight-flush',
};

export interface HandResult {
  category: HandCategory;
  /**
   * Rangvektor für den Vergleich nach der Kategorie, z. B.
   * Zwei Paare Q-Q-9-9-K → [12, 9, 13]; Straße bis zur Fünf (Wheel) → [5].
   */
  ranks: Rank[];
  /** Die fünf gewerteten Karten, nach Bedeutung geordnet (Paare/Drilling zuerst, Wheel als 5-4-3-2-A). */
  cards: Card[];
  /** Ein Zahlwert, der dieselbe Ordnung wie compareHands hat (größer = besser). */
  score: number;
}

function computeScore(category: number, ranks: readonly number[]): number {
  // Basis 15 reicht für Ränge 2–14; bis zu fünf Tiebreaker-Stellen.
  let s = category;
  for (let i = 0; i < 5; i++) s = s * 15 + (ranks[i] ?? 0);
  return s;
}

/** Bewertet genau fünf Karten. */
export function evaluate5(cards: readonly Card[]): HandResult {
  if (cards.length !== 5) throw new Error(`evaluate5 braucht genau 5 Karten, bekam ${cards.length}.`);

  const sorted = cards.slice().sort((a, b) => b.rank - a.rank);
  const isFlush = sorted.every((c) => c.suit === sorted[0].suit);

  // Gruppen nach Rang: zuerst nach Anzahl, dann nach Rang absteigend.
  const byRank = new Map<Rank, Card[]>();
  for (const c of sorted) {
    const g = byRank.get(c.rank);
    if (g) g.push(c);
    else byRank.set(c.rank, [c]);
  }
  const groups = [...byRank.entries()]
    .map(([rank, cs]) => ({ rank, cards: cs }))
    .sort((a, b) => b.cards.length - a.cards.length || b.rank - a.rank);

  // Straße: fünf verschiedene Ränge in Folge; das Ass zählt zusätzlich als 1 (Wheel).
  // Keine Straße „um die Ecke" (Q-K-A-2-3).
  let straightHigh: Rank | null = null;
  let straightCards: Card[] = sorted;
  if (groups.length === 5) {
    if (sorted[0].rank - sorted[4].rank === 4) {
      straightHigh = sorted[0].rank;
    } else if (
      sorted[0].rank === 14 &&
      sorted[1].rank === 5 &&
      sorted[2].rank === 4 &&
      sorted[3].rank === 3 &&
      sorted[4].rank === 2
    ) {
      straightHigh = 5;
      straightCards = [sorted[1], sorted[2], sorted[3], sorted[4], sorted[0]];
    }
  }

  const make = (category: HandCategory, ranks: Rank[], ordered: Card[]): HandResult => ({
    category,
    ranks,
    cards: ordered,
    score: computeScore(category, ranks),
  });
  const groupedCards = groups.flatMap((g) => g.cards);
  const groupRanks = groups.map((g) => g.rank);

  if (straightHigh !== null && isFlush) return make(HandCategory.StraightFlush, [straightHigh], straightCards);
  if (groups[0].cards.length === 4) return make(HandCategory.FourOfAKind, groupRanks, groupedCards);
  if (groups[0].cards.length === 3 && groups[1].cards.length === 2)
    return make(HandCategory.FullHouse, groupRanks, groupedCards);
  if (isFlush) return make(HandCategory.Flush, sorted.map((c) => c.rank), sorted);
  if (straightHigh !== null) return make(HandCategory.Straight, [straightHigh], straightCards);
  if (groups[0].cards.length === 3) return make(HandCategory.ThreeOfAKind, groupRanks, groupedCards);
  if (groups[0].cards.length === 2 && groups[1].cards.length === 2)
    return make(HandCategory.TwoPair, groupRanks, groupedCards);
  if (groups[0].cards.length === 2) return make(HandCategory.OnePair, groupRanks, groupedCards);
  return make(HandCategory.HighCard, groupRanks, groupedCards);
}

/** Alle Fünfer-Teilmengen einer Kartenliste. */
export function combinations5(cards: readonly Card[]): Card[][] {
  const out: Card[][] = [];
  const n = cards.length;
  for (let a = 0; a < n - 4; a++)
    for (let b = a + 1; b < n - 3; b++)
      for (let c = b + 1; c < n - 2; c++)
        for (let d = c + 1; d < n - 1; d++)
          for (let e = d + 1; e < n; e++) out.push([cards[a], cards[b], cards[c], cards[d], cards[e]]);
  return out;
}

function checkInput(cards: readonly Card[]): void {
  if (cards.length < 5 || cards.length > 7) {
    throw new Error(`Bewertet werden 5 bis 7 Karten, bekam ${cards.length}.`);
  }
  const dups = findDuplicates(cards);
  if (dups.length > 0) throw new Error(`Doppelte Karte(n): ${cardsToString(dups)}.`);
}

/** Beste Fünferhand aus 5–7 Karten (beliebige Mischung aus Hand- und Boardkarten). */
export function evaluateBest(cards: readonly Card[]): HandResult {
  checkInput(cards);
  let best: HandResult | null = null;
  for (const combo of combinations5(cards)) {
    const r = evaluate5(combo);
    if (best === null || r.score > best.score) best = r;
  }
  return best!;
}

/**
 * Alle gleichwertig besten Fünferkombinationen (für „Beste fünf Karten wählen":
 * jede davon ist eine richtige Lösung).
 */
export function allBestFives(cards: readonly Card[]): HandResult[] {
  checkInput(cards);
  const results = combinations5(cards).map(evaluate5);
  const top = Math.max(...results.map((r) => r.score));
  return results.filter((r) => r.score === top);
}

/** > 0: a besser · < 0: b besser · 0: gleich (Split). */
export function compareHands(a: HandResult, b: HandResult): number {
  if (a.category !== b.category) return a.category - b.category;
  const n = Math.max(a.ranks.length, b.ranks.length);
  for (let i = 0; i < n; i++) {
    const d = (a.ranks[i] ?? 0) - (b.ranks[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

export function handClass(result: HandResult): HandClass {
  if (result.category === HandCategory.StraightFlush && result.ranks[0] === 14) return 'royal-flush';
  return CATEGORY_TO_CLASS[result.category];
}

export function handClassNameDe(result: HandResult): string {
  return HAND_CLASS_NAMES_DE[handClass(result)];
}

const R = (r: Rank) => RANK_NAMES_DE[r];
const RP = (r: Rank) => RANK_NAMES_DE_PLURAL[r];

/** Deutsche Beschreibung, z. B. „Zwei Paare: Damen und Neunen, Kicker König". */
export function describeHand(result: HandResult): string {
  const r = result.ranks;
  switch (handClass(result)) {
    case 'royal-flush':
      return 'Royal Flush';
    case 'straight-flush':
      return `Straight Flush bis ${r[0] === 5 ? 'zur Fünf' : R(r[0])}`;
    case 'four-of-a-kind':
      return `Vierling ${RP(r[0])}, Kicker ${R(r[1])}`;
    case 'full-house':
      return `Full House: ${RP(r[0])} voller ${RP(r[1])}`;
    case 'flush':
      return `Flush, ${R(r[0])} hoch`;
    case 'straight':
      return r[0] === 5 ? 'Straße A-2-3-4-5 (Wheel)' : `Straße bis ${R(r[0])}`;
    case 'three-of-a-kind':
      return `Drilling ${RP(r[0])}`;
    case 'two-pair':
      return `Zwei Paare: ${RP(r[0])} und ${RP(r[1])}, Kicker ${R(r[2])}`;
    case 'one-pair':
      return `Ein Paar ${RP(r[0])}`;
    case 'high-card':
      return `Höchste Karte ${R(r[0])}`;
  }
}

export interface PlayerResult {
  hand: HandResult;
}

export interface ShowdownResult {
  players: PlayerResult[];
  /** Indizes der Gewinner; mehr als einer = Split-Pot. */
  winners: number[];
}

/** Showdown: Board (5 Karten) und Hände (je 2 Karten). Wirft bei doppelten Karten. */
export function determineWinners(board: readonly Card[], hands: readonly (readonly Card[])[]): ShowdownResult {
  const all = [...board, ...hands.flat()];
  const dups = findDuplicates(all);
  if (dups.length > 0) throw new Error(`Doppelte Karte(n): ${cardsToString(dups)}.`);

  const players = hands.map((h) => ({ hand: evaluateBest([...h, ...board]) }));
  let winners: number[] = [];
  let best: HandResult | null = null;
  players.forEach((p, i) => {
    const c = best === null ? 1 : compareHands(p.hand, best);
    if (c > 0) {
      best = p.hand;
      winners = [i];
    } else if (c === 0) {
      winners.push(i);
    }
  });
  return { players, winners };
}
