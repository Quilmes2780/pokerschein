/**
 * Belege für alle Zahlen in Kapitel 4 (Setzregeln) und Kapitel 10 (Psychologie & Tells).
 * Die Rechenregeln folgen den TDA-Regeln für No-Limit:
 * - Mindesteinsatz = Big Blind; Mindest-Raise = aktueller Einsatz + größte volle Erhöhung der Setzrunde.
 * - Ein kurzes All-in (unter einer vollen Erhöhung) ändert die Mindesterhöhung nicht und eröffnet die
 *   Setzrunde für Spieler, die schon gehandelt haben, nur, wenn sie (auch kumuliert) mindestens eine volle Erhöhung
 *   nachzahlen müssen.
 * - 50-%-Regel: Zusatz ohne Ansage ≥ halbe letzte Erhöhung → volle Mindesterhöhung, sonst Call.
 */
import { describe, expect, it } from 'vitest';
import q04 from '../src/data/questions/04.json';
import q10 from '../src/data/questions/10.json';
import type { Question } from '../src/data/types';

const ch4 = q04 as unknown as Question[];
const ch10 = q10 as unknown as Question[];
const byId = (id: string) => {
  const q = [...ch4, ...ch10].find((x) => x.id === id);
  if (!q) throw new Error(`Frage ${id} fehlt`);
  return q;
};
const numberAnswer = (id: string) => {
  const q = byId(id);
  if (q.type !== 'number') throw new Error(`${id} ist keine Zahlenfrage`);
  return q.answer;
};
const correctTexts = (id: string) => {
  const q = byId(id);
  if (!('answers' in q)) throw new Error(`${id} hat keine Antworten`);
  return q.answers.filter((a) => a.correct).map((a) => a.text);
};
const fmt = (n: number) => n.toLocaleString('de-DE');

type Action = { kind: 'bet' | 'raise' | 'allin'; to: number };

/**
 * Simuliert eine Setzrunde (nur Beträge) und liefert aktuellen Einsatz und größte volle Erhöhung.
 * Start: Preflop mit Big Blind als erstem vollen Einsatz bzw. Postflop mit 0.
 */
function bettingState(bb: number, preflop: boolean, actions: Action[]) {
  let current = preflop ? bb : 0;
  let lastFull = bb; // Mindesterhöhung = mindestens Big Blind
  for (const a of actions) {
    const inc = a.to - current;
    if (inc <= 0) continue;
    if (inc >= lastFull) lastFull = Math.max(lastFull, inc);
    else if (a.kind !== 'allin') throw new Error(`Erhöhung um ${inc} ist kleiner als ${lastFull} und kein All-in`);
    current = a.to;
  }
  return { current, lastFull, minRaiseTo: current + lastFull };
}

/** Pots aus den Gesamteinsätzen je Spieler (plus totes Geld im Hauptpot). */
function buildPots(contrib: number[], dead = 0) {
  const levels = [...new Set(contrib)].sort((a, b) => a - b);
  const pots: { amount: number; eligible: number[] }[] = [];
  let prev = 0;
  for (const lvl of levels) {
    const eligible = contrib.map((c, i) => (c >= lvl ? i : -1)).filter((i) => i >= 0);
    pots.push({ amount: (lvl - prev) * eligible.length, eligible });
    prev = lvl;
  }
  pots[0].amount += dead;
  // Ein „Pot", den nur ein Spieler bezahlt hat, ist ungecallter Einsatz und geht zurück.
  const uncalled = pots.filter((p) => p.eligible.length === 1);
  return { pots: pots.filter((p) => p.eligible.length > 1), returned: uncalled.reduce((s, p) => s + p.amount, 0) };
}

/** 50-%-Regel (TDA) für wortlos gesetzte Chips, die über den Call hinausgehen. */
function silentOverbet(current: number, lastFull: number, putTo: number): { ruling: 'call' | 'raise'; to: number } {
  const extra = putTo - current;
  if (extra >= lastFull) return { ruling: 'raise', to: putTo };
  if (extra * 2 >= lastFull) return { ruling: 'raise', to: current + lastFull };
  return { ruling: 'call', to: current };
}

