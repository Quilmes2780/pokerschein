import { type Card, type Rank, SUITS, cardIndex } from '../src/engine/cards';

/** Alle Kombinationen zweier Starthände mit gegebenen Rängen, ohne doppelte Karten, bis auf Farbvertauschung eindeutig. */
export function suitVariants(r1: [Rank, Rank], r2: [Rank, Rank], filter?: (a: Card[], b: Card[]) => boolean) {
  const out: { a: Card[]; b: Card[] }[] = [];
  const keys = new Set<string>();
  for (const s1 of SUITS) for (const s2 of SUITS) for (const s3 of SUITS) for (const s4 of SUITS) {
    const a: Card[] = [{ rank: r1[0], suit: s1 }, { rank: r1[1], suit: s2 }];
    const b: Card[] = [{ rank: r2[0], suit: s3 }, { rank: r2[1], suit: s4 }];
    const all = [...a, ...b];
    if (new Set(all.map(cardIndex)).size !== 4) continue;
    if (filter && !filter(a, b)) continue;
    // Farben in Reihenfolge des ersten Auftretens umbenennen; Karten innerhalb einer Hand sortieren
    const map = new Map<string, number>();
    const label = (c: Card) => {
      if (!map.has(c.suit)) map.set(c.suit, map.size);
      return `${c.rank}${map.get(c.suit)}`;
    };
    const ka = a.map(label).sort().join(',');
    const kb = b.map(label).sort().join(',');
    // zweite Normalisierung: unabhängig von der Reihenfolge innerhalb der Hände
    const key = [ka, kb].join('|');
    if (keys.has(key)) continue;
    keys.add(key);
    out.push({ a, b });
  }
  return out;
}
