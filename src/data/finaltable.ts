import type { Question } from './types';
import data from './finaltable.json';

/**
 * Final-Table-Prüfung (Konzept 1.2 Nr. 5): 10 zusammenhängende Szenariofragen eines Turnierverlaufs
 * (frühe Phase → Bubble → Tischauflösung → Final Table → Heads-up), in fester Reihenfolge.
 * IDs 08-9NN / 09-9NN, damit sie nicht mit dem Kapitelkatalog kollidieren.
 */
export const FINAL_TABLE_QUESTIONS = data as unknown as Question[];
