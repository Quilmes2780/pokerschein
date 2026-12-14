import { describe, expect, it } from 'vitest';
import { type Card, fullDeck, parseCards, ranksToString } from '../src/engine/cards';
import {
  type HandClass,
  HandCategory,
  allBestFives,
  compareHands,
  describeHand,
  determineWinners,
  evaluate5,
  evaluateBest,
  handClass,
} from '../src/engine/evaluator';

const best = (s: string) => evaluateBest(parseCards(s));
const five = (s: string) => evaluate5(parseCards(s));

/** Showdown mit Board und Händen in Notation; liefert Gewinner-Indizes. */
function showdown(board: string, ...hands: string[]) {
  return determineWinners(parseCards(board), hands.map((h) => parseCards(h)));
}

describe('Pflicht-Tests (Konzept 7.3)', () => {
  it('Wheel: A-2-3-4-5 ist eine Straße, die niedrigste', () => {
    const wheel = five('Ah 2c 3d 4s 5h');
    expect(wheel.category).toBe(HandCategory.Straight);
    expect(wheel.ranks).toEqual([5]);
    expect(ranksToString(wheel.cards)).toBe('5-4-3-2-A');
    // 2-3-4-5-6 schlägt das Wheel, obwohl das Wheel ein Ass enthält
    expect(compareHands(five('2h 3c 4d 5s 6h'), wheel)).toBeGreaterThan(0);
    // Wheel schlägt Drilling
    expect(compareHands(wheel, five('Ah Ac Ad Ks Qh'))).toBeGreaterThan(0);
    // Wheel aus sieben Karten
    const seven = best('Ah 2c 3d 4s 5h Kd 9c');
    expect(seven.category).toBe(HandCategory.Straight);
    expect(seven.ranks).toEqual([5]);
    // 6 verdrängt das Ass: 2-3-4-5-6 ist besser als das Wheel
    expect(best('Ah 2c 3d 4s 5h 6d 9c').ranks).toEqual([6]);
    // Straight-Flush-Wheel
    const sfWheel = five('Ad 2d 3d 4d 5d');
    expect(sfWheel.category).toBe(HandCategory.StraightFlush);
    expect(handClass(sfWheel)).toBe('straight-flush');
  });

  it('keine Straße „um die Ecke" (Q-K-A-2-3, K-A-2-3-4, J-Q-K-A-2)', () => {
    for (const s of ['Qh Kc Ad 2s 3h', 'Kh Ac 2d 3s 4h', 'Jh Qc Kd As 2h']) {
      expect(five(s).category).toBe(HandCategory.HighCard);
    }
    // auch nicht in sieben Karten versteckt
    expect(best('Qh Kc Ad 2s 3h 8c 9d').category).toBe(HandCategory.HighCard);
    // A-K-Q-J-T ist dagegen eine Straße
    expect(five('Ah Kc Qd Js Th').ranks).toEqual([14]);
  });

  it('Flush gegen Flush: Vergleich von der höchsten bis zur fünften Karte', () => {
    // 02-007: A-K-9-6-3 schlägt K-Q-J-9-6
    expect(showdown('Ks 9s 6s 3s 2h', 'As 4d', 'Qs Js').winners).toEqual([0]);
    // Unterschied erst bei der fünften Karte: A-K-9-6-4 gegen A-K-9-6-3
    const a = five('As Ks 9s 6s 4s');
    const b = five('Ah Kh 9h 6h 3h');
    expect(a.category).toBe(HandCategory.Flush);
    expect(compareHands(a, b)).toBeGreaterThan(0);
    // Board-Flush, beide Spieler verbessern nicht → Split
    expect(showdown('As Ks 9s 6s 4s', '2h 3d', 'Qh Jd').winners).toEqual([0, 1]);
    // Niedrige eigene Pik-Karte verbessert den Board-Flush nicht, wenn sie unter der fünften liegt
    expect(showdown('As Ks 9s 6s 4s', '2s 3d', 'Qh Jd').winners).toEqual([0, 1]);
    // Höhere eigene Pik-Karte verbessert ihn
    expect(showdown('As Ks 9s 6s 4s', '5s 3d', 'Qh Jd').winners).toEqual([0]);
    // Farben haben keinen Rang: gleicher Flush in verschiedenen Farben → gleich
    expect(compareHands(five('Ah Kh 9h 6h 3h'), five('Ac Kc 9c 6c 3c'))).toBe(0);
  });

  it('drei Paare auf 7 Karten: nur die zwei höchsten Paare plus bester Kicker', () => {
    // 02-006: Q-Q-9-9-K schlägt 9-9-5-5-A
    const r = showdown('9h 9c 5d 5s Kh', 'Ac 2d', 'Qh Qd');
    expect(r.winners).toEqual([1]);
    expect(r.players[1].hand.ranks).toEqual([12, 9, 13]);
    expect(r.players[0].hand.ranks).toEqual([9, 5, 14]);

    // Kicker kommt aus dem dritten Paar, wenn es höher ist als die Einzelkarte
    const h1 = best('Kh Kd 7s 7c 4h 4d 2c');
    expect(h1.category).toBe(HandCategory.TwoPair);
    expect(h1.ranks).toEqual([13, 7, 4]);
    expect(h1.cards).toHaveLength(5);

    // Einzelkarte höher als das dritte Paar → sie ist der Kicker
    const h2 = best('Kh Kd 7s 7c 3h 3d Ac');
    expect(h2.ranks).toEqual([13, 7, 14]);
    expect(ranksToString(h2.cards)).toBe('K-K-7-7-A');
  });

  it('zwei Drillinge auf 7 Karten → Full House (höherer Drilling voll des niedrigeren)', () => {
    const h = best('9h 9c 9d 5s 5h 5d Kc');
    expect(h.category).toBe(HandCategory.FullHouse);
    expect(h.ranks).toEqual([9, 5]);
    expect(ranksToString(h.cards)).toBe('9-9-9-5-5');
    // Drilling + zwei Paare → bestes Paar zum Full House
    expect(best('9h 9c 9d 5s 5h Kd Kc').ranks).toEqual([9, 13]);
  });

  it('Board spielt → Split-Pot', () => {
    // 01-005: Board ist Full House K-K-K-Q-Q, 7-7 verbessert nicht
    const r = showdown('Ks Kh Kd Qc Qs', 'Ah 2c', '7d 7h');
    expect(r.winners).toEqual([0, 1]);
    expect(r.players[1].hand.ranks).toEqual([13, 12]);
    // 02-005: beide haben die Straße A-K-Q-J-T, kein Flush (nur vier Herz)
    const s = showdown('Ah Kh Qc Jd 3s', 'Tc 2c', 'Th 9h');
    expect(s.winners).toEqual([0, 1]);
    expect(s.players[1].hand.category).toBe(HandCategory.Straight);
    // Board-Straße, niemand hat eine höhere
    expect(showdown('5h 6c 7d 8s 9h', 'Ac Kd', '2c 2d').winners).toEqual([0, 1]);
  });

  it('Vierling auf dem Board → der Kicker entscheidet', () => {
    expect(showdown('8c 8d 8h 8s 4c', 'Ah 2d', 'Kh Kd').winners).toEqual([0]);
    // Beide Hände kleiner als der Board-Kicker → Split
    expect(showdown('8c 8d 8h 8s Kc', '2h 3d', '5h 6d').winners).toEqual([0, 1]);
    // Paar auf der Hand ist kein Full House, wenn das Board Vierling zeigt – Kicker zählt
    const r = showdown('8c 8d 8h 8s 4c', 'Ah 2d', '5h 5d');
    expect(r.winners).toEqual([0]);
    expect(r.players[1].hand.category).toBe(HandCategory.FourOfAKind);
    expect(r.players[1].hand.ranks).toEqual([8, 5]);
  });

  it('Straight Flush schlägt eine höhere normale Straße', () => {
    const sf = best('5h 6h 7h 8h 9h 2c 3d');
    expect(sf.category).toBe(HandCategory.StraightFlush);
    // Board 5h 6h 7h 8h Ts: Spieler 1 hat 9h (Straight Flush bis 9), Spieler 2 J-9 (Straße bis J)
    const r = showdown('5h 6h 7h 8h Ts', '9h 2c', 'Jd 9c');
    expect(r.players[1].hand.category).toBe(HandCategory.Straight);
    expect(r.players[1].hand.ranks).toEqual([11]);
    expect(r.players[0].hand.category).toBe(HandCategory.StraightFlush);
    expect(r.winners).toEqual([0]);
    // Auch der Straight-Flush-Wheel schlägt die Broadway-Straße
    expect(compareHands(five('Ad 2d 3d 4d 5d'), five('Ah Kc Qd Js Th'))).toBeGreaterThan(0);
  });
});

