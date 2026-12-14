import { describe, expect, it } from 'vitest';
import type { ChoiceQuestion, Points, Question } from '../src/data/types';
import { DEFAULT_EXAM, FINAL_TABLE_RULES, evaluateExam, selectExamQuestions } from '../src/exam/exam';
import type { Response } from '../src/exam/grading';
import { createRng } from '../src/engine/cards';
import { EMPTY_PROGRESS, type ProgressState, recordAnswer } from '../src/state/progress';
import { loadAllQuestionFiles } from '../scripts/validate-questions';

/** Testfrage: Antwort 0 ist richtig. */
function q(id: string, points: Points, showdownError = false, chapter = 1): ChoiceQuestion {
  return {
    id,
    chapter,
    stoff: chapter === 8 || chapter === 9 ? 'klasseT' : 'grund',
    points,
    showdownError,
    type: 'single',
    question: '?',
    explanation: '.',
    answers: [
      { text: 'richtig', correct: true },
      { text: 'falsch', correct: false },
    ],
  };
}
const right: Response = { kind: 'choice', selected: [0] };
const wrong: Response = { kind: 'choice', selected: [1] };

/** Bogen aus Fragen; die in `wrongIds` werden falsch beantwortet, `skip` gar nicht. */
function run(questions: Question[], wrongIds: string[], skip: string[] = []) {
  const responses: Record<string, Response> = {};
  for (const x of questions) if (!skip.includes(x.id)) responses[x.id] = wrongIds.includes(x.id) ? wrong : right;
  return evaluateExam(questions, responses);
}

describe('Bestehen / Nichtbestehen (Konzept 7.4)', () => {
  const bogen = [
    q('a', 5, true), q('b', 5, true), q('c', 4, true), q('d', 4), q('e', 3), q('f', 3), q('g', 2), q('h', 2),
    q('i', 2), q('j', 5),
  ];

  it('fehlerfrei → bestanden', () => {
    const r = run(bogen, []);
    expect(r).toMatchObject({ errorPoints: 0, showdownErrors: 0, passed: true, wrongCount: 0 });
  });

  it('genau 10 Fehlerpunkte → bestanden (Grenze inklusive)', () => {
    const r = run(bogen, ['d', 'e', 'f']); // 4 + 3 + 3
    expect(r.errorPoints).toBe(10);
    expect(r.passed).toBe(true);
  });

  it('11 Fehlerpunkte → nicht bestanden', () => {
    const r = run(bogen, ['d', 'e', 'g', 'h']); // 4 + 3 + 2 + 2
    expect(r.errorPoints).toBe(11);
    expect(r.passed).toBe(false);
    expect(r.failReasons).toEqual(['punkte']);
  });

  it('ein Showdown-Fehler mit 5 Punkten plus 5 weitere Punkte → bestanden', () => {
    const r = run(bogen, ['a', 'e', 'g']); // 5 (SD) + 3 + 2
    expect(r.errorPoints).toBe(10);
    expect(r.showdownErrors).toBe(1);
    expect(r.passed).toBe(true);
  });

  it('zwei Showdown-Fehler → nicht bestanden, auch wenn die Punkte reichen würden', () => {
    const tiny = [q('s1', 4, true), q('s2', 4, true), q('x', 2)];
    const r = run(tiny, ['s1', 's2']); // 8 Punkte ≤ 10, aber 2 Showdown-Fehler
    expect(r.errorPoints).toBe(8);
    expect(r.showdownErrors).toBe(2);
    expect(r.passed).toBe(false);
    expect(r.failReasons).toEqual(['showdown']);
  });

  it('beide Gründe gleichzeitig werden genannt', () => {
    const r = run(bogen, ['a', 'b', 'c']); // 14 Punkte, 3 Showdown-Fehler
    expect(r.passed).toBe(false);
    expect(r.failReasons).toEqual(['punkte', 'showdown']);
  });

  it('ein Showdown-Fehler mit 5-Punkte-Frage, die sonst kein SD ist, zählt nur als Punkte', () => {
    const r = run(bogen, ['j', 'a']); // j: 5 Punkte ohne SD, a: 5 mit SD → 10 Punkte, 1 SD
    expect(r).toMatchObject({ errorPoints: 10, showdownErrors: 1, passed: true });
  });

  it('unbeantwortete Fragen zählen als falsch – auch als Showdown-Fehler', () => {
    const r = run(bogen, [], ['a', 'b']);
    expect(r.errorPoints).toBe(10);
    expect(r.showdownErrors).toBe(2);
    expect(r.passed).toBe(false);
    expect(r.outcomes.filter((o) => !o.answered)).toHaveLength(2);
  });

  it('leere Auswahl zählt als unbeantwortet', () => {
    const r = evaluateExam([q('a', 3)], { a: { kind: 'choice', selected: [] } });
    expect(r.outcomes[0].answered).toBe(false);
    expect(r.errorPoints).toBe(3);
  });

  it('multi: teilweise richtig angekreuzt ist falsch', () => {
    const m: ChoiceQuestion = {
      ...q('m', 4),
      type: 'multi',
      answers: [
        { text: 'a', correct: true },
        { text: 'b', correct: true },
        { text: 'c', correct: false },
      ],
    };
    expect(evaluateExam([m], { m: { kind: 'choice', selected: [0] } }).errorPoints).toBe(4);
    expect(evaluateExam([m], { m: { kind: 'choice', selected: [0, 1, 2] } }).errorPoints).toBe(4);
    expect(evaluateExam([m], { m: { kind: 'choice', selected: [1, 0] } }).errorPoints).toBe(0);
  });

  it('echte Startfragen: zwei falsche Showdown-Fragen aus Kapitel 2 → durchgefallen', () => {
    const all = loadAllQuestionFiles().flatMap((f) => f.questions) as ChoiceQuestion[];
    const q24 = all.find((x) => x.id === '02-004')!;
    const q27 = all.find((x) => x.id === '02-007')!;
    const q01 = all.find((x) => x.id === '01-001')!;
    const r = evaluateExam([q24, q27, q01], {
      '02-004': { kind: 'choice', selected: [2] }, // Split statt Spieler 1
      '02-007': { kind: 'choice', selected: [1] }, // Spieler 2 statt Spieler 1
      '01-001': { kind: 'choice', selected: [2] },
    });
    expect(r.errorPoints).toBe(10);
    expect(r.showdownErrors).toBe(2);
    expect(r.passed).toBe(false);
  });
});

