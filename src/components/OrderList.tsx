import type { OrderQuestion } from '../data/types';
import { createRng, shuffle } from '../engine/cards';

/**
 * Sortierfrage. Vorläufig mit Pfeil-Tasten (tastaturfreundlich); Drag & Drop folgt in Phase 4.
 */

/** Gemischte Startreihenfolge, reproduzierbar je Frage und nie schon die Lösung. */
export function initialOrder(q: OrderQuestion): string[] {
  let seed = 0;
  for (const ch of q.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const mixed = shuffle(q.items, createRng(seed));
  if (mixed.every((x, i) => x === q.items[i])) mixed.push(mixed.shift()!);
  return mixed;
}

export function OrderList({
  q,
  order,
  onChange,
  disabled,
}: {
  q: OrderQuestion;
  order: string[];
  onChange: (o: string[]) => void;
  disabled?: boolean;
}) {
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= order.length) return;
    const next = order.slice();
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <ol className="order-list" aria-label="Reihenfolge, stärkste zuerst">
      {order.map((item, i) => {
        const right = disabled && item === q.items[i];
        return (
          <li key={item} className={disabled ? (right ? 'is-right' : 'is-wrong') : ''}>
            <span className="order-rank">{i + 1}.</span>
            <span className="order-text">{item}</span>
            <button type="button" className="btn key" disabled={disabled || i === 0} onClick={() => move(i, -1)} aria-label={`${item} nach oben`}>
              ↑
            </button>
            <button
              type="button"
              className="btn key"
              disabled={disabled || i === order.length - 1}
              onClick={() => move(i, 1)}
              aria-label={`${item} nach unten`}
            >
              ↓
            </button>
          </li>
        );
      })}
    </ol>
  );
}
