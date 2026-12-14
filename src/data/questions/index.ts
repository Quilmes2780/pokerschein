import type { Question } from '../types';

/** Alle Fragen aus den Kapitel-JSON-Dateien, sortiert nach ID. */
const modules = import.meta.glob<Question[]>('./*.json', { eager: true, import: 'default' });

export const ALL_QUESTIONS: Question[] = Object.values(modules)
  .flat()
  .sort((a, b) => a.id.localeCompare(b.id));

export function questionsOfChapter(chapter: number): Question[] {
  return ALL_QUESTIONS.filter((q) => q.chapter === chapter);
}
