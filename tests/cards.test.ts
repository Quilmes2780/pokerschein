import { describe, expect, it } from 'vitest';
import {
  cardIndex,
  cardNameDe,
  cardToString,
  createRng,
  findDuplicates,
  fullDeck,
  parseCard,
  parseCards,
  shuffle,
  shuffledDeck,
} from '../src/engine/cards';

describe('cards', () => {
  it('parst die Notation „Ah", „Td", „2c"', () => {
    expect(parseCard('Ah')).toEqual({ rank: 14, suit: 'h' });
    expect(parseCard('Td')).toEqual({ rank: 10, suit: 'd' });
    expect(parseCard('2c')).toEqual({ rank: 2, suit: 'c' });
    expect(parseCards('Ah Kd')).toHaveLength(2);
    expect(parseCards(['Qs', 'Jh']).map(cardToString)).toEqual(['Qs', 'Jh']);
  });

  it('lehnt ungültige Karten ab', () => {
    for (const bad of ['', 'A', '10h', '1h', 'Ax', 'Zh', 'Ahh']) {
      expect(() => parseCard(bad)).toThrow();
    }
  });

  it('Rundreise Text → Karte → Text für alle 52 Karten', () => {
    for (const c of fullDeck()) expect(parseCard(cardToString(c))).toEqual(c);
  });

  it('deutsche Kartennamen', () => {
    expect(cardNameDe(parseCard('Ah'))).toBe('Herz-Ass');
    expect(cardNameDe(parseCard('Ts'))).toBe('Pik-Zehn');
    expect(cardNameDe(parseCard('Qd'))).toBe('Karo-Dame');
    expect(cardNameDe(parseCard('Jc'))).toBe('Kreuz-Bube');
  });

  it('Deck hat 52 verschiedene Karten mit eindeutigem Index 0–51', () => {
    const deck = fullDeck();
    expect(deck).toHaveLength(52);
    expect(findDuplicates(deck)).toEqual([]);
    expect(new Set(deck.map(cardIndex)).size).toBe(52);
    expect(Math.min(...deck.map(cardIndex))).toBe(0);
    expect(Math.max(...deck.map(cardIndex))).toBe(51);
  });

  it('erkennt doppelte Karten', () => {
    expect(findDuplicates(parseCards('Ah Kd Ah')).map(cardToString)).toEqual(['Ah']);
  });

  it('Mischen ist mit Seed reproduzierbar und verliert keine Karten', () => {
    const a = shuffle(fullDeck(), createRng(42)).map(cardToString);
    const b = shuffle(fullDeck(), createRng(42)).map(cardToString);
    const c = shuffle(fullDeck(), createRng(43)).map(cardToString);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
    expect([...a].sort()).toEqual(fullDeck().map(cardToString).sort());
  });

  it('shuffledDeck lässt ausgeschlossene Karten weg', () => {
    const deck = shuffledDeck(createRng(1), parseCards('Ah Kd'));
    expect(deck).toHaveLength(50);
    expect(deck.map(cardToString)).not.toContain('Ah');
    expect(deck.map(cardToString)).not.toContain('Kd');
  });
});
