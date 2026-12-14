import { describe, expect, it } from 'vitest';
import { computeBadges, newBadges } from '../src/state/badges';
import { EMPTY_PROGRESS, type ProgressState, recordAnswer, recordExam } from '../src/state/progress';
import { ALL_QUESTIONS } from '../src/data/questions';

const earned = (s: ProgressState) => computeBadges(s, ALL_QUESTIONS).filter((b) => b.earned).map((b) => b.id).sort();
const exam = (errorPoints: number, showdownErrors: number, passed: boolean) => ({
  date: 1,
  errorPoints,
  showdownErrors,
  passed,
  questionCount: 30,
});
/** Fragen zweimal richtig beantworten → grün. */
function green(s: ProgressState, filter: (q: (typeof ALL_QUESTIONS)[number]) => boolean): ProgressState {
  for (const q of ALL_QUESTIONS.filter(filter)) s = recordAnswer(recordAnswer(s, q.id, true), q.id, true);
  return s;
}

describe('Abzeichen', () => {
  it('zu Beginn keine', () => {
    expect(earned(EMPTY_PROGRESS)).toEqual([]);
  });

  it('nicht bestandene Prüfung bringt nichts', () => {
    expect(earned(recordExam(EMPTY_PROGRESS, exam(0, 0, false)))).toEqual([]);
  });

  it('bestanden mit Fehlerpunkten und einem Showdown-Fehler → nur „Bubble überlebt"', () => {
    expect(earned(recordExam(EMPTY_PROGRESS, exam(9, 1, true)))).toEqual(['bubble']);
  });

  it('bestanden ohne Showdown-Fehler → Bubble + Kein Showdown-Fehler', () => {
    expect(earned(recordExam(EMPTY_PROGRESS, exam(6, 0, true)))).toEqual(['bubble', 'showdown']);
  });

  it('fehlerfrei bestanden → auch Heads-up-Champion', () => {
    expect(earned(recordExam(EMPTY_PROGRESS, exam(0, 0, true)))).toEqual(['bubble', 'headsup', 'showdown']);
  });

  it('Kapitel 2 komplett grün → Nuts erkannt; eine Frage nur gelb → nicht', () => {
    const all = green(EMPTY_PROGRESS, (q) => q.chapter === 2);
    expect(earned(all)).toEqual(['nuts']);
    const one = ALL_QUESTIONS.find((q) => q.chapter === 2)!;
    expect(earned(recordAnswer(all, one.id, false))).toEqual([]);
  });

  it('Klasse T komplett grün → Final Table', () => {
    expect(earned(green(EMPTY_PROGRESS, (q) => q.stoff === 'klasseT'))).toEqual(['final-table']);
  });

  it('newBadges meldet nur neu hinzugekommene', () => {
    const a = recordExam(EMPTY_PROGRESS, exam(9, 1, true));
    const b = recordExam(a, exam(0, 0, true));
    expect(newBadges(a, b, ALL_QUESTIONS).map((x) => x.id).sort()).toEqual(['headsup', 'showdown']);
  });
});
