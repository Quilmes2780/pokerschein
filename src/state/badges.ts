/**
 * Abzeichen (Konzept 1.3). Alle werden allein aus dem Lernstand abgeleitet – nichts extra gespeichert.
 *
 * - Nuts erkannt: alle Fragen in Kapitel 2 (Handwertigkeiten) grün
 * - Kein Showdown-Fehler: eine Prüfung bestanden, ohne einen einzigen Showdown-Fehler
 * - Bubble überlebt: die erste Prüfung bestanden („im Geld")
 * - Final Table: alle Klasse-T-Fragen (Kapitel 8 und 9) grün
 * - Heads-up-Champion: eine Prüfung mit 0 Fehlerpunkten bestanden
 */
import type { Question } from '../data/types';
import { type ProgressState, ampelOf } from './progress';

export type BadgeId = 'nuts' | 'showdown' | 'bubble' | 'final-table' | 'headsup';

export interface Badge {
  id: BadgeId;
  title: string;
  condition: string;
  image: string;
  earned: boolean;
}

const DEFS: Omit<Badge, 'earned'>[] = [
  { id: 'nuts', title: 'Nuts erkannt', condition: 'Alle Fragen zu den Handwertigkeiten (Kapitel 2) grün', image: 'badge-nuts.webp' },
  { id: 'showdown', title: 'Kein Showdown-Fehler', condition: 'Prüfung bestanden ohne einen einzigen Showdown-Fehler', image: 'badge-showdown.webp' },
  { id: 'bubble', title: 'Bubble überlebt', condition: 'Die erste Prüfung bestanden', image: 'badge-bubble.webp' },
  { id: 'final-table', title: 'Final Table', condition: 'Alle Klasse-T-Fragen (Kapitel 8 und 9) grün', image: 'badge-final-table.webp' },
  { id: 'headsup', title: 'Heads-up-Champion', condition: 'Prüfung mit 0 Fehlerpunkten bestanden', image: 'badge-headsup.webp' },
];

function allGreen(state: ProgressState, qs: Question[]): boolean {
  return qs.length > 0 && qs.every((q) => ampelOf(state.questions[q.id]) === 'gruen');
}

export function computeBadges(state: ProgressState, questions: Question[]): Badge[] {
  const passed = state.exams.filter((e) => e.passed);
  const earned: Record<BadgeId, boolean> = {
    nuts: allGreen(state, questions.filter((q) => q.chapter === 2)),
    showdown: passed.some((e) => e.showdownErrors === 0),
    bubble: passed.length > 0,
    'final-table': allGreen(state, questions.filter((q) => q.stoff === 'klasseT')),
    headsup: passed.some((e) => e.errorPoints === 0),
  };
  return DEFS.map((d) => ({ ...d, earned: earned[d.id] }));
}

/** Abzeichen, die durch einen neuen Stand hinzugekommen sind (für „Neu!"-Hinweise). */
export function newBadges(before: ProgressState, after: ProgressState, questions: Question[]): Badge[] {
  const old = new Set(computeBadges(before, questions).filter((b) => b.earned).map((b) => b.id));
  return computeBadges(after, questions).filter((b) => b.earned && !old.has(b.id));
}
