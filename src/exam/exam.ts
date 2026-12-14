/**
 * Prüfungslogik (Konzept 1.2, 7.4).
 *
 *   bestanden = (Summe Fehlerpunkte ≤ 10) UND (Anzahl falscher Fragen mit showdownError < 2)
 *
 * Unbeantwortete Fragen zählen als falsch.
 */
import type { Question } from '../data/types';
import { type Rng, shuffle } from '../engine/cards';
import { type ProgressState, ampelOf } from '../state/progress';
import { type Response, isCorrect } from './grading';

export const MAX_ERROR_POINTS = 10;
export const MAX_SHOWDOWN_ERRORS = 1; // zwei Showdown-Fehler = durchgefallen

export interface QuestionOutcome {
  question: Question;
  response: Response | undefined;
  correct: boolean;
  answered: boolean;
}

export interface ExamResult {
  outcomes: QuestionOutcome[];
  errorPoints: number;
  showdownErrors: number;
  wrongCount: number;
  passed: boolean;
  /** Grund fürs Nichtbestehen (für die Auswertung). */
  failReasons: ('punkte' | 'showdown')[];
}

/** Bestehensgrenzen; Standard = Prüfungssimulation. */
export interface ExamRules {
  maxErrorPoints: number;
  maxShowdownErrors: number;
}
export const SIMULATION_RULES: ExamRules = { maxErrorPoints: MAX_ERROR_POINTS, maxShowdownErrors: MAX_SHOWDOWN_ERRORS };
/**
 * Final-Table-Prüfung (Bonus, 10 Szenariofragen): eigene, im Projekt festgelegte Grenze –
 * höchstens 8 Fehlerpunkte (etwa zwei falsche Fragen), Showdown-Regel wie in der Simulation.
 */
export const FINAL_TABLE_RULES: ExamRules = { maxErrorPoints: 8, maxShowdownErrors: MAX_SHOWDOWN_ERRORS };

export function evaluateExam(
  questions: readonly Question[],
  responses: Record<string, Response | undefined>,
  rules: ExamRules = SIMULATION_RULES,
): ExamResult {
  const outcomes = questions.map((q) => {
    const response = responses[q.id];
    const answered = response !== undefined && hasAnswer(response);
    return { question: q, response, answered, correct: answered && isCorrect(q, response!) };
  });
  const wrong = outcomes.filter((o) => !o.correct);
  const errorPoints = wrong.reduce((s, o) => s + o.question.points, 0);
  const showdownErrors = wrong.filter((o) => o.question.showdownError).length;
  const failReasons: ExamResult['failReasons'] = [];
  if (errorPoints > rules.maxErrorPoints) failReasons.push('punkte');
  if (showdownErrors > rules.maxShowdownErrors) failReasons.push('showdown');
  return { outcomes, errorPoints, showdownErrors, wrongCount: wrong.length, passed: failReasons.length === 0, failReasons };
}

function hasAnswer(r: Response): boolean {
  if (r.kind === 'choice') return r.selected.length > 0;
  if (r.kind === 'number') return r.value !== null;
  if (r.kind === 'pick') return r.picked.length > 0;
  return true; // Sortierung ist immer „beantwortet" (Startreihenfolge zählt als Antwort)
}

// ---------- Fragenauswahl ----------

export interface ExamConfig {
  grund: number;
  klasseT: number;
  /** Mindestanzahl je Kapitel (Kapitel 2 und 4 mit je mindestens 4 Fragen). */
  minPerChapter: Record<number, number>;
}

export const DEFAULT_EXAM: ExamConfig = { grund: 20, klasseT: 10, minPerChapter: { 2: 4, 4: 4 } };

/**
 * Stellt einen Fragebogen zusammen:
 * 1. Pflichtkapitel (2 und 4) zuerst mit ihrer Mindestanzahl,
 * 2. dann gleichmäßig über die Kapitel verteilt (immer das Kapitel mit den bisher wenigsten Fragen),
 * 3. dabei zuerst noch nicht grüne Fragen, erst danach grüne.
 * Reichen die Fragen nicht, wird mit dem genommen, was da ist.
 * Ergebnis: Grundstoff vor Klasse T, innerhalb nach Kapitel sortiert.
 */
export function selectExamQuestions(
  all: readonly Question[],
  progress: ProgressState,
  rng: Rng,
  config: ExamConfig = DEFAULT_EXAM,
): Question[] {
  const isGreen = (q: Question) => ampelOf(progress.questions[q.id]) === 'gruen';
  const pick = (pool: readonly Question[], count: number, preset: Question[] = []): Question[] => {
    const chosen = [...preset];
    const taken = new Set(chosen.map((q) => q.id));
    // gemischt, damit bei Gleichstand der Zufall entscheidet
    const candidates = shuffle(pool, rng).filter((q) => !taken.has(q.id));
    for (const greenPass of [false, true]) {
      while (chosen.length < count) {
        const avail = candidates.filter((q) => !taken.has(q.id) && isGreen(q) === greenPass);
        if (avail.length === 0) break;
        const perChapter = new Map<number, number>();
        for (const q of chosen) perChapter.set(q.chapter, (perChapter.get(q.chapter) ?? 0) + 1);
        const chapters = [...new Set(avail.map((q) => q.chapter))];
        const least = Math.min(...chapters.map((c) => perChapter.get(c) ?? 0));
        const targetChapters = chapters.filter((c) => (perChapter.get(c) ?? 0) === least);
        const chapter = targetChapters[Math.floor(rng() * targetChapters.length)];
        const q = avail.find((x) => x.chapter === chapter)!;
        chosen.push(q);
        taken.add(q.id);
      }
    }
    return chosen;
  };

  const grundPool = all.filter((q) => q.stoff === 'grund');
  const tPool = all.filter((q) => q.stoff === 'klasseT');

  // Pflichtkapitel
  const mandatory: Question[] = [];
  for (const [ch, min] of Object.entries(config.minPerChapter)) {
    const pool = grundPool.filter((q) => q.chapter === Number(ch));
    mandatory.push(...pick(pool, Math.min(min, pool.length)));
  }
  const tMandatory: Question[] = []; // (derzeit keine Pflichtkapitel im Zusatzstoff)

  const grund = pick(grundPool, config.grund, mandatory);
  const klasseT = pick(tPool, config.klasseT, tMandatory);

  const sortKey = (q: Question) => q.id;
  return [...grund.sort((a, b) => sortKey(a).localeCompare(sortKey(b))), ...klasseT.sort((a, b) => sortKey(a).localeCompare(sortKey(b)))];
}
