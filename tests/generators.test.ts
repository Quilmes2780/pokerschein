/**
 * Abnahme Phase 4 (Konzept 8): 1.000 generierte Aufgaben je Generator und Stufe laufen fehlerfrei
 * durch den Validator – richtige Antwort = Evaluator bzw. unabhängige Nachrechnung, keine doppelten Karten.
 */
import { describe, expect, it } from 'vitest';
import { validateQuestions } from '../src/data/validate';
import { createRng } from '../src/engine/cards';
import { GENERATORS } from '../src/generators';
import { isTrapHand } from '../src/generators/bestFive';
import { parseCards } from '../src/engine/cards';
import { isCorrect } from '../src/exam/grading';
import type { Question } from '../src/data/types';

const N = 1000;

describe('Generatoren: je 1.000 Aufgaben pro Stufe bestehen die Validierung', () => {
  for (const g of GENERATORS) {
    for (const { level } of g.levels) {
      it(`${g.title} – Stufe ${level}`, () => {
        const rng = createRng(1000 * level + g.id.length);
        const qs: Question[] = [];
        for (let i = 0; i < N; i++) qs.push(g.generate(rng, level));
        const errors = validateQuestions(qs, { generated: true });
        expect(errors.slice(0, 5)).toEqual([]);
        // Die gespeicherte Musterlösung muss auch über die normale Bewertung als richtig gelten.
        for (const q of qs) expect(isCorrect(q, solutionOf(q))).toBe(true);
      });
    }
  }
});

function solutionOf(q: Question) {
  switch (q.type) {
    case 'number':
      return { kind: 'number' as const, value: q.answer };
    case 'order':
      return { kind: 'order' as const, order: q.items };
    case 'pick-cards':
      return { kind: 'pick' as const, picked: q.solutions[0] };
    default:
      return { kind: 'choice' as const, selected: q.answers.flatMap((a, i) => (a.correct ? [i] : [])) };
  }
}

describe('Generatoren: Stufen liefern, was sie versprechen', () => {
  it('Beste fünf Karten, Stufe 3: immer eine Fallen-Hand', () => {
    const g = GENERATORS.find((x) => x.id === 'beste-fuenf')!;
    const rng = createRng(7);
    for (let i = 0; i < 200; i++) {
      const q = g.generate(rng, 3);
      if (q.type !== 'pick-cards') throw new Error('Typ');
      expect(isTrapHand(parseCards([...q.cards.hero, ...q.cards.board]))).toBe(true);
    }
  });

  it('isTrapHand erkennt die Fallen und lässt normale Hände durch', () => {
    expect(isTrapHand(parseCards(['Ah', 'Ad', 'Kc', 'Ks', 'Qh', 'Qd', '2c']))).toBe(true); // drei Paare
    expect(isTrapHand(parseCards(['Ah', 'Ad', 'Ac', 'Ks', 'Kh', 'Kd', '2c']))).toBe(true); // zwei Drillinge
    expect(isTrapHand(parseCards(['2h', '5h', '7h', '9h', 'Jh', 'Kh', '2c']))).toBe(true); // sechs Herz
    expect(isTrapHand(parseCards(['4c', '5d', '6h', '7s', '8c', '9d', 'Kh']))).toBe(true); // sechs in Folge
    expect(isTrapHand(parseCards(['Ac', '2d', '3h', '4s', '5c', '6d', 'Kh']))).toBe(true); // A-2-3-4-5-6
    expect(isTrapHand(parseCards(['Ah', 'Kd', '7c', '7s', '2h', '9d', '4c']))).toBe(false);
  });

  it('Wer gewinnt?, Stufe 2: Gewinner und Zweiter in derselben Handklasse', () => {
    const g = GENERATORS.find((x) => x.id === 'wer-gewinnt')!;
    const rng = createRng(11);
    for (let i = 0; i < 100; i++) {
      const q = g.generate(rng, 2);
      expect(q.explanation).toMatch(/verglichen wird Karte für Karte/);
    }
  });

  it('Outs, Stufe 2: Erklärung nennt vergiftete Outs', () => {
    const g = GENERATORS.find((x) => x.id === 'outs')!;
    const rng = createRng(13);
    for (let i = 0; i < 100; i++) expect(g.generate(rng, 2).explanation).toMatch(/Vergiftet/);
  });

  it('Gleicher Seed → gleiche Aufgabe (Reproduzierbarkeit)', () => {
    for (const g of GENERATORS) {
      const a = g.generate(createRng(42), g.levels[0].level);
      const b = g.generate(createRng(42), g.levels[0].level);
      expect({ ...a, id: '' }).toEqual({ ...b, id: '' });
    }
  });
});

describe('Validator erkennt manipulierte generierte Aufgaben', () => {
  const gen = (id: string, level = 1, seed = 5) => GENERATORS.find((g) => g.id === id)!.generate(createRng(seed), level);
  const errs = (q: Question) => validateQuestions([q], { generated: true });

  it('falsche Outs-Zahl', () => {
    const q = gen('outs');
    if (q.type !== 'number') throw new Error('Typ');
    expect(errs({ ...q, answer: q.answer + 1 }).length).toBeGreaterThan(0);
  });
  it('falsche Pot-Odds', () => {
    const q = gen('pot-odds', 2);
    if (q.type !== 'number') throw new Error('Typ');
    expect(errs({ ...q, answer: q.answer + 2 }).length).toBeGreaterThan(0);
  });
  it('falsche Lösung bei „Beste fünf Karten"', () => {
    const q = gen('beste-fuenf');
    if (q.type !== 'pick-cards') throw new Error('Typ');
    const wrong = [...q.cards.hero, ...q.cards.board].filter((c) => !q.solutions[0].includes(c)).slice(0, 1);
    expect(errs({ ...q, solutions: [[...q.solutions[0].slice(1), ...wrong]] }).length).toBeGreaterThan(0);
  });
  it('vertauschte Reihenfolge beim Sortieren', () => {
    const q = gen('sortieren');
    if (q.type !== 'order' || !q.itemCards) throw new Error('Typ');
    const items = [q.items[1], q.items[0], ...q.items.slice(2)];
    const itemCards = [q.itemCards[1], q.itemCards[0], ...q.itemCards.slice(2)];
    expect(errs({ ...q, items, itemCards }).length).toBeGreaterThan(0);
  });
  it('falscher Gewinner', () => {
    const q = gen('wer-gewinnt');
    if (q.type !== 'single' && q.type !== 'multi') throw new Error('Typ');
    const answers = q.answers.map((a) => ({ ...a, correct: !a.correct }));
    expect(errs({ ...q, answers }).length).toBeGreaterThan(0);
  });
  it('falsche Handklasse und falsche Position', () => {
    for (const id of ['handklasse', 'position']) {
      const q = gen(id);
      if (q.type !== 'single' && q.type !== 'table') throw new Error('Typ');
      const i = q.answers.findIndex((a) => a.correct);
      const j = (i + 1) % q.answers.length;
      const answers = q.answers.map((a, k) => ({ ...a, correct: k === j }));
      expect(errs({ ...q, answers }).length).toBeGreaterThan(0);
    }
  });
  it('doppelte Karte', () => {
    const q = gen('outs');
    if (!q.cards?.board || !q.cards.hero) throw new Error('Karten');
    const broken = { ...q, cards: { ...q.cards, board: [q.cards.hero[0], ...q.cards.board.slice(1)] } } as Question;
    expect(errs(broken).length).toBeGreaterThan(0);
  });
});
