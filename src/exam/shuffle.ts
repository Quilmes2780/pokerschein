import type { Question } from '../data/types';
import { type Rng, shuffle } from '../engine/cards';

/**
 * Mischt die Antwortmöglichkeiten einer Ankreuzfrage (single, multi, table), damit die richtige
 * Antwort nicht immer an derselben Stelle steht. Bewertet wird über `answers[i].correct` der
 * gemischten Frage – deshalb muss die gemischte Fassung für Anzeige und Bewertung dieselbe sein.
 * Andere Fragetypen bleiben unverändert (Sortieraufgaben mischt `OrderList` selbst).
 */
export function shuffleAnswers(q: Question, rng: Rng): Question {
  if (q.type === 'single' || q.type === 'multi' || q.type === 'table') {
    return { ...q, answers: shuffle(q.answers, rng) };
  }
  return q;
}

/** Mischt die Reihenfolge der Fragen und in jeder Frage die Antworten. */
export function shuffleSession(qs: readonly Question[], rng: Rng): Question[] {
  return shuffle(qs, rng).map((q) => shuffleAnswers(q, rng));
}

/** Mischt nur die Antworten, die Fragenreihenfolge bleibt (z. B. Fehlertraining, Final Table). */
export function shuffleAllAnswers(qs: readonly Question[], rng: Rng): Question[] {
  return qs.map((q) => shuffleAnswers(q, rng));
}

