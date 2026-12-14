/**
 * Belege für Zahlen und nicht automatisch validierte Kartenaussagen in Kapitel 2 und 12.
 */
import { describe, expect, it } from 'vitest';
import { type Card, cardToString, fullDeck, parseCards } from '../src/engine/cards';
import { compareHands, evaluate5, evaluateBest, HandCategory, handClassNameDe } from '../src/engine/evaluator';
import { choose } from '../src/engine/equity';

describe('Kapitel 2', () => {
  it('02-032: 624 Vierlinge unter 2.598.960 Fünferhänden (exakte Aufzählung)', () => {
    const deck = fullDeck();
    let total = 0;
    let quads = 0;
    for (let a = 0; a < 52; a++)
      for (let b = a + 1; b < 52; b++)
        for (let c = b + 1; c < 52; c++)
          for (let d = c + 1; d < 52; d++)
            for (let e = d + 1; e < 52; e++) {
              total++;
              if (evaluate5([deck[a], deck[b], deck[c], deck[d], deck[e]]).category === HandCategory.FourOfAKind) quads++;
            }
    expect(total).toBe(2_598_960);
    expect(total).toBe(choose(52, 5));
    expect(quads).toBe(624);
    expect(13 * 48).toBe(624);
  }, 120_000);

  it('02-018: Full House nur mit J-9, 9-9 und 4-4 auf Js Jd 9c 4h 2s', () => {
    const board = parseCards('Js Jd 9c 4h 2s');
    const cls = (h: string) => handClassNameDe(evaluateBest([...parseCards(h), ...board]));
    expect(cls('Jc 9s')).toBe('Full House');
    expect(cls('9d 9h')).toBe('Full House');
    expect(cls('4d 4s')).toBe('Full House');
    expect(cls('Jh Ac')).toBe('Drilling');
    expect(cls('4c 2c')).toBe('Zwei Paare');
  });
});

describe('Kapitel 12', () => {
  const outs = (hand: string, flop: string) => {
    const known = parseCards(`${hand} ${flop}`);
    return fullDeck().filter(
      (c) => !known.some((k) => k.rank === c.rank && k.suit === c.suit) && evaluateBest([...known, c]).category >= HandCategory.Straight,
    ).length;
  };

  it('12-011: Open-Ender 8 Outs, Gutshot 4 Outs', () => {
    expect(outs('8c 9d', 'Tc Jh 3s')).toBe(8);
    expect(outs('8c 9d', 'Jh Qs 3c')).toBe(4);
  });

  it('12-012: Qh Jh ist auf Ah Kh 7h 4c 2d die einzige Nuts-Hand', () => {
    const board = parseCards('Ah Kh 7h 4c 2d');
    const rest = fullDeck().filter((c) => !board.some((b) => b.rank === c.rank && b.suit === c.suit));
    let best: { hand: Card[]; res: ReturnType<typeof evaluateBest> }[] = [];
    for (let i = 0; i < rest.length; i++)
      for (let j = i + 1; j < rest.length; j++) {
        const hand = [rest[i], rest[j]];
        const res = evaluateBest([...hand, ...board]);
        const cmp = best.length ? compareHands(res, best[0].res) : 1;
        if (cmp > 0) best = [{ hand, res }];
        else if (cmp === 0) best.push({ hand, res });
      }
    expect(best).toHaveLength(1);
    expect(best[0].hand.map(cardToString).sort()).toEqual(['Jh', 'Qh']);
    // Falsche Antworten: Drilling, Straße, Zwei Paare – alle schwächer als ein Flush
    const cls = (h: string) => handClassNameDe(evaluateBest([...parseCards(h), ...board]));
    expect(cls('As Ac')).toBe('Drilling');
    expect(cls('5s 3c')).toBe('Straße');
    expect(cls('Ad Kc')).toBe('Zwei Paare');
  });
});
