import { describe, expect, it } from 'vitest';
import {
  DEFAULT_RULES,
  type HouseRules,
  antePerRound,
  briefingFacts,
  briefingQuestions,
  firstPushFoldLevel,
  levelRows,
  validateRules,
} from '../src/briefing/houseRules';
import { validateQuestions } from '../src/data/validate';
import { defaultResponse } from '../src/components/QuestionSheet';
import { isCorrect } from '../src/exam/grading';
import type { NumberQuestion, Question } from '../src/data/types';
import { createRng } from '../src/engine/cards';

const rules = (patch: Partial<HouseRules> = {}): HouseRules => ({ ...structuredClone(DEFAULT_RULES), ...patch });

describe('Turnier-Briefing: Rechnungen', () => {
  it('Beispiel aus Konzept 7.5: 10.000 Chips = 200 BB in Level 1, 50 BB bei 100/200', () => {
    const rows = levelRows(rules());
    expect(rows[0].stackBB).toBe(200);
    expect(rows[3].stackBB).toBe(50);
    expect(rows[3].startMinute).toBe(60);
  });
  it('M-Ratio: Big-Blind-Ante zählt einmal, klassische Ante je Platz', () => {
    expect(antePerRound(rules(), 200)).toBe(200);
    expect(antePerRound(rules({ anteType: 'classic' }), 25)).toBe(200);
    expect(antePerRound(rules({ anteType: 'none' }), 200)).toBe(0);
    // Level 4: 10.000 ÷ (100 + 200 + 200) = 20
    expect(levelRows(rules())[3].m).toBe(20);
  });
  it('Push-or-Fold-Level = erstes Level mit höchstens 15 BB', () => {
    // 10.000 ÷ 800 = 12,5 BB in Level 8; Level 7: 10.000 ÷ 600 ≈ 16,7 BB
    expect(firstPushFoldLevel(rules())?.level).toBe(8);
    expect(firstPushFoldLevel(rules({ blindLevels: [[25, 50, 0]] }))).toBeUndefined();
  });
  it('Bubble, Final Table, Chips, Preisgeld', () => {
    const f = briefingFacts(rules());
    expect(f.bubbleAt).toBe(4);
    expect(f.finalTableAt).toBe(8);
    expect(f.totalChips).toBe(140000);
    expect(f.prizePool).toBe(280);
    expect(f.payoutEuro).toEqual([140, 84, 56]);
    expect(briefingFacts(rules({ tables: 1, players: 8 })).finalTableAt).toBeUndefined();
  });
});

describe('Turnier-Briefing: Eingaben prüfen', () => {
  it('Beispielregeln sind gültig', () => expect(validateRules(rules())).toEqual([]));
  it('typische Tippfehler werden gemeldet', () => {
    expect(validateRules(rules({ payouts: [50, 30, 10] })).join()).toMatch(/90 %/);
    expect(validateRules(rules({ blindLevels: [[100, 50, 0]] })).join()).toMatch(/kleiner/);
    expect(validateRules(rules({ players: 20 })).join()).toMatch(/passen nicht/);
    expect(validateRules(rules({ payouts: [20, 30, 50] })).join()).toMatch(/schlechterer/);
    expect(validateRules(rules({ rebuy: { allowed: true, untilLevel: 99 } })).join()).toMatch(/Rebuy/);
    expect(validateRules(rules({ startStack: 0 })).length).toBeGreaterThan(0);
  });
});

/** Zufällige, aber gültige Hausregeln für den Massentest. */
function randomRules(seed: number): HouseRules {
  const rng = createRng(seed);
  const pick = <T,>(xs: T[]) => xs[Math.floor(rng() * xs.length)];
  const anteType = pick(['none', 'bb-ante', 'classic'] as const);
  let bb = pick([20, 50, 100, 200]);
  const n = 1 + Math.floor(rng() * 12);
  const levels: [number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const ante = i >= 3 ? (anteType === 'classic' ? Math.max(1, Math.round(bb / 8)) : anteType === 'bb-ante' ? bb : 0) : 0;
    levels.push([bb / 2, bb, ante]);
    bb = Math.round((bb * pick([1.25, 1.5, 2])) / 10) * 10;
  }
  const tables = 1 + Math.floor(rng() * 3);
  const seats = pick([6, 8, 9, 10]);
  const players = Math.max(4, Math.floor(rng() * tables * seats) + 1);
  const payouts = pick([[100], [65, 35], [50, 30, 20], [40, 25, 20, 15]]).slice(0, Math.max(1, Math.min(4, players - 1)));
  const sum = payouts.reduce((a, b) => a + b, 0);
  payouts[0] += 100 - sum;
  return {
    startStack: pick([1500, 3000, 5000, 10000, 20000, 25000]),
    blindLevels: levels,
    levelMinutes: pick([10, 15, 20, 30]),
    anteType,
    rebuy: { allowed: rng() < 0.5, untilLevel: 1 + Math.floor(rng() * n) },
    players,
    tables,
    seatsPerTable: seats,
    payouts,
    buyIn: pick([0, 10, 15, 20, 50]),
  };
}

describe('Turnier-Briefing: Fragen', () => {
  it('Beispielregeln: rund 10 Fragen, alle bestehen den Validator', () => {
    const qs = briefingQuestions(rules());
    expect(qs.length).toBeGreaterThanOrEqual(9);
    expect(validateQuestions(qs, { generated: true })).toEqual([]);
  });

  it('500 zufällige gültige Hausregeln: alle Fragen gültig, Musterlösung wird als richtig gewertet', () => {
    let checked = 0;
    for (let seed = 1; seed <= 500; seed++) {
      const r = randomRules(seed);
      if (validateRules(r).length) continue;
      const qs = briefingQuestions(r);
      expect(validateQuestions(qs, { generated: true }), `seed ${seed}`).toEqual([]);
      for (const q of qs) expect(isCorrect(q, modelAnswer(q)), `${q.id} seed ${seed}`).toBe(true);
      checked++;
    }
    expect(checked).toBeGreaterThan(300);
  });

  it('Zahlen in den Fragen stimmen mit den Rechnungen überein', () => {
    const r = rules();
    const qs = briefingQuestions(r);
    const n = (id: string) => (qs.find((q) => q.id === id) as NumberQuestion).answer;
    expect(n('B-01')).toBe(200);
    expect(n('B-02')).toBe(13); // 12,5 BB gerundet (Level 8, 10.000 ÷ 800)
    expect(n('B-03')).toBe(20); // M in Level 4
    expect(n('B-07')).toBe(3);
    expect(n('B-08')).toBe(4);
    expect(n('B-09')).toBe(8);
    expect(n('B-10')).toBe(140000);
    expect(n('B-11')).toBe(140);
  });
});

function modelAnswer(q: Question) {
  if (q.type === 'number') return { kind: 'number' as const, value: q.answer };
  if (q.type === 'single' || q.type === 'multi')
    return { kind: 'choice' as const, selected: q.answers.flatMap((a, i) => (a.correct ? [i] : [])) };
  return defaultResponse(q);
}
