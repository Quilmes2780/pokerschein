/**
 * Datenmodell einer Frage (Konzept 3.3). Eine JSON-Datei je Kapitel unter src/data/questions/.
 */

export type Stoff = 'grund' | 'klasseT';
export type Points = 2 | 3 | 4 | 5;

/** Kartenanzeige in Notation „Ah". villain = Gegnerhände, angezeigt als „Spieler 1", „Spieler 2" … */
export interface QuestionCards {
  hero?: string[];
  villain?: string[][];
  board?: string[];
}

/** Tischgrafik (Konzept 3.3). Sitze 1…seats im Uhrzeigersinn. */
export interface TableSpec {
  seats: number;
  /** Sitz mit dem Dealer-Button. */
  button: number;
  /** Hervorgehobener Sitz (eigener Platz bzw. gefragter Sitz). */
  hero?: number;
  stacks?: Record<string, number>;
  actions?: { seat: number; text: string }[];
  pot?: number;
  /** „position": Die richtige Antwort muss der Positionsname des hervorgehobenen Sitzes sein (wird validiert). */
  ask?: 'position';
}

export interface Answer {
  text: string;
  correct: boolean;
  /**
   * Nur bei „Wer gewinnt?"-Fragen (Board + Gegnerhände): wofür die Antwort steht.
   * Zahl = Spieler (1-basiert), "split" = Split-Pot. Wird vom Validierungsskript mit dem Evaluator geprüft.
   */
  result?: number | 'split';
  /** Optional: Karten, die in der Antwort als SVG gezeigt werden (z. B. ein Flop). */
  cards?: string[];
}

interface BaseQuestion {
  id: string;
  chapter: number;
  stoff: Stoff;
  points: Points;
  showdownError?: boolean;
  difficulty?: 1 | 2 | 3;
  question: string;
  cards?: QuestionCards;
  explanation: string;
  tip?: string | null;
  houseRuleNote?: string | null;
  tags?: string[];
}

export interface ChoiceQuestion extends BaseQuestion {
  type: 'single' | 'multi' | 'table';
  answers: Answer[];
  table?: TableSpec;
}

export interface NumberQuestion extends BaseQuestion {
  type: 'number';
  answer: number;
  tolerance?: number;
  unit?: string;
}

export interface OrderQuestion extends BaseQuestion {
  type: 'order';
  /** Elemente in der richtigen Reihenfolge (stärkste zuerst). Angezeigt wird gemischt. */
  items: string[];
}

export type Question = ChoiceQuestion | NumberQuestion | OrderQuestion;

export type QuestionType = Question['type'];

export interface ChapterInfo {
  nr: number;
  title: string;
  stoff: Stoff;
}

export const CHAPTERS: ChapterInfo[] = [
  { nr: 1, title: 'Regeln & Ablauf', stoff: 'grund' },
  { nr: 2, title: 'Handwertigkeiten', stoff: 'grund' },
  { nr: 3, title: 'Kartentheorie & Wahrscheinlichkeiten', stoff: 'grund' },
  { nr: 4, title: 'Setzregeln', stoff: 'grund' },
  { nr: 5, title: 'Position & Preflop', stoff: 'grund' },
  { nr: 6, title: 'Pot Odds & Erwartungswert', stoff: 'grund' },
  { nr: 7, title: 'Postflop-Strategie', stoff: 'grund' },
  { nr: 8, title: 'Turnierstrategie', stoff: 'klasseT' },
  { nr: 9, title: 'Final Table & Heads-up', stoff: 'klasseT' },
  { nr: 10, title: 'Psychologie & Tells', stoff: 'grund' },
  { nr: 11, title: 'Etikette & Tischregeln', stoff: 'grund' },
  { nr: 12, title: 'Fachbegriffe', stoff: 'grund' },
];