describe('Fragenauswahl der Prüfungssimulation', () => {
  const catalog = loadAllQuestionFiles().flatMap((f) => f.questions) as Question[];

  it('30 Fragen: 20 Grundstoff, 10 Klasse T, keine doppelt, Kapitel 2 und 4 mit je ≥ 4', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const sel = selectExamQuestions(catalog, EMPTY_PROGRESS, createRng(seed));
      expect(sel).toHaveLength(30);
      expect(new Set(sel.map((x) => x.id)).size).toBe(30);
      expect(sel.filter((x) => x.stoff === 'grund')).toHaveLength(DEFAULT_EXAM.grund);
      expect(sel.filter((x) => x.stoff === 'klasseT')).toHaveLength(DEFAULT_EXAM.klasseT);
      expect(sel.filter((x) => x.chapter === 2).length).toBeGreaterThanOrEqual(4);
      expect(sel.filter((x) => x.chapter === 4).length).toBeGreaterThanOrEqual(4);
      // Grundstoff kommt vor Klasse T
      const firstT = sel.findIndex((x) => x.stoff === 'klasseT');
      expect(sel.slice(firstT).every((x) => x.stoff === 'klasseT')).toBe(true);
    }
  });

  it('verteilt den Grundstoff über alle Grundstoff-Kapitel', () => {
    const sel = selectExamQuestions(catalog, EMPTY_PROGRESS, createRng(7));
    const chapters = new Set(sel.filter((x) => x.stoff === 'grund').map((x) => x.chapter));
    expect(chapters.size).toBe(10); // Kapitel 1–7 und 10–12
  });

  it('gleicher Seed → gleicher Bogen; anderer Seed → anderer Bogen', () => {
    const a = selectExamQuestions(catalog, EMPTY_PROGRESS, createRng(1)).map((x) => x.id);
    const b = selectExamQuestions(catalog, EMPTY_PROGRESS, createRng(1)).map((x) => x.id);
    const c = selectExamQuestions(catalog, EMPTY_PROGRESS, createRng(2)).map((x) => x.id);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });

  it('bevorzugt noch nicht grüne Fragen', () => {
    // Alle Fragen der Kapitel 1, 3 und 7 sind grün → solange genug andere da sind, kommen sie nicht vor (außer Pflichtkapitel)
    let progress: ProgressState = EMPTY_PROGRESS;
    for (const x of catalog.filter((x) => [1, 3, 7].includes(x.chapter))) {
      progress = recordAnswer(progress, x.id, true);
      progress = recordAnswer(progress, x.id, true);
    }
    const nonGreenGrund = catalog.filter((x) => x.stoff === 'grund' && ![1, 3, 7].includes(x.chapter)).length;
    expect(nonGreenGrund).toBeGreaterThanOrEqual(20);
    for (let seed = 1; seed <= 20; seed++) {
      const sel = selectExamQuestions(catalog, progress, createRng(seed));
      expect(sel.filter((x) => [1, 3, 7].includes(x.chapter))).toHaveLength(0);
    }
  });

  it('nimmt grüne Fragen, wenn nicht genug andere da sind', () => {
    let progress: ProgressState = EMPTY_PROGRESS;
    for (const x of catalog) {
      progress = recordAnswer(progress, x.id, true);
      progress = recordAnswer(progress, x.id, true);
    }
    expect(selectExamQuestions(catalog, progress, createRng(3))).toHaveLength(30);
  });

  it('kleiner Katalog: nimmt, was da ist, ohne Fehler', () => {
    const small = [q('01-001', 3), q('02-001', 5, true, 2), q('08-001', 3, false, 8)];
    const sel = selectExamQuestions(small, EMPTY_PROGRESS, createRng(1));
    expect(sel.map((x) => x.id)).toEqual(['01-001', '02-001', '08-001']);
  });
});

describe('Final-Table-Prüfung: höchstens 8 Fehlerpunkte', () => {
  const ft = [q('a', 4, false, 8), q('b', 4, false, 8), q('c', 3, false, 9), q('d', 2, false, 9)];
  const res = (wrongIds: string[]) => {
    const responses: Record<string, Response> = {};
    for (const x of ft) responses[x.id] = wrongIds.includes(x.id) ? wrong : right;
    return evaluateExam(ft, responses, FINAL_TABLE_RULES);
  };
  it('genau 8 Punkte → bestanden', () => expect(res(['a', 'b']).passed).toBe(true));
  it('9 Punkte → nicht bestanden', () => {
    const r = res(['a', 'c', 'd']);
    expect(r.errorPoints).toBe(9);
    expect(r.passed).toBe(false);
  });
  it('dieselben 9 Punkte bestehen in der Simulation (Grenze 10)', () => {
    const responses: Record<string, Response> = { a: wrong, b: right, c: wrong, d: wrong };
    expect(evaluateExam(ft, responses).passed).toBe(true);
  });
});
