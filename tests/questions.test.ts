import { describe, expect, it } from 'vitest';
import { loadAllQuestionFiles } from '../scripts/validate-questions';
import { validateQuestions } from '../src/data/validate';
import type { ChoiceQuestion, Question } from '../src/data/types';

const all = loadAllQuestionFiles().flatMap((f) => f.questions) as Question[];
const byId = (id: string) => structuredClone(all.find((q) => q.id === id)!) as ChoiceQuestion;

describe('Fragenkatalog', () => {
  it('alle Startfragen aus Abschnitt 5 sind vorhanden (63)', () => {
    expect(all).toHaveLength(63);
  });

  it('Validierung ist grün', () => {
    expect(validateQuestions(all)).toEqual([]);
  });

  it('jede Datei enthält nur Fragen ihres Kapitels', () => {
    for (const { file, questions } of loadAllQuestionFiles()) {
      for (const q of questions as Question[]) expect(q.chapter).toBe(Number(file.slice(0, 2)));
    }
  });
});

describe('Validierung erkennt Fehler', () => {
  it('falsch markierter Gewinner', () => {
    const q = byId('02-004');
    q.answers[0].correct = false;
    q.answers[1].correct = true;
    const errs = validateQuestions([q]);
    expect(errs.some((e) => /Evaluator sagt aber: Spieler 1 gewinnt/.test(e.message))).toBe(true);
  });

  it('Split-Frage, die als Sieg markiert ist', () => {
    const q = byId('01-005');
    q.answers[2].correct = false;
    q.answers[1].correct = true;
    expect(validateQuestions([q]).length).toBeGreaterThan(0);
  });

  it('doppelte Karte', () => {
    const q = byId('02-004');
    q.cards!.villain![1] = ['Ad', 'Qh'];
    expect(validateQuestions([q]).some((e) => /Doppelte Karte/.test(e.message))).toBe(true);
  });

  it('ungültige Kartennotation', () => {
    const q = byId('02-004');
    q.cards!.board![0] = '1h';
    expect(validateQuestions([q]).some((e) => /Ungültig/.test(e.message))).toBe(true);
  });

  it('fehlendes result bei Showdown-Frage', () => {
    const q = byId('02-007');
    delete q.answers[0].result;
    expect(validateQuestions([q]).some((e) => /result/.test(e.message))).toBe(true);
  });

  it('Text und result widersprechen sich', () => {
    const q = byId('02-007');
    q.answers[0].text = 'Spieler 2';
    expect(validateQuestions([q]).some((e) => /Text nennt Spieler 2/.test(e.message))).toBe(true);
  });

  it('falscher Positionsname', () => {
    const q = byId('05-001');
    q.table!.hero = 4; // Hijack statt Cutoff
    expect(validateQuestions([q]).some((e) => /richtig wäre „Hijack"/.test(e.message))).toBe(true);
  });

  it('single mit zwei richtigen Antworten, fehlende Erklärung, falsche Punkte, doppelte ID', () => {
    const q = byId('01-001');
    q.answers[0].correct = true;
    (q as { explanation: string }).explanation = '';
    (q as { points: number }).points = 6;
    const errs = validateQuestions([q, byId('01-001')]).map((e) => e.message);
    expect(errs.some((m) => /genau eine richtige/.test(m))).toBe(true);
    expect(errs.some((m) => /Erklärung fehlt/.test(m))).toBe(true);
    expect(errs.some((m) => /Fehlerpunkte/.test(m))).toBe(true);
    expect(errs.some((m) => /doppelt/.test(m))).toBe(true);
  });
});
