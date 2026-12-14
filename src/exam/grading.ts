import type { Question } from '../data/types';

/** Antwort des Lernenden auf eine Frage. */
export type Response =
  | { kind: 'choice'; selected: number[] }
  | { kind: 'number'; value: number | null }
  | { kind: 'order'; order: string[] }
  | { kind: 'pick'; picked: string[] };

/** Zahl aus einer Eingabe wie „33", „19,6" oder „1.326" (Tausenderpunkt). */
export function parseNumberInput(text: string): number | null {
  const t = text.trim().replace(/\s/g, '');
  if (t === '') return null;
  let normalized: string;
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) {
    normalized = t.replace(/\./g, '').replace(',', '.');
  } else {
    normalized = t.replace(',', '.');
  }
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) return null;
  return Number(normalized);
}

/**
 * Eine Frage zählt nur als richtig, wenn genau die richtigen Kästchen angekreuzt sind (Konzept 7.4).
 */
export function isCorrect(q: Question, r: Response): boolean {
  switch (q.type) {
    case 'single':
    case 'multi':
    case 'table': {
      if (r.kind !== 'choice') return false;
      const sel = new Set(r.selected);
      return q.answers.every((a, i) => a.correct === sel.has(i)) && r.selected.every((i) => i >= 0 && i < q.answers.length);
    }
    case 'number': {
      if (r.kind !== 'number' || r.value === null || Number.isNaN(r.value)) return false;
      return Math.abs(r.value - q.answer) <= (q.tolerance ?? 0) + 1e-9;
    }
    case 'order': {
      if (r.kind !== 'order') return false;
      return r.order.length === q.items.length && r.order.every((item, i) => item === q.items[i]);
    }
    case 'pick-cards': {
      if (r.kind !== 'pick' || r.picked.length !== 5) return false;
      const key = (cs: readonly string[]) => [...cs].sort().join(' ');
      const picked = key(r.picked);
      return q.solutions.some((s) => key(s) === picked);
    }
  }
}

/** Ist eine Antwort überhaupt gegeben (für „Abgeben" aktivieren)? */
export function hasResponse(r: Response | undefined): boolean {
  if (!r) return false;
  switch (r.kind) {
    case 'choice':
      return r.selected.length > 0;
    case 'number':
      return r.value !== null;
    case 'order':
      return true;
    case 'pick':
      return r.picked.length === 5;
  }
}
