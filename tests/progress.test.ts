import { describe, expect, it } from 'vitest';
import {
  EMPTY_PROGRESS,
  type ProgressState,
  ampelOf,
  countAmpel,
  parseProgress,
  recordAnswer,
  recordExam,
  trainingQueue,
} from '../src/state/progress';

const answer = (s: ProgressState, id: string, ...results: boolean[]) =>
  results.reduce((st, ok, i) => recordAnswer(st, id, ok, 1000 + i), s);

describe('Ampel (grau → rot → gelb → grün)', () => {
  it('neue Frage ist grau', () => {
    expect(ampelOf(EMPTY_PROGRESS.questions.x)).toBe('grau');
  });
  it('falsch → rot', () => {
    expect(ampelOf(answer(EMPTY_PROGRESS, 'x', false).questions.x)).toBe('rot');
  });
  it('1× richtig → gelb, 2× in Folge richtig → grün', () => {
    expect(ampelOf(answer(EMPTY_PROGRESS, 'x', true).questions.x)).toBe('gelb');
    expect(ampelOf(answer(EMPTY_PROGRESS, 'x', true, true).questions.x)).toBe('gruen');
  });
  it('rot → richtig → gelb → richtig → grün', () => {
    expect(ampelOf(answer(EMPTY_PROGRESS, 'x', false, true).questions.x)).toBe('gelb');
    expect(ampelOf(answer(EMPTY_PROGRESS, 'x', false, true, true).questions.x)).toBe('gruen');
  });
  it('grün → falsch → wieder rot', () => {
    expect(ampelOf(answer(EMPTY_PROGRESS, 'x', true, true, false).questions.x)).toBe('rot');
  });
  it('„in Folge": richtig, falsch, richtig ist nur gelb', () => {
    expect(ampelOf(answer(EMPTY_PROGRESS, 'x', true, false, true).questions.x)).toBe('gelb');
  });
  it('zählt Versuche und richtige Antworten', () => {
    const p = answer(EMPTY_PROGRESS, 'x', true, false, true).questions.x;
    expect(p.attempts).toBe(3);
    expect(p.correct).toBe(2);
  });
});

describe('Leitner-Fehlertraining', () => {
  it('nur rote und gelbe Fragen, rote zuerst, ältere zuerst', () => {
    let s = EMPTY_PROGRESS;
    s = recordAnswer(s, 'gelb1', true, 10);
    s = recordAnswer(s, 'rot-neu', false, 30);
    s = recordAnswer(s, 'rot-alt', false, 20);
    s = recordAnswer(s, 'gruen', true, 5);
    s = recordAnswer(s, 'gruen', true, 6);
    const q = trainingQueue(s, ['gelb1', 'rot-neu', 'rot-alt', 'gruen', 'neu']);
    expect(q).toEqual(['rot-alt', 'rot-neu', 'gelb1']);
  });
  it('Zählung je Ampelfarbe', () => {
    let s = EMPTY_PROGRESS;
    s = answer(s, 'a', false);
    s = answer(s, 'b', true);
    s = answer(s, 'c', true, true);
    expect(countAmpel(s, ['a', 'b', 'c', 'd'])).toEqual({ grau: 1, rot: 1, gelb: 1, gruen: 1, total: 4 });
  });
});

describe('Speicherformat', () => {
  it('Rundreise über JSON', () => {
    let s = answer(EMPTY_PROGRESS, 'x', true, false);
    s = recordExam(s, { date: 1, errorPoints: 8, showdownErrors: 1, passed: true, questionCount: 30 });
    expect(parseProgress(JSON.stringify(s))).toEqual(s);
  });
  it('kaputte oder fremde Daten führen zu leerem Stand statt Absturz', () => {
    for (const raw of [null, '', '{', 'null', '[]', '{"version":2}', '{"version":1,"questions":null}']) {
      expect(parseProgress(raw)).toEqual(EMPTY_PROGRESS);
    }
  });
  it('ungültige Einträge werden einzeln verworfen', () => {
    const raw = JSON.stringify({
      version: 1,
      questions: { ok: { box: 2, attempts: 1, correct: 1, last: 5 }, bad: { box: 7, attempts: 1, last: 5 } },
      exams: [{ passed: true, errorPoints: 3 }, { foo: 1 }],
    });
    const p = parseProgress(raw);
    expect(Object.keys(p.questions)).toEqual(['ok']);
    expect(p.exams).toHaveLength(1);
  });
});
