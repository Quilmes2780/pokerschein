/**
 * Validierung des Fragenkatalogs und generierter Aufgaben (Konzept 3.4, 5.13).
 *
 * - Schema: Pflichtfelder, Typen, Fehlerpunkte 2–5, eindeutige IDs, ID passt zum Kapitel
 * - Karten: gültige Notation, keine doppelten Karten innerhalb einer Frage
 * - „Wer gewinnt?" (Board mit 5 Karten + mindestens zwei Gegnerhände): jede Antwort trägt `result`;
 *   single: genau die Antwort mit dem Evaluator-Ergebnis ist richtig (Spieler oder "split");
 *   multi: genau die Antworten der Gewinner sind richtig (bei Split mehrere)
 * - pick-cards: Lösungen = alle gleichwertig besten Fünferkombinationen laut Evaluator
 * - order mit itemCards: Reihenfolge streng absteigend nach Handstärke
 * - Tischfragen mit ask = "position": richtige Antwort = berechneter Positionsname
 * - check: Outs, Pot Odds, Stack in BB, M-Ratio, Handklasse werden unabhängig nachgerechnet
 */
import { type Card, cardToString, cardsToString, findDuplicates, parseCard, parseCards } from '../engine/cards';
import { allBestFives, compareHands, determineWinners, describeHand, evaluate5, evaluateBest, handClassNameDe } from '../engine/evaluator';
import { countOuts } from '../engine/equity';
import { positionLongName, positionOf } from '../engine/positions';
import { CHAPTERS, type Question } from './types';

export interface ValidationError {
  id: string;
  message: string;
}

export interface ValidateOptions {
  /** Generierte Aufgaben: ID-Format KK-NNN wird nicht verlangt. */
  generated?: boolean;
}

const TYPES = ['single', 'multi', 'number', 'order', 'table', 'pick-cards'] as const;

