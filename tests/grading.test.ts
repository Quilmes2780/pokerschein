import { describe, expect, it } from 'vitest';
import { hasResponse, isCorrect, parseNumberInput } from '../src/exam/grading';
import type { ChoiceQuestion, NumberQuestion, OrderQuestion } from '../src/data/types';
import { positionLongName, positionOf, positionOrder } from '../src/engine/positions';

const base = { id: '99-001', chapter: 1, stoff: 'grund' as const, points: 3 as const, question: '?', explanation: '.' };
const multi: ChoiceQuestion = {
  ...base,
  type: 'multi',
  answers: [
    { text: 'a', correct: true },
    { text: 'b', correct: false },
    { text: 'c', correct: true },
  ],
};
const num: NumberQuestion = { ...base, type: 'number', answer: 33, tolerance: 1 };
const order: OrderQuestion = { ...base, type: 'order', items: ['x', 'y', 'z'] };

describe('Bewertung', () => {
  it('multi: nur genau die richtigen Kästchen zählen', () => {
    expect(isCorrect(multi, { kind: 'choice', selected: [0, 2] })).toBe(true);
    expect(isCorrect(multi, { kind: 'choice', selected: [2, 0] })).toBe(true);
    expect(isCorrect(multi, { kind: 'choice', selected: [0] })).toBe(false);
    expect(isCorrect(multi, { kind: 'choice', selected: [0, 1, 2] })).toBe(false);
    expect(isCorrect(multi, { kind: 'choice', selected: [] })).toBe(false);
  });

  it('number: Toleranz', () => {
    expect(isCorrect(num, { kind: 'number', value: 33 })).toBe(true);
    expect(isCorrect(num, { kind: 'number', value: 34 })).toBe(true);
    expect(isCorrect(num, { kind: 'number', value: 33.3 })).toBe(true);
    expect(isCorrect(num, { kind: 'number', value: 35 })).toBe(false);
    expect(isCorrect(num, { kind: 'number', value: null })).toBe(false);
  });

  it('order: exakte Reihenfolge', () => {
    expect(isCorrect(order, { kind: 'order', order: ['x', 'y', 'z'] })).toBe(true);
    expect(isCorrect(order, { kind: 'order', order: ['y', 'x', 'z'] })).toBe(false);
  });

  it('Zahleneingabe mit Komma und Tausenderpunkt', () => {
    expect(parseNumberInput('33')).toBe(33);
    expect(parseNumberInput('19,6')).toBe(19.6);
    expect(parseNumberInput('1.326')).toBe(1326);
    expect(parseNumberInput('1326')).toBe(1326);
    expect(parseNumberInput(' 25 ')).toBe(25);
    expect(parseNumberInput('')).toBeNull();
    expect(parseNumberInput('abc')).toBeNull();
    expect(parseNumberInput('3,3,3')).toBeNull();
  });

  it('hasResponse', () => {
    expect(hasResponse(undefined)).toBe(false);
    expect(hasResponse({ kind: 'choice', selected: [] })).toBe(false);
    expect(hasResponse({ kind: 'choice', selected: [1] })).toBe(true);
    expect(hasResponse({ kind: 'number', value: null })).toBe(false);
  });
});

describe('Positionen', () => {
  it('9 Spieler wie im Konzept', () => {
    expect(positionOrder(9)).toEqual(['SB', 'BB', 'UTG', 'UTG+1', 'UTG+2', 'LJ', 'HJ', 'CO', 'BTN']);
  });
  it('6 Spieler', () => {
    expect(positionOrder(6)).toEqual(['SB', 'BB', 'UTG', 'HJ', 'CO', 'BTN']);
  });
  it('jede Tischgröße hat eindeutige Namen, beginnt mit SB/BB und endet mit dem Button', () => {
    for (let n = 4; n <= 10; n++) {
      const o = positionOrder(n);
      expect(o).toHaveLength(n);
      expect(new Set(o).size).toBe(n);
      expect(o.slice(0, 3)).toEqual(['SB', 'BB', 'UTG']);
      expect(o[n - 1]).toBe('BTN');
    }
  });
  it('Sitz → Position (Sitze im Uhrzeigersinn, SB links vom Button)', () => {
    expect(positionOf(9, 6, 6)).toBe('BTN');
    expect(positionOf(9, 6, 7)).toBe('SB');
    expect(positionOf(9, 6, 8)).toBe('BB');
    expect(positionOf(9, 6, 9)).toBe('UTG');
    expect(positionOf(9, 6, 5)).toBe('CO');
    expect(positionOf(9, 9, 1)).toBe('SB');
    expect(positionLongName(positionOf(9, 6, 5))).toBe('Cutoff');
  });
  it('Heads-up: Button ist Small Blind', () => {
    expect(positionOf(2, 1, 1)).toBe('BTN/SB');
    expect(positionOf(2, 1, 2)).toBe('BB');
  });
});
