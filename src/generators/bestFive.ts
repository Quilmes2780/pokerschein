/**
 * „Beste fünf Karten" (Konzept 4): sieben Karten, die fünf der besten Hand anklicken.
 * Jede gleichwertige Lösung wird akzeptiert.
 * Stufen nach Handklasse (Konzept 4):
 * Stufe 1: Paar, zwei Paare, Drilling · Stufe 2: Straße, Flush, Full House, Vierling
 * Stufe 3: Fallen – drei Paare, zwei Drillinge, sechs Karten einer Farbe, sechs Karten in Folge, Vierling
 */
import type { PickCardsQuestion } from '../data/types';
import { type Card, type Rng, cardToString } from '../engine/cards';
import { HandCategory, allBestFives } from '../engine/evaluator';
import { attempt, deal, genId, handText, str } from './common';

export function isTrapHand(cards: readonly Card[]): boolean {
  const byRank = new Map<number, number>();
  const bySuit = new Map<string, number>();
  for (const c of cards) {
    byRank.set(c.rank, (byRank.get(c.rank) ?? 0) + 1);
    bySuit.set(c.suit, (bySuit.get(c.suit) ?? 0) + 1);
  }
  const counts = [...byRank.values()];
  const pairs = counts.filter((n) => n === 2).length;
  const trips = counts.filter((n) => n === 3).length;
  if (pairs >= 3 || trips >= 2 || (trips === 1 && pairs >= 2) || counts.includes(4)) return true;
  if ([...bySuit.values()].some((n) => n >= 6)) return true;
  // sechs oder mehr verschiedene Ränge in Folge (Ass auch als 1)
  const ranks = new Set<number>(cards.map((c) => c.rank));
  if (ranks.has(14)) ranks.add(1);
  let run = 0;
  for (let r = 1; r <= 14; r++) {
    run = ranks.has(r) ? run + 1 : 0;
    if (run >= 6) return true;
  }
  return false;
}

/** Merksatz zur Falle, falls die sieben Karten eine typische Falle enthalten. */
export function trapNote(cards: readonly Card[]): string | null {
  const byRank = new Map<number, number>();
  const bySuit = new Map<string, number>();
  for (const c of cards) {
    byRank.set(c.rank, (byRank.get(c.rank) ?? 0) + 1);
    bySuit.set(c.suit, (bySuit.get(c.suit) ?? 0) + 1);
  }
  const counts = [...byRank.values()];
  if (counts.includes(4)) return 'Beim Vierling zählt als fünfte Karte die höchste übrige – egal ob aus Hand oder Board.';
  if (counts.filter((n) => n === 3).length >= 2)
    return 'Zwei Drillinge ergeben ein Full House: der höhere Drilling plus zwei Karten des niedrigeren.';
  if (counts.includes(3) && counts.filter((n) => n === 2).length >= 2)
    return 'Drilling plus zwei Paare: Zum Full House kommt das höhere Paar.';
  if (counts.filter((n) => n === 2).length >= 3)
    return 'Drei Paare gibt es nicht – nur die zwei höchsten zählen, die fünfte Karte ist die höchste übrige.';
  if ([...bySuit.values()].some((n) => n >= 6)) return 'Bei sechs oder sieben Karten einer Farbe zählen die fünf höchsten.';
  return 'Bei sechs Karten in Folge zählt die höchste Straße.';
}

export function generateBestFive(rng: Rng, level: 1 | 2 | 3): PickCardsQuestion {
  const { hero, board, best, note } = attempt(rng, (r) => {
    const cards = deal(r, 7);
    const best = allBestFives(cards);
    const cat = best[0].category;
    const trap = isTrapHand(cards);
    if (level === 1 && (cat < HandCategory.OnePair || cat > HandCategory.ThreeOfAKind || trap)) return null;
    if (level === 2 && (cat < HandCategory.Straight || trap)) return null;
    if (level === 3 && !trap) return null;
    return { hero: cards.slice(0, 2), board: cards.slice(2), best, note: trap ? trapNote(cards) : null };
  });
  const h = best[0];
  const usesHero = h.cards.filter((c) => hero.some((x) => x.rank === c.rank && x.suit === c.suit)).length;
  return {
    id: genId('fuenf'),
    chapter: 2,
    stoff: 'grund',
    points: 5,
    showdownError: true,
    difficulty: level,
    type: 'pick-cards',
    question: 'Klicke die fünf Karten an, die deine beste Hand bilden.',
    cards: { hero: str(hero), board: str(board) },
    solutions: best.map((b) => b.cards.map(cardToString)),
    explanation:
      `Beste Hand: ${handText(h)}. ` +
      (usesHero === 0
        ? 'Keine deiner eigenen Karten verbessert das Board – das Board spielt.'
        : `Du verwendest ${usesHero === 1 ? 'eine' : 'beide'} deiner Handkarten.`) +
      (best.length > 1 ? ` Es gibt ${best.length} gleichwertige Lösungen; jede zählt als richtig.` : '') +
      (note ? ` Falle: ${note}` : ''),
    tags: ['generiert', 'beste-fuenf'],
  };
}
