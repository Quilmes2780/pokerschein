import { describe, expect, it } from 'vitest';
import { loadAllQuestionFiles, loadFinalTable } from '../scripts/validate-questions';
import { GLOSSARY, glossaryEntry, matchTerms, targetedTerms } from '../src/data/glossary';
import type { Question } from '../src/data/types';

const all = [...loadAllQuestionFiles().flatMap((f) => f.questions), ...loadFinalTable()] as Question[];
const byId = (id: string) => all.find((q) => q.id === id)!;
const ids = (text: string) => matchTerms(text).map((m) => m.id);

describe('Glossar', () => {
  it('eindeutige IDs, deutsche Erklärung mit höchstens zwei Sätzen, keine Prozentzahlen', () => {
    expect(new Set(GLOSSARY.map((e) => e.id)).size).toBe(GLOSSARY.length);
    for (const e of GLOSSARY) {
      expect(e.text.length, e.id).toBeGreaterThan(15);
      expect(e.text, e.id).not.toMatch(/%|\bProzent/);
      // Zahlen nur in Kartenfolgen/Beispielen, nicht als Quoten oder Häufigkeiten
      if (!['wheel', 'bb', '3-bet'].includes(e.id)) expect(e.text, e.id).not.toMatch(/\d/);
      expect(e.text.replace(/z\. B\./g, "zB").split(/[.!?](?:\s|$)/).filter((s) => s.trim()).length, e.id).toBeLessThanOrEqual(2);
    }
  });

  it('findet Begriffe mit sauberen Wortgrenzen und bevorzugt längere Begriffe', () => {
    expect(ids('Wie hoch sind die Pot Odds?')).toEqual(['pot-odds']);
    expect(ids('Im Turnier gilt die Regel')).toEqual([]);
    expect(ids('Blinds 300/600 mit Big-Blind-Ante 600')).toEqual(['blinds', 'bb-ante']);
    expect(ids('Fold Equity und ein Check-Raise')).toEqual(['fold-equity', 'check-raise']);
    expect(ids('Alle folden bis zum Button')).toEqual(['fold', 'button']);
    expect(ids('Du hast den Nut-Flush-Draw')).toEqual([]);
    expect(ids('Checken oder Folden')).toEqual(['check', 'fold']);
    expect(ids('Am River callt er dein All-in')).toEqual(['river', 'call', 'all-in']);
    expect(ids('Split-Pot oder Side Pot?')).toEqual(['split-pot', 'side-pot']);
  });

  it('erklärt keine Begriffe, nach denen die Frage gerade fragt', () => {
    expect(targetedTerms(byId('12-008')).has('bad-beat')).toBe(true); // „Bad Beat" in Anführungszeichen
    expect(targetedTerms(byId('12-022')).has('bad-beat')).toBe(true); // Kapitel 12
    expect(targetedTerms(byId('07-003')).has('semi-bluff')).toBe(true); // „Was ist ein Semi-Bluff?"
    expect(targetedTerms(byId('01-018')).has('button')).toBe(true); // „Welche Aussagen zu Blinds und Button"
    expect(targetedTerms(byId('01-003')).has('small-blind')).toBe(true); // glossaryOff
    expect(targetedTerms(byId('08-020')).has('bb-ante')).toBe(true); // glossaryOff
    expect(targetedTerms(byId('01-016')).has('stack')).toBe(false);
  });

  it('glossaryOff in den Fragen nennt nur vorhandene Glossarbegriffe', () => {
    for (const q of all) for (const id of q.glossaryOff ?? []) expect(glossaryEntry(id), `${q.id}: ${id}`).toBeDefined();
  });

  it('die meisten Begriffe kommen im Katalog tatsächlich vor', () => {
    const used = new Set(
      all.flatMap((q) => [q.question, q.explanation, q.tip ?? '', ...('answers' in q ? q.answers.map((a) => a.text) : [])].flatMap(ids)),
    );
    const unused = GLOSSARY.filter((e) => !used.has(e.id)).map((e) => e.id);
    expect(unused.length, unused.join(', ')).toBeLessThanOrEqual(GLOSSARY.length / 10);
  });
});
