import { describe, expect, it } from 'vitest';
import { loadAllQuestionFiles } from '../scripts/validate-questions';
import { validateQuestions } from '../src/data/validate';
import type { ChoiceQuestion, Question } from '../src/data/types';

const all = loadAllQuestionFiles().flatMap((f) => f.questions) as Question[];
const byId = (id: string) => structuredClone(all.find((q) => q.id === id)!) as ChoiceQuestion;

describe('Fragenkatalog', () => {
  it('Zielumfang nach Konzept 5.13: 250–300 Fragen, je Kapitel ≥ 20, Kapitel 2 und 4 ≥ 30', () => {
    expect(all.length).toBeGreaterThanOrEqual(250);
    expect(all.length).toBeLessThanOrEqual(300);
    for (let ch = 1; ch <= 12; ch++) {
      const n = all.filter((q) => q.chapter === ch).length;
      expect(n, `Kapitel ${ch}`).toBeGreaterThanOrEqual(ch === 2 || ch === 4 ? 30 : 20);
    }
  });

  it('Fragetypen-Mix ungefähr nach Konzept 5.13', () => {
    const share = (f: (q: Question) => boolean) => all.filter(f).length / all.length;
    expect(share((q) => q.type === 'multi')).toBeGreaterThanOrEqual(0.22); // Ziel ≈ 30 %
    expect(share((q) => q.type === 'number')).toBeGreaterThanOrEqual(0.1); // Ziel ≈ 15 %
    expect(share((q) => q.cards !== undefined)).toBeGreaterThanOrEqual(0.18); // Ziel ≈ 25 %
    expect(share((q) => q.type === 'table')).toBeGreaterThanOrEqual(0.06); // Ziel ≈ 10 %
  });

  it('alle 63 Startfragen aus Abschnitt 5 sind weiterhin vorhanden', () => {
    const counts: Record<number, number> = { 1: 8, 2: 10, 3: 10, 4: 5, 5: 4, 6: 4, 7: 5, 8: 8, 9: 2, 10: 2, 11: 2, 12: 3 };
    for (const [ch, n] of Object.entries(counts))
      for (let i = 1; i <= n; i++) expect(all.some((q) => q.id === `${ch.padStart(2, '0')}-${String(i).padStart(3, '0')}`)).toBe(true);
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

  it('Antwortkarte, die schon auf dem Board liegt', () => {
    const q = byId('02-018');
    const withCards = q.answers.findIndex((x) => x.cards);
    expect(withCards).toBeGreaterThanOrEqual(0);
    q.answers[withCards].cards = [q.cards!.board![0], q.answers[withCards].cards![1]];
    expect(validateQuestions([q]).some((e) => /liegen schon auf Board/.test(e.message))).toBe(true);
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
