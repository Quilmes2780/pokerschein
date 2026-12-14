/**
 * Validierung des Fragenkatalogs (Konzept 3.4, 5.13).
 *
 * - Schema: Pflichtfelder, Typen, Fehlerpunkte 2–5, eindeutige IDs, ID passt zum Kapitel
 * - Karten: gültige Notation, keine doppelten Karten innerhalb einer Frage
 * - „Wer gewinnt?"-Fragen (Board mit 5 Karten + mindestens zwei Gegnerhände): jede Antwort trägt `result`,
 *   und genau die Antworten, deren `result` dem Evaluator-Ergebnis entspricht, sind als richtig markiert
 * - Tischfragen mit ask = "position": richtige Antwort = berechneter Positionsname
 */
import { type Card, cardsToString, findDuplicates, parseCard } from '../engine/cards';
import { determineWinners, describeHand } from '../engine/evaluator';
import { positionLongName, positionOf } from '../engine/positions';
import { CHAPTERS, type Question } from './types';

export interface ValidationError {
  id: string;
  message: string;
}

const TYPES = ['single', 'multi', 'number', 'order', 'table'] as const;

function isObj(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

export function validateQuestions(input: unknown[]): ValidationError[] {
  const errors: ValidationError[] = [];
  const seen = new Set<string>();

  for (const raw of input) {
    const id = isObj(raw) && typeof raw.id === 'string' ? raw.id : '(ohne ID)';
    const err = (message: string) => errors.push({ id, message });
    if (!isObj(raw)) {
      err('Eintrag ist kein Objekt.');
      continue;
    }
    const q = raw as unknown as Question;

    // --- Schema ---
    if (!/^\d{2}-\d{3}$/.test(id)) err('ID muss das Format KK-NNN haben.');
    if (seen.has(id)) err('ID ist doppelt vergeben.');
    seen.add(id);
    const chapter = CHAPTERS.find((c) => c.nr === q.chapter);
    if (!chapter) err(`Unbekanntes Kapitel ${String(q.chapter)}.`);
    else {
      if (Number(id.slice(0, 2)) !== q.chapter) err('ID-Präfix passt nicht zum Kapitel.');
      if (q.stoff !== chapter.stoff) err(`Stoff muss für Kapitel ${chapter.nr} „${chapter.stoff}" sein.`);
    }
    if (![2, 3, 4, 5].includes(q.points)) err('Fehlerpunkte müssen 2, 3, 4 oder 5 sein.');
    if (!TYPES.includes(q.type)) {
      err(`Unbekannter Fragetyp „${String(q.type)}".`);
      continue;
    }
    if (typeof q.question !== 'string' || q.question.trim() === '') err('Fragetext fehlt.');
    if (typeof q.explanation !== 'string' || q.explanation.trim() === '') err('Erklärung fehlt.');

    if (q.type === 'single' || q.type === 'multi' || q.type === 'table') {
      if (!Array.isArray(q.answers) || q.answers.length < 2) {
        err('Mindestens zwei Antworten nötig.');
        continue;
      }
      const nCorrect = q.answers.filter((a) => a.correct === true).length;
      if (q.answers.some((a) => typeof a.text !== 'string' || typeof a.correct !== 'boolean'))
        err('Jede Antwort braucht text und correct.');
      if (nCorrect === 0) err('Keine Antwort ist als richtig markiert.');
      if ((q.type === 'single' || q.type === 'table') && nCorrect !== 1)
        err(`Typ ${q.type} braucht genau eine richtige Antwort (gefunden: ${nCorrect}).`);
      if (q.answers.length > 9) err('Höchstens 9 Antworten (Tastenbedienung 1–9).');
    }
    if (q.type === 'number') {
      if (typeof q.answer !== 'number' || !Number.isFinite(q.answer)) err('Zahlenfrage braucht eine Zahl in answer.');
      if (q.tolerance !== undefined && (typeof q.tolerance !== 'number' || q.tolerance < 0))
        err('tolerance muss eine Zahl ≥ 0 sein.');
    }
    if (q.type === 'order') {
      if (!Array.isArray(q.items) || q.items.length < 2) err('Sortierfrage braucht mindestens zwei items.');
      else if (new Set(q.items).size !== q.items.length) err('Sortierfrage hat doppelte items.');
    }

    // --- Karten ---
    const parse = (list: unknown, where: string): Card[] | null => {
      if (!Array.isArray(list)) {
        err(`${where}: Kartenliste erwartet.`);
        return null;
      }
      try {
        return list.map((s) => parseCard(String(s)));
      } catch (e) {
        err(`${where}: ${(e as Error).message}`);
        return null;
      }
    };

    let board: Card[] | null = null;
    let villains: Card[][] = [];
    if (q.cards !== undefined) {
      const all: Card[] = [];
      if (q.cards.board !== undefined) {
        board = parse(q.cards.board, 'Board');
        if (board) {
          if (board.length > 5 || [1, 2].includes(board.length)) err('Board muss 0, 3, 4 oder 5 Karten haben.');
          all.push(...board);
        }
      }
      if (q.cards.hero !== undefined) {
        const hero = parse(q.cards.hero, 'Hero');
        if (hero) {
          if (hero.length !== 2) err('Hero braucht genau zwei Karten.');
          all.push(...hero);
        }
      }
      if (q.cards.villain !== undefined) {
        if (!Array.isArray(q.cards.villain)) err('villain muss eine Liste von Händen sein.');
        else
          villains = q.cards.villain.map((h, i) => {
            const cards = parse(h, `Spieler ${i + 1}`) ?? [];
            if (cards.length !== 2) err(`Spieler ${i + 1} braucht genau zwei Karten.`);
            all.push(...cards);
            return cards;
          });
      }
      const dups = findDuplicates(all);
      if (dups.length) err(`Doppelte Karte(n) in der Frage: ${cardsToString(dups)}.`);
    }
    if ('answers' in q && Array.isArray(q.answers)) {
      q.answers.forEach((a, i) => {
        if (a.cards !== undefined) {
          const cs = parse(a.cards, `Antwort ${i + 1}`);
          if (cs && findDuplicates(cs).length) err(`Antwort ${i + 1}: doppelte Karten.`);
        }
      });
    }

    // --- „Wer gewinnt?" gegen den Evaluator prüfen ---
    const isShowdown = board !== null && board.length === 5 && villains.length >= 2 && villains.every((v) => v.length === 2);
    if (isShowdown && 'answers' in q && Array.isArray(q.answers)) {
      if (q.answers.some((a) => a.result === undefined)) {
        err('Showdown-Frage (Board + Gegnerhände): jede Antwort braucht ein result (Spielernummer oder "split").');
      } else {
        let sd;
        try {
          sd = determineWinners(board!, villains);
        } catch (e) {
          err((e as Error).message);
        }
        if (sd) {
          const truth: number | 'split' = sd.winners.length > 1 ? 'split' : sd.winners[0] + 1;
          const hands = sd.players.map((p, i) => `Spieler ${i + 1}: ${describeHand(p.hand)}`).join('; ');
          for (const [i, a] of q.answers.entries()) {
            if (a.result !== 'split' && (typeof a.result !== 'number' || a.result < 1 || a.result > villains.length))
              err(`Antwort ${i + 1}: ungültiges result ${String(a.result)}.`);
            const shouldBe = a.result === truth;
            if (a.correct !== shouldBe)
              err(
                `Antwort ${i + 1} („${a.text}") ist als ${a.correct ? 'richtig' : 'falsch'} markiert, ` +
                  `der Evaluator sagt aber: ${truth === 'split' ? 'Split-Pot' : `Spieler ${truth} gewinnt`} (${hands}).`,
              );
            // Antworttext und result müssen zusammenpassen
            const m = /^Spieler (\d+)/.exec(a.text);
            if (m && Number(m[1]) !== a.result) err(`Antwort ${i + 1}: Text nennt Spieler ${m[1]}, result ist ${String(a.result)}.`);
            if (/^Split/i.test(a.text) && a.result !== 'split') err(`Antwort ${i + 1}: Text sagt Split, result ist ${String(a.result)}.`);
          }
        }
      }
    }

    // --- Tischfragen ---
    if (q.type === 'table') {
      const t = q.table;
      if (!t) err('Tischfrage braucht ein table-Objekt.');
      else {
        if (!Number.isInteger(t.seats) || t.seats < 2 || t.seats > 10) err('table.seats muss 2–10 sein.');
        const inRange = (s: number | undefined) => s === undefined || (Number.isInteger(s) && s >= 1 && s <= t.seats);
        if (!inRange(t.button)) err('table.button liegt außerhalb der Sitze.');
        if (!inRange(t.hero)) err('table.hero liegt außerhalb der Sitze.');
        if (t.ask === 'position') {
          if (t.hero === undefined) err('ask = position braucht table.hero.');
          else {
            const expected = positionLongName(positionOf(t.seats, t.button, t.hero));
            const correct = q.answers.filter((a) => a.correct).map((a) => a.text);
            if (correct.length !== 1 || correct[0] !== expected)
              err(`Positionsfrage: richtig wäre „${expected}", markiert ist „${correct.join(', ')}".`);
          }
        }
      }
    }
  }
  return errors;
}

/** Prüft je Kapitel die Anzahl (nur Info, kein Fehler – der Katalog wächst in Phase 6). */
export function countByChapter(questions: Question[]): Record<number, number> {
  const out: Record<number, number> = {};
  for (const q of questions) out[q.chapter] = (out[q.chapter] ?? 0) + 1;
  return out;
}
