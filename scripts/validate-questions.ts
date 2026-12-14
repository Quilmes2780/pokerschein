/**
 * Prüft alle Fragen unter src/data/questions/*.json mit dem Evaluator (Konzept 3.4).
 * Läuft vor jedem Build (`npm run build`) und als Test. Beendet sich mit Code 1 bei Fehlern.
 *
 * Aufruf: npm run validate
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { countByChapter, validateQuestions } from '../src/data/validate';
import type { Question } from '../src/data/types';

export const QUESTIONS_DIR = join(fileURLToPath(new URL('.', import.meta.url)), '..', 'src', 'data', 'questions');

export const FINAL_TABLE_FILE = join(QUESTIONS_DIR, '..', 'finaltable.json');

/** Fragen der Final-Table-Prüfung (eigene Datei, feste Reihenfolge). */
export function loadFinalTable(file = FINAL_TABLE_FILE): unknown[] {
  const data = JSON.parse(readFileSync(file, 'utf8')) as unknown;
  if (!Array.isArray(data)) throw new Error('finaltable.json: erwartet ein JSON-Array.');
  return data;
}

export function loadAllQuestionFiles(dir = QUESTIONS_DIR): { file: string; questions: unknown[] }[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((file) => {
      const data = JSON.parse(readFileSync(join(dir, file), 'utf8')) as unknown;
      if (!Array.isArray(data)) throw new Error(`${file}: erwartet ein JSON-Array von Fragen.`);
      return { file, questions: data };
    });
}

function main() {
  const files = loadAllQuestionFiles();
  const all = files.flatMap((f) => f.questions);
  const finalTable = loadFinalTable();
  // Gemeinsam prüfen, damit IDs über beide Dateien eindeutig bleiben
  const errors = validateQuestions([...all, ...finalTable]);
  for (const q of finalTable as Question[]) {
    if (q.stoff !== 'klasseT' || !/^0[89]-9\d\d$/.test(q.id))
      errors.push({ id: q.id, message: 'Final-Table-Fragen brauchen Klasse T und eine ID 08-9NN oder 09-9NN.' });
  }
  // Datei passt zum Kapitel?
  for (const { file, questions } of files) {
    const nr = Number(file.replace('.json', ''));
    for (const q of questions as Question[]) {
      if (q.chapter !== nr) errors.push({ id: q.id, message: `steht in ${file}, gehört aber zu Kapitel ${q.chapter}.` });
    }
  }
  const counts = countByChapter(all as Question[]);
  console.log(
    `Fragen geprüft: ${all.length} (` +
      Object.entries(counts)
        .map(([k, v]) => `Kap. ${k}: ${v}`)
        .join(', ') +
      `) + ${finalTable.length} Final-Table-Fragen`,
  );
  if (errors.length) {
    console.error(`\n${errors.length} Fehler:`);
    for (const e of errors) console.error(`  ✗ ${e.id}: ${e.message}`);
    process.exit(1);
  }
  console.log('Validierung grün ✓');
}

const isMain = process.argv[1] && resolve(process.argv[1]).toLowerCase() === resolve(fileURLToPath(import.meta.url)).toLowerCase();
if (isMain) main();