describe('Startfragen aus Abschnitt 5', () => {
  it('02-004: Kicker entscheidet (A-A-K-9-7 schlägt A-A-Q-9-7)', () => {
    const r = showdown('Ah 7c 4d 2s 9h', 'Ad Kc', 'As Qh');
    expect(r.winners).toEqual([0]);
    expect(ranksToString(r.players[0].hand.cards)).toBe('A-A-K-9-7');
    expect(ranksToString(r.players[1].hand.cards)).toBe('A-A-Q-9-7');
  });

  it('02-010: Vierling schlägt Full House', () => {
    const r = showdown('8c 8d 8h 4s 4c', '8s 2d', 'Ah Ad');
    expect(r.winners).toEqual([0]);
    expect(r.players[0].hand.category).toBe(HandCategory.FourOfAKind);
    expect(r.players[1].hand.category).toBe(HandCategory.FullHouse);
    expect(r.players[1].hand.ranks).toEqual([8, 14]);
  });
});

describe('weitere Eigenschaften', () => {
  it('Rangfolge der Kategorien', () => {
    const hands = [
      'Ah Kd 9c 6s 3h', // Höchste Karte
      'Ah Ad 9c 6s 3h', // Paar
      'Ah Ad 9c 9s 3h', // Zwei Paare
      'Ah Ad Ac 6s 3h', // Drilling
      '6h 7d 8c 9s Th', // Straße
      'Ah Kh 9h 6h 3h', // Flush
      'Ah Ad Ac 6s 6h', // Full House
      'Ah Ad Ac As 3h', // Vierling
      '6h 7h 8h 9h Th', // Straight Flush
      'Ah Kh Qh Jh Th', // Royal Flush
    ].map(five);
    for (let i = 1; i < hands.length; i++) {
      expect(compareHands(hands[i], hands[i - 1])).toBeGreaterThan(0);
      expect(hands[i].score).toBeGreaterThan(hands[i - 1].score);
    }
    expect(handClass(hands[9])).toBe('royal-flush');
  });

  it('score hat dieselbe Ordnung wie compareHands', () => {
    const deck = fullDeck();
    let seed = 7;
    const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
    for (let t = 0; t < 2000; t++) {
      const pick = (): Card[] => {
        const d = deck.slice();
        const out: Card[] = [];
        for (let i = 0; i < 7; i++) out.push(d.splice(Math.floor(rnd() * d.length), 1)[0]);
        return out;
      };
      const a = evaluateBest(pick());
      const b = evaluateBest(pick());
      expect(Math.sign(a.score - b.score)).toBe(Math.sign(compareHands(a, b)));
    }
  });

  it('gewertete Karten sind fünf, stammen aus der Eingabe und ergeben dieselbe Bewertung', () => {
    const input = parseCards('Ks 9s 6s 3s 2h As 4d');
    const h = evaluateBest(input);
    expect(h.cards).toHaveLength(5);
    for (const c of h.cards) expect(input).toContainEqual(c);
    expect(evaluate5(h.cards).score).toBe(h.score);
  });

  it('allBestFives liefert alle gleichwertigen Lösungen', () => {
    // Board-Straße 5-9, eigene Karten irrelevant → genau eine Lösung (das Board)
    expect(allBestFives(parseCards('5h 6c 7d 8s 9h 2c 2d'))).toHaveLength(1);
    // Zwei gleichwertige Kicker-Karten (zwei Könige): K-K-K-K + A, Ass gibt es zweimal
    const multi = allBestFives(parseCards('Kh Kd Kc Ks Ah Ad 2c'));
    expect(multi).toHaveLength(2);
  });

  it('lehnt doppelte Karten und falsche Anzahl ab', () => {
    expect(() => best('Ah Ah Kd Qc Js')).toThrow(/Doppelt/);
    expect(() => best('Ah Kd Qc Js')).toThrow();
    expect(() => showdown('Ah Kd Qc Js Th', 'Ah 2c', '3d 4d')).toThrow(/Doppelt/);
  });

  it('deutsche Beschreibungen', () => {
    expect(describeHand(best('Qh Qd 9h 9c 5d 5s Kh'))).toBe('Zwei Paare: Damen und Neunen, Kicker König');
    expect(describeHand(five('Ah 2c 3d 4s 5h'))).toBe('Straße A-2-3-4-5 (Wheel)');
    expect(describeHand(five('Ks Kh Kd Qc Qs'))).toBe('Full House: Könige voller Damen');
    expect(describeHand(five('7h 7d 7c 2s 9h'))).toBe('Drilling Siebenen');
  });
});