function isObj(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

const sameSet = (a: readonly string[], b: readonly string[]) => a.length === b.length && [...a].sort().join() === [...b].sort().join();

export function validateQuestions(input: unknown[], options: ValidateOptions = {}): ValidationError[] {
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
    if (!options.generated) {
      if (!/^\d{2}-\d{3}$/.test(id)) err('ID muss das Format KK-NNN haben.');
    } else if (id === '(ohne ID)' || id.trim() === '') err('ID fehlt.');
    if (seen.has(id)) err('ID ist doppelt vergeben.');
    seen.add(id);
    const chapter = CHAPTERS.find((c) => c.nr === q.chapter);
    if (!chapter) err(`Unbekanntes Kapitel ${String(q.chapter)}.`);
    else {
      if (!options.generated && Number(id.slice(0, 2)) !== q.chapter) err('ID-Präfix passt nicht zum Kapitel.');
      if (q.stoff !== chapter.stoff) err(`Stoff muss für Kapitel ${chapter.nr} „${chapter.stoff}" sein.`);
    }
    if (![2, 3, 4, 5].includes(q.points)) err('Fehlerpunkte müssen 2, 3, 4 oder 5 sein.');
    if (!(TYPES as readonly string[]).includes(q.type)) {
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
      if (q.answers.length > 10) err('Höchstens 10 Antworten (Tasten 1–9 und 0).');
      if (new Set(q.answers.map((a) => a.text)).size !== q.answers.length) err('Antworttexte sind doppelt.');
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
    let hero: Card[] | null = null;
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
        hero = parse(q.cards.hero, 'Hero');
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
          // Antwortkarten (z. B. mögliche Handkarten) dürfen nicht schon auf Board oder in der eigenen Hand liegen
          else if (cs) {
            const clash = findDuplicates([...(board ?? []), ...(hero ?? []), ...cs]);
            if (clash.length) err(`Antwort ${i + 1}: Karte(n) ${cardsToString(clash)} liegen schon auf Board oder Hand.`);
          }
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
          const winners = sd.winners.map((w) => w + 1);
          const truth: number | 'split' = winners.length > 1 ? 'split' : winners[0];
          const hands = sd.players.map((p, i) => `Spieler ${i + 1}: ${describeHand(p.hand)}`).join('; ');
          const truthText = winners.length > 1 ? `Split-Pot zwischen Spieler ${winners.join(', ')}` : `Spieler ${winners[0]} gewinnt`;
          for (const [i, a] of q.answers.entries()) {
            if (a.result !== 'split' && (typeof a.result !== 'number' || a.result < 1 || a.result > villains.length))
              err(`Antwort ${i + 1}: ungültiges result ${String(a.result)}.`);
            if (q.type === 'multi' && a.result === 'split') err('Bei Mehrfachauswahl werden die Gewinner angekreuzt, keine Split-Antwort.');
            const shouldBe = q.type === 'multi' ? typeof a.result === 'number' && winners.includes(a.result) : a.result === truth;
            if (a.correct !== shouldBe)
              err(
                `Antwort ${i + 1} („${a.text}") ist als ${a.correct ? 'richtig' : 'falsch'} markiert, ` +
                  `der Evaluator sagt aber: ${truthText} (${hands}).`,
              );
            const m = /^Spieler (\d+)/.exec(a.text);
            if (m && Number(m[1]) !== a.result) err(`Antwort ${i + 1}: Text nennt Spieler ${m[1]}, result ist ${String(a.result)}.`);
            if (/^Split/i.test(a.text) && a.result !== 'split') err(`Antwort ${i + 1}: Text sagt Split, result ist ${String(a.result)}.`);
          }
        }
      }
    }

    // --- Beste fünf Karten ---
    if (q.type === 'pick-cards') {
      if (!hero || !board || hero.length !== 2 || board.length !== 5) err('pick-cards braucht hero (2) und board (5).');
      else if (!Array.isArray(q.solutions) || q.solutions.length === 0) err('pick-cards braucht solutions.');
      else {
        const truth = allBestFives([...hero, ...board]).map((r) => r.cards.map(cardToString));
        const given = q.solutions;
        const key = (s: readonly string[]) => [...s].sort().join(' ');
        const truthKeys = new Set(truth.map(key));
        const givenKeys = new Set(given.map(key));
        if (given.some((s) => s.length !== 5)) err('Jede Lösung muss genau fünf Karten haben.');
        if (truthKeys.size !== givenKeys.size || [...truthKeys].some((k) => !givenKeys.has(k)))
          err(`Lösungen stimmen nicht mit dem Evaluator überein (richtig: ${[...truthKeys].join(' | ')}).`);
      }
    }

    // --- Sortieren mit Karten ---
    if (q.type === 'order' && q.itemCards !== undefined) {
      if (!Array.isArray(q.itemCards) || q.itemCards.length !== q.items.length) err('itemCards muss je item eine Hand haben.');
      else {
        const hands = q.itemCards.map((h, i) => parse(h, `Hand ${q.items[i]}`));
        if (hands.every((h): h is Card[] => h !== null)) {
          if (hands.some((h) => h.length !== 5)) err('Jede Hand zum Sortieren braucht genau fünf Karten.');
          else {
            const dups = findDuplicates(hands.flat());
            if (dups.length) err(`Doppelte Karte(n) beim Sortieren: ${cardsToString(dups)}.`);
            const evals = hands.map((h) => evaluate5(h));
            for (let i = 1; i < evals.length; i++) {
              if (compareHands(evals[i - 1], evals[i]) <= 0)
                err(`Reihenfolge falsch: ${q.items[i - 1]} (${describeHand(evals[i - 1])}) ist nicht stärker als ${q.items[i]} (${describeHand(evals[i])}).`);
            }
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

    // --- Nachrechenbare Angaben ---
    if (q.check) {
      const c = q.check;
      const num = q.type === 'number' ? q.answer : undefined;
      const expectNumber = (expected: number, what: string) => {
        if (num === undefined) err(`check ${c.kind} braucht eine Zahlenfrage.`);
        else if (Math.abs(num - expected) > 1e-9) err(`${what}: answer ist ${num}, nachgerechnet ${expected}.`);
      };
      try {
        switch (c.kind) {
          case 'outs': {
            const h = parseCards(c.hero);
            const v = parseCards(c.villain);
            const b = parseCards(c.board);
            if (q.cards && (!sameSet(c.hero, q.cards.hero ?? []) || !sameSet(c.board, q.cards.board ?? [])))
              err('check.outs passt nicht zu den angezeigten Karten.');
            expectNumber(countOuts(h, v, b).wins.length, 'Outs');
            break;
          }
          case 'pot-odds':
            if (c.pot <= 0 || c.bet <= 0) err('Pot und Einsatz müssen positiv sein.');
            expectNumber(Math.round((100 * c.bet) / (c.pot + 2 * c.bet)), 'Benötigte Equity');
            break;
          case 'stack-bb':
            expectNumber(c.stack / c.bb, 'Stack in BB');
            break;
          case 'm-ratio':
            expectNumber(Math.round((10 * c.stack) / (c.sb + c.bb + c.antePerRound)) / 10, 'M-Ratio');
            break;
          case 'hand-class': {
            if (!hero || !board) {
              err('check hand-class braucht hero und board.');
              break;
            }
            const expected = handClassNameDe(evaluateBest([...hero, ...board]));
            const correct = 'answers' in q ? q.answers.filter((a) => a.correct).map((a) => a.text) : [];
            if (correct.length !== 1 || correct[0] !== expected) err(`Handklasse: richtig wäre „${expected}", markiert „${correct.join(', ')}".`);
            break;
          }
        }
      } catch (e) {
        err(`check ${c.kind}: ${(e as Error).message}`);
      }
    }
  }
  return errors;
}

/** Anzahl Fragen je Kapitel (nur Info). */
export function countByChapter(questions: Question[]): Record<number, number> {
  const out: Record<number, number> = {};
  for (const q of questions) out[q.chapter] = (out[q.chapter] ?? 0) + 1;
  return out;
}
