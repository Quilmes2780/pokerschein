import { describe, expect, it } from 'vitest';
import { loadAllQuestionFiles } from '../scripts/validate-questions';
import { validateQuestions } from '../src/data/validate';
import type { ChoiceQuestion, Question } from '../src/data/types';
import { createRng } from '../src/engine/cards';
import { isCorrect } from '../src/exam/grading';
import { shuffleAllAnswers, shuffleAnswers, shuffleSession } from '../src/exam/shuffle';

const all = loadAllQuestionFiles().flatMap((f) => f.questions) as Question[];
const choice = all.filter((q): q is ChoiceQuestion => q.type === 'single' || q.type === 'multi' || q.type === 'table');
const correctIdx = (q: ChoiceQuestion) => q.answers.flatMap((a, i) => (a.correct ? [i] : []));

describe('Antworten mischen', () => {
  it('behält alle Antworten samt Richtig/Falsch und lässt das Original unverändert', () => {
    const rng = createRng(1);
    for (const q of choice) {
      const before = JSON.stringify(q);
      const s = shuffleAnswers(q, rng) as ChoiceQuestion;
      expect(JSON.stringify(q)).toBe(before);
      expect(s.id).toBe(q.id);
      const key = (x: ChoiceQuestion) => x.answers.map((a) => JSON.stringify(a)).sort();
      expect(key(s)).toEqual(key(q));
    }
  });

  it('Bewertung bleibt korrekt: die richtigen Kästchen der gemischten Frage zählen als richtig', () => {
    const rng = createRng(2);
    for (const q of choice) {
      const s = shuffleAnswers(q, rng) as ChoiceQuestion;
      expect(isCorrect(s, { kind: 'choice', selected: correctIdx(s) }), q.id).toBe(true);
      // die Kästchen-Nummern des Originals passen meist nicht mehr – entscheidend ist die angezeigte Fassung
      const wrong = s.answers.map((_, i) => i).filter((i) => !s.answers[i].correct);
      if (wrong.length > 0) expect(isCorrect(s, { kind: 'choice', selected: [...correctIdx(s), wrong[0]] })).toBe(false);
    }
  });

  it('gemischte Fragen bestehen weiterhin die Validierung', () => {
    const rng = createRng(3);
    expect(validateQuestions(shuffleAllAnswers(all, rng))).toEqual([]);
  });

  it('die richtige Antwort landet über viele Abfragen an jeder Position (Kapitel 12)', () => {
    const rng = createRng(4);
    const ch12 = choice.filter((q) => q.chapter === 12 && q.answers.length >= 3);
    expect(ch12.length).toBeGreaterThan(0);
    for (const q of ch12) {
      const seen = new Set<number>();
      for (let k = 0; k < 200; k++) {
        const s = shuffleAnswers(q, rng) as ChoiceQuestion;
        for (const i of correctIdx(s)) seen.add(i);
      }
      expect(seen.size, q.id).toBe(q.answers.length);
    }
  });

  it('Zahlen-, Sortier- und Kartenauswahl-Fragen bleiben unverändert', () => {
    const rng = createRng(5);
    for (const q of all.filter((x) => x.type === 'number' || x.type === 'order' || x.type === 'pick-cards')) {
      expect(shuffleAnswers(q, rng)).toBe(q);
    }
  });
});

describe('Fragen mischen', () => {
  it('shuffleSession enthält dieselben Fragen in neuer Reihenfolge', () => {
    const ch = all.filter((q) => q.chapter === 12);
    const orders = new Set<string>();
    const rng = createRng(6);
    for (let k = 0; k < 20; k++) {
      const s = shuffleSession(ch, rng);
      expect(s.map((q) => q.id).sort()).toEqual(ch.map((q) => q.id).sort());
      orders.add(s.map((q) => q.id).join(','));
    }
    expect(orders.size).toBeGreaterThan(15);
  });

  it('shuffleAllAnswers behält die Fragenreihenfolge', () => {
    const ch = all.filter((q) => q.chapter === 9);
    expect(shuffleAllAnswers(ch, createRng(7)).map((q) => q.id)).toEqual(ch.map((q) => q.id));
  });
});
