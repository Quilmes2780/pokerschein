import { describe, expect, it } from 'vitest';
import { RANKS } from '../src/engine/cards';
import { pipLayout } from '../src/components/pipLayout';

describe('Symbolanordnung der Zahlenkarten', () => {
  it('Anzahl der Symbole entspricht immer dem Rang (2–10)', () => {
    for (const r of RANKS) {
      expect(pipLayout(r)).toHaveLength(r <= 10 ? r : 0);
    }
  });

  it('keine zwei Symbole an derselben Stelle, alle innerhalb der Karte', () => {
    for (const r of RANKS) {
      const pos = pipLayout(r);
      expect(new Set(pos.map((p) => `${p.x},${p.y}`)).size).toBe(pos.length);
      for (const p of pos) {
        expect(p.x).toBeGreaterThan(40);
        expect(p.x).toBeLessThan(160);
        expect(p.y).toBeGreaterThan(40);
        expect(p.y).toBeLessThan(240);
      }
    }
  });
});
