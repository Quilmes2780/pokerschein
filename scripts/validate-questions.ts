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
  const errors = validateQuestions(all);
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
      ')',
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
