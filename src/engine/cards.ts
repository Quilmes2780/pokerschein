/**
 * Kartenmodell: Typen, Parser für die Notation „Ah", Deck, seedbares Mischen.
 *
 * Notation (Konzept 3.2): Rang 2–9, T, J, Q, K, A + Farbe s (Pik), h (Herz), d (Karo), c (Kreuz).
 */

export type Suit = 's' | 'h' | 'd' | 'c';
/** Rang als Zahl: 2–10, J = 11, Q = 12, K = 13, A = 14. */
export type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;

export interface Card {
  readonly rank: Rank;
  readonly suit: Suit;
}

export const SUITS: readonly Suit[] = ['s', 'h', 'd', 'c'];
export const RANKS: readonly Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

const RANK_CHAR_TO_VALUE: Record<string, Rank> = {
  '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9,
  T: 10, J: 11, Q: 12, K: 13, A: 14,
};

const RANK_VALUE_TO_CHAR: Record<Rank, string> = {
  2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9',
  10: 'T', 11: 'J', 12: 'Q', 13: 'K', 14: 'A',
};

/** Deutsche Rangnamen (Einzahl). */
export const RANK_NAMES_DE: Record<Rank, string> = {
  2: 'Zwei', 3: 'Drei', 4: 'Vier', 5: 'Fünf', 6: 'Sechs', 7: 'Sieben', 8: 'Acht',
  9: 'Neun', 10: 'Zehn', 11: 'Bube', 12: 'Dame', 13: 'König', 14: 'Ass',
};

/** Deutsche Rangnamen (Mehrzahl), z. B. für „Paar Könige". */
export const RANK_NAMES_DE_PLURAL: Record<Rank, string> = {
  2: 'Zweien', 3: 'Dreien', 4: 'Vieren', 5: 'Fünfen', 6: 'Sechsen', 7: 'Siebenen',
  8: 'Achten', 9: 'Neunen', 10: 'Zehnen', 11: 'Buben', 12: 'Damen', 13: 'Könige', 14: 'Asse',
};

/** Kurzzeichen für die Kartenecke (deutsch: B, D, K, A; Zehn als „10"). */
export const RANK_LABELS_DE: Record<Rank, string> = {
  2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9',
  10: '10', 11: 'B', 12: 'D', 13: 'K', 14: 'A',
};

export const SUIT_NAMES_DE: Record<Suit, string> = {
  s: 'Pik', h: 'Herz', d: 'Karo', c: 'Kreuz',
};

export const SUIT_SYMBOLS: Record<Suit, string> = {
  s: '♠', h: '♥', d: '♦', c: '♣',
};

/** Parst eine Karte in Notation „Ah", „Td", „9c". Wirft bei ungültiger Eingabe. */
export function parseCard(text: string): Card {
  const t = text.trim();
  if (t.length !== 2) {
    throw new Error(`Ungültige Karte „${text}": erwartet zwei Zeichen, z. B. „Ah".`);
  }
  const rank = RANK_CHAR_TO_VALUE[t[0].toUpperCase()];
  const suit = t[1].toLowerCase() as Suit;
  if (rank === undefined) throw new Error(`Ungültiger Rang in „${text}".`);
  if (!SUITS.includes(suit)) throw new Error(`Ungültige Farbe in „${text}".`);
  return { rank, suit };
}

/** Parst mehrere Karten, getrennt durch Leerzeichen oder Kommas („Ah Kd" oder ["Ah","Kd"]). */
export function parseCards(input: string | readonly string[]): Card[] {
  const parts = typeof input === 'string' ? input.split(/[\s,]+/).filter(Boolean) : input;
  return parts.map(parseCard);
}

export function cardToString(card: Card): string {
  return RANK_VALUE_TO_CHAR[card.rank] + card.suit;
}

export function cardsToString(cards: readonly Card[]): string {
  return cards.map(cardToString).join(' ');
}

/** Deutscher Name einer Karte, z. B. „Herz-Ass" (für aria-label). */
export function cardNameDe(card: Card): string {
  return `${SUIT_NAMES_DE[card.suit]}-${RANK_NAMES_DE[card.rank]}`;
}

/** Ränge als Kurzfolge, z. B. „A-A-K-9-7". */
export function ranksToString(cards: readonly Card[]): string {
  return cards.map((c) => RANK_VALUE_TO_CHAR[c.rank]).join('-');
}

export function rankChar(rank: Rank): string {
  return RANK_VALUE_TO_CHAR[rank];
}

export function sameCard(a: Card, b: Card): boolean {
  return a.rank === b.rank && a.suit === b.suit;
}

/** Eindeutige Zahl 0–51 je Karte. */
export function cardIndex(card: Card): number {
  return (card.rank - 2) * 4 + SUITS.indexOf(card.suit);
}

/** Liefert die doppelt vorkommenden Karten (leer, wenn alle verschieden). */
export function findDuplicates(cards: readonly Card[]): Card[] {
  const seen = new Set<number>();
  const dups: Card[] = [];
  for (const c of cards) {
    const i = cardIndex(c);
    if (seen.has(i)) dups.push(c);
    seen.add(i);
  }
  return dups;
}

/** Vollständiges, sortiertes Deck mit 52 Karten. */
export function fullDeck(): Card[] {
  const deck: Card[] = [];
  for (const rank of RANKS) for (const suit of SUITS) deck.push({ rank, suit });
  return deck;
}

/** Zufallsgenerator: liefert Zahlen in [0, 1). */
export type Rng = () => number;

/** Seedbarer Zufallsgenerator (mulberry32) – gleiche Seed, gleiche Folge. */
export function createRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates-Mischen; gibt eine neue Liste zurück. */
export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Gemischtes Deck ohne die angegebenen Karten. */
export function shuffledDeck(rng: Rng = Math.random, exclude: readonly Card[] = []): Card[] {
  const excluded = new Set(exclude.map(cardIndex));
  return shuffle(fullDeck().filter((c) => !excluded.has(cardIndex(c))), rng);
}
