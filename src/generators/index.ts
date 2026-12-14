import type { Question } from '../data/types';
import type { Rng } from '../engine/cards';
import { generateWinner } from './winner';
import { generateBestFive } from './bestFive';
import { generateHandClass } from './handClass';
import { generateOuts } from './outs';
import { generatePotOdds, generateStack } from './numbers';
import { generatePosition } from './position';
import { generateSortHands } from './sortHands';

/** Trainingsplatz: alle Generatoren mit ihren Schwierigkeitsstufen (Konzept 4). */
export interface GeneratorInfo {
  id: string;
  title: string;
  description: string;
  levels: { level: number; label: string }[];
  generate: (rng: Rng, level: number) => Question;
}

export const GENERATORS: GeneratorInfo[] = [
  {
    id: 'wer-gewinnt',
    title: 'Wer gewinnt?',
    description: 'Board und 2–4 Hände – Gewinner oder Split bestimmen',
    levels: [
      { level: 1, label: 'Klar verschiedene Handklassen' },
      { level: 2, label: 'Gleiche Klasse – Kicker entscheidet' },
      { level: 3, label: 'Fallen: Split, Board spielt, Wheel, Flush gegen Flush' },
    ],
    generate: (rng, l) => generateWinner(rng, l as 1 | 2 | 3),
  },
  {
    id: 'beste-fuenf',
    title: 'Beste fünf Karten',
    description: 'Aus sieben Karten die fünf der besten Hand anklicken',
    levels: [
      { level: 1, label: 'Paar, zwei Paare, Drilling' },
      { level: 2, label: 'Straße, Flush, Full House, Vierling' },
      { level: 3, label: 'Fallen: drei Paare, zwei Drillinge, sechs Karten einer Farbe …' },
    ],
    generate: (rng, l) => generateBestFive(rng, l as 1 | 2 | 3),
  },
  {
    id: 'handklasse',
    title: 'Handklasse benennen',
    description: 'Hand und Board – welche der zehn Handklassen?',
    levels: [{ level: 1, label: 'Alle Klassen' }],
    generate: (rng) => generateHandClass(rng),
  },
  {
    id: 'sortieren',
    title: 'Hände sortieren',
    description: 'Vier Fünferhände von stark nach schwach ordnen',
    levels: [
      { level: 1, label: 'Verschiedene Handklassen' },
      { level: 2, label: 'Gleiche Klassen dabei' },
    ],
    generate: (rng, l) => generateSortHands(rng, l as 1 | 2),
  },
  {
    id: 'outs',
    title: 'Outs zählen',
    description: 'Am Turn exakt zählen, welche River-Karten gewinnen',
    levels: [
      { level: 1, label: 'Reine Flush- und Straßen-Draws' },
      { level: 2, label: 'Mit vergifteten Outs' },
    ],
    generate: (rng, l) => generateOuts(rng, l as 1 | 2),
  },
  {
    id: 'pot-odds',
    title: 'Pot Odds',
    description: 'Pot und Einsatz → benötigte Equity in Prozent',
    levels: [
      { level: 1, label: 'Runde Zahlen' },
      { level: 2, label: 'Krumme Zahlen' },
    ],
    generate: (rng, l) => generatePotOdds(rng, l as 1 | 2),
  },
  {
    id: 'position',
    title: 'Position benennen',
    description: 'Tisch mit 6–10 Sitzen – wie heißt der markierte Platz?',
    levels: [{ level: 1, label: '6 bis 10 Spieler' }],
    generate: (rng) => generatePosition(rng),
  },
  {
    id: 'stack',
    title: 'Stack in BB und M-Ratio',
    description: 'Stack und Blindlevel → Big Blinds bzw. M-Ratio',
    levels: [{ level: 1, label: 'Gemischt' }],
    generate: (rng) => generateStack(rng),
  },
];

export function findGenerator(id: string): GeneratorInfo | undefined {
  return GENERATORS.find((g) => g.id === id);
}
