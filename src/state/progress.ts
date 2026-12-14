/**
 * Lernstand je Frage (Konzept 1.1, 1.2): Ampel und Leitner-System mit drei Fächern.
 *
 * Ampel: grau (neu) → rot (falsch) → gelb (1× richtig) → grün (2× in Folge richtig).
 * Leitner-Fach: 1 = rot, 2 = gelb, 3 = grün. Falsch → Fach 1. Richtig → ein Fach weiter (max. 3);
 * eine neue Frage, die direkt richtig beantwortet wird, kommt in Fach 2 (gelb).
 * Fehlertraining zeigt die Fächer 1 und 2.
 *
 * Reine Funktionen ohne React; Speicherung in localStorage mit try/catch.
 */

export type Ampel = 'grau' | 'rot' | 'gelb' | 'gruen';

export interface QuestionProgress {
  box: 1 | 2 | 3;
  attempts: number;
  correct: number;
  /** Zeitpunkt der letzten Antwort (ms seit 1970). */
  last: number;
}

export interface ProgressState {
  version: 1;
  questions: Record<string, QuestionProgress>;
  exams: ExamRecord[];
}

export interface ExamRecord {
  date: number;
  errorPoints: number;
  showdownErrors: number;
  passed: boolean;
  questionCount: number;
}

export const EMPTY_PROGRESS: ProgressState = { version: 1, questions: {}, exams: [] };

export function ampelOf(p: QuestionProgress | undefined): Ampel {
  if (!p) return 'grau';
  return p.box === 1 ? 'rot' : p.box === 2 ? 'gelb' : 'gruen';
}

export function recordAnswer(state: ProgressState, id: string, correct: boolean, now = Date.now()): ProgressState {
  const prev = state.questions[id];
  const box: 1 | 2 | 3 = !correct ? 1 : prev ? (Math.min(3, prev.box + 1) as 2 | 3) : 2;
  return {
    ...state,
    questions: {
      ...state.questions,
      [id]: {
        box,
        attempts: (prev?.attempts ?? 0) + 1,
        correct: (prev?.correct ?? 0) + (correct ? 1 : 0),
        last: now,
      },
    },
  };
}

export function recordExam(state: ProgressState, exam: ExamRecord): ProgressState {
  return { ...state, exams: [...state.exams, exam].slice(-50) };
}

export interface AmpelCounts {
  grau: number;
  rot: number;
  gelb: number;
  gruen: number;
  total: number;
}

export function countAmpel(state: ProgressState, ids: readonly string[]): AmpelCounts {
  const c: AmpelCounts = { grau: 0, rot: 0, gelb: 0, gruen: 0, total: ids.length };
  for (const id of ids) c[ampelOf(state.questions[id])]++;
  return c;
}

/** Fragen für das Fehlertraining: erst Fach 1 (rot), dann Fach 2 (gelb), jeweils die am längsten nicht geübten zuerst. */
export function trainingQueue(state: ProgressState, ids: readonly string[]): string[] {
  const inBox = (b: number) =>
    ids
      .filter((id) => state.questions[id]?.box === b)
      .sort((a, b2) => state.questions[a].last - state.questions[b2].last);
  return [...inBox(1), ...inBox(2)];
}

export function hasPassedExam(state: ProgressState): boolean {
  return state.exams.some((e) => e.passed);
}

// ---------- Speicherung ----------

const KEY = 'pokerschein.progress.v1';

/** Liest einen gespeicherten Stand; alles Unbrauchbare wird verworfen statt die App zu stören. */
export function parseProgress(raw: string | null): ProgressState {
  if (!raw) return EMPTY_PROGRESS;
  try {
    const data = JSON.parse(raw) as Partial<ProgressState>;
    if (!data || data.version !== 1 || typeof data.questions !== 'object' || data.questions === null) return EMPTY_PROGRESS;
    const questions: Record<string, QuestionProgress> = {};
    for (const [id, p] of Object.entries(data.questions)) {
      if (p && [1, 2, 3].includes(p.box) && Number.isFinite(p.attempts) && Number.isFinite(p.last)) {
        questions[id] = { box: p.box, attempts: p.attempts, correct: Number(p.correct) || 0, last: p.last };
      }
    }
    const exams = Array.isArray(data.exams)
      ? data.exams.filter((e) => e && typeof e.passed === 'boolean' && Number.isFinite(e.errorPoints))
      : [];
    return { version: 1, questions, exams };
  } catch {
    return EMPTY_PROGRESS;
  }
}

export function loadProgress(): ProgressState {
  try {
    return parseProgress(localStorage.getItem(KEY));
  } catch {
    return EMPTY_PROGRESS;
  }
}

export function saveProgress(state: ProgressState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* Speicher voll oder gesperrt – Lernstand bleibt nur für diese Sitzung */
  }
}

export function clearProgress(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignorieren */
  }
}