describe('Kapitel 4 – Umfang', () => {
  it('30 Fragen, IDs 04-001 … 04-030', () => {
    expect(ch4.map((q) => q.id)).toEqual(Array.from({ length: 30 }, (_, i) => `04-${String(i + 1).padStart(3, '0')}`));
  });
});

describe('Kapitel 4 – Mindest-Bet und Mindest-Raise', () => {
  it('04-006: Blinds 100/200, Mindest-Raise preflop auf 400 (300 ist zu wenig)', () => {
    const s = bettingState(200, true, []);
    expect(s.minRaiseTo).toBe(400);
    expect(numberAnswer('04-006')).toBe(s.minRaiseTo);
    expect(100 + 200).toBeLessThan(s.minRaiseTo);
  });
  it('04-007: Mindest-Bet auf dem Flop = Big Blind 200', () => {
    const s = bettingState(200, false, []);
    expect(s.minRaiseTo).toBe(200);
    expect(numberAnswer('04-007')).toBe(200);
  });
  it('04-008: Bet 500, Raise auf 1.500 → Mindest-Re-Raise 2.500 (nicht 2.000)', () => {
    const s = bettingState(200, false, [{ kind: 'bet', to: 500 }, { kind: 'raise', to: 1500 }]);
    expect(s.lastFull).toBe(1000);
    expect(s.minRaiseTo).toBe(2500);
    expect(numberAnswer('04-008')).toBe(2500);
    expect(1500 + 500).toBe(2000);
  });
  it('04-009: 50/100, Raise auf 250 (+150), Re-Raise auf 700 (+450) → 1.150', () => {
    const s = bettingState(100, true, [{ kind: 'raise', to: 250 }, { kind: 'raise', to: 700 }]);
    expect(250 - 100).toBe(150);
    expect(s.lastFull).toBe(450);
    expect(s.minRaiseTo).toBe(1150);
    expect(numberAnswer('04-009')).toBe(1150);
  });
  it('04-022: 100/200, Raise 600 (+400), kurzes All-in 800 (+200) → Mindest-Raise 1.200', () => {
    const s = bettingState(200, true, [{ kind: 'raise', to: 600 }, { kind: 'allin', to: 800 }]);
    expect(800 - 600).toBeLessThan(400);
    expect(s.lastFull).toBe(400);
    expect(s.minRaiseTo).toBe(1200);
    expect(correctTexts('04-022')).toEqual([`Auf ${fmt(1200)}`]);
    expect(800 + 200).toBe(1000); // falsche Antwort: kurzes All-in als Maßstab
  });
  it('04-023: Bet 300, Raise auf 900 (+600) → Mindest-Raise 1.500; Pot 1.000 spielt keine Rolle', () => {
    const s = bettingState(200, false, [{ kind: 'bet', to: 300 }, { kind: 'raise', to: 900 }]);
    expect(s.lastFull).toBe(600);
    expect(s.minRaiseTo).toBe(1500);
    expect(correctTexts('04-023')).toEqual([`Auf ${fmt(1500)}`]);
    expect(900 + 300).toBe(1200); // falsche Antwort: nur um den ersten Bet erhöht
  });
});

describe('Kapitel 4 – Callbeträge und Pots', () => {
  it('04-010: Big Blind 200 ist live, Call gegen 700 kostet 500', () => {
    expect(700 - 200).toBe(500);
    expect(numberAnswer('04-010')).toBe(500);
  });
  it('04-011: Pot 600, All-in 300, B und C je 1.000 → Hauptpot 1.500, Side Pot 1.400', () => {
    const { pots, returned } = buildPots([300, 1000, 1000], 600);
    expect(pots[0]).toEqual({ amount: 1500, eligible: [0, 1, 2] });
    expect(pots[1]).toEqual({ amount: 1400, eligible: [1, 2] });
    expect(returned).toBe(0);
    expect(1000 - 300).toBeGreaterThanOrEqual(300); // Bs Erhöhung über das All-in ist eine volle Erhöhung
    expect(numberAnswer('04-011')).toBe(1500);
  });
  it('04-012: All-ins 2.000 / 5.000 / 8.000 → Hauptpot 6.000, Side Pot 6.000, 3.000 zurück an C', () => {
    const { pots, returned } = buildPots([2000, 5000, 8000]);
    expect(pots).toEqual([
      { amount: 6000, eligible: [0, 1, 2] },
      { amount: 6000, eligible: [1, 2] },
    ]);
    expect(returned).toBe(3000);
    expect(numberAnswer('04-012')).toBe(6000);
  });
  it('04-013: 200/400, Raise auf 1.000 (+600), All-in 1.300 (+300 < 600) → Call 300, kein Re-Raise', () => {
    const s = bettingState(400, true, [{ kind: 'raise', to: 1000 }, { kind: 'allin', to: 1300 }]);
    expect(s.lastFull).toBe(600);
    expect(1300 - 1000).toBeLessThan(600);
    expect(numberAnswer('04-013')).toBe(1300 - 1000);
  });
  it('04-024: fünf Spieler à 200 → Pot 1.000, BB muss nichts nachzahlen', () => {
    expect(5 * 200).toBe(1000);
    const q = byId('04-024');
    expect(q.type === 'table' && q.table?.pot).toBe(1000);
  });
});