describe('Häufigkeitstest über alle 2.598.960 Fünferhände (Konzept 7.3)', () => {
  it('liefert exakt die bekannten Häufigkeiten', () => {
    const deck = fullDeck();
    const counts: Record<HandClass, number> = {
      'royal-flush': 0,
      'straight-flush': 0,
      'four-of-a-kind': 0,
      'full-house': 0,
      flush: 0,
      straight: 0,
      'three-of-a-kind': 0,
      'two-pair': 0,
      'one-pair': 0,
      'high-card': 0,
    };
    const hand: Card[] = new Array(5);
    let total = 0;
    for (let a = 0; a < 48; a++) {
      hand[0] = deck[a];
      for (let b = a + 1; b < 49; b++) {
        hand[1] = deck[b];
        for (let c = b + 1; c < 50; c++) {
          hand[2] = deck[c];
          for (let d = c + 1; d < 51; d++) {
            hand[3] = deck[d];
            for (let e = d + 1; e < 52; e++) {
              hand[4] = deck[e];
              counts[handClass(evaluate5(hand))]++;
              total++;
            }
          }
        }
      }
    }
    expect(total).toBe(2_598_960);
    expect(counts).toEqual({
      'royal-flush': 4,
      'straight-flush': 36, // zusammen mit Royal Flush: 40
      'four-of-a-kind': 624,
      'full-house': 3_744,
      flush: 5_108,
      straight: 10_200,
      'three-of-a-kind': 54_912,
      'two-pair': 123_552,
      'one-pair': 1_098_240,
      'high-card': 1_302_540,
    });
  });
});