describe('Kapitel 4 – Wiedereröffnung der Setzrunde', () => {
  it('04-005 / 04-021: einzelnes kurzes All-in eröffnet nicht, zwei kumuliert schon', () => {
    // 04-021: Hero erhöht auf 600 (+400), All-ins 800 und 1.000
    const full = 600 - 200;
    expect(full).toBe(400);
    expect(800 - 600).toBeLessThan(full); // nur Sitz 4: keine Wiedereröffnung
    expect(1000 - 600).toBeGreaterThanOrEqual(full); // zusammen: volle Erhöhung → wieder offen
    expect(correctTexts('04-021')[0]).toMatch(/^Ja – die beiden All-ins erhöhen zusammen um 400/);
  });
});

describe('Kapitel 4 – 50-%-Regel (TDA) und Mehrfach-Chips', () => {
  it('04-025: Raise auf 1.000 (+800), wortlos 1.500 → Zusatz 500 ≥ 400 → Mindesterhöhung auf 1.800', () => {
    const s = bettingState(200, true, [{ kind: 'raise', to: 1000 }]);
    expect(s.lastFull).toBe(800);
    expect(s.minRaiseTo).toBe(1800);
    expect(silentOverbet(s.current, s.lastFull, 1500)).toEqual({ ruling: 'raise', to: 1800 });
    expect(correctTexts('04-025')[0]).toContain(fmt(1800));
  });
  it('04-026: Raise auf 600 (+400), wortlos 700 → Zusatz 100 < 200 → Call, 100 zurück; Mindest-Raise 1.000', () => {
    const s = bettingState(200, true, [{ kind: 'raise', to: 600 }]);
    expect(silentOverbet(s.current, s.lastFull, 700)).toEqual({ ruling: 'call', to: 600 });
    expect(700 - 600).toBe(100);
    expect(s.minRaiseTo).toBe(1000);
    expect(correctTexts('04-026')[0]).toContain('100');
  });
  it('04-015: zwei 500er gegen 600 – ohne einen Chip bleiben 500 < 600, also Call', () => {
    expect(2 * 500 - 500).toBeLessThan(600);
    expect(2 * 500).toBeGreaterThan(600);
  });
  it('04-017: Ansage 1.000, gesetzt 800 → 200 ergänzen', () => {
    expect(1000 - 800).toBe(200);
  });
  it('04-018: 400 + 800 nachgelegt = 1.200 – der String Bet wird nur mit der ersten Bewegung gewertet', () => {
    expect(400 + 800).toBe(1200);
  });
});

describe('Kapitel 10 – Umfang und keine erfundenen Zahlen', () => {
  it('20 Fragen, IDs 10-001 … 10-020', () => {
    expect(ch10.map((q) => q.id)).toEqual(Array.from({ length: 20 }, (_, i) => `10-${String(i + 1).padStart(3, '0')}`));
  });
  it('keine Prozentangaben oder Quoten in Kapitel 10 (Psychologie nur als Faustregel)', () => {
    for (const q of ch10) {
      const text = JSON.stringify(q);
      expect(text, q.id).not.toMatch(/%|Prozent|\d+\s*:\s*\d+/);
    }
  });
});
