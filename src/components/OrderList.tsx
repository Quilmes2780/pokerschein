import { useRef, useState } from 'react';
import type { OrderQuestion } from '../data/types';
import { createRng, shuffle } from '../engine/cards';
import { PlayingCard } from './PlayingCard';
import { useSettings } from '../state/settings';

/**
 * Sortierfrage: Ziehen am Griff (Maus und Touch, per Pointer Events) oder mit den Pfeil-Knöpfen
 * (tastaturfreundlich). Mit `itemCards` zeigt jede Zeile ihre fünf Karten.
 */

/** Gemischte Startreihenfolge, reproduzierbar je Frage und nie schon die Lösung. */
export function initialOrder(q: OrderQuestion): string[] {
  let seed = 0;
  for (const ch of q.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const mixed = shuffle(q.items, createRng(seed));
  if (mixed.every((x, i) => x === q.items[i])) mixed.push(mixed.shift()!);
  return mixed;
}

/** Element von Index `from` an Index `to` verschieben. */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const next = list.slice();
  const [x] = next.splice(from, 1);
  next.splice(to, 0, x);
  return next;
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
  const { fourColor, indexStyle } = useSettings();
  const rows = useRef<(HTMLLIElement | null)[]>([]);
  const [dragging, setDragging] = useState<string | null>(null);
  const cardsOf = (item: string) => {
    const i = q.items.indexOf(item);
    return q.itemCards?.[i];
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragging) return;
    const from = order.indexOf(dragging);
    // Zielzeile: die Zeile, deren Mitte der Zeiger zuletzt überschritten hat
    let to = from;
    rows.current.forEach((el, i) => {
      if (!el || i === from) return;
      const r = el.getBoundingClientRect();
      const mid = r.top + r.height / 2;
      if (i < from && e.clientY < mid) to = Math.min(to, i);
      if (i > from && e.clientY > mid) to = Math.max(to, i);
    });
    if (to !== from) onChange(moveItem(order, from, to));
  };

  return (
    <ol className={`order-list ${q.itemCards ? 'with-cards' : ''}`} aria-label="Reihenfolge, stärkste zuerst">
      {order.map((item, i) => {
        const right = disabled && item === q.items[i];
        const cards = cardsOf(item);
        return (
          <li
            key={item}
            ref={(el) => {
              rows.current[i] = el;
            }}
            className={`${disabled ? (right ? 'is-right' : 'is-wrong') : ''} ${dragging === item ? 'is-dragging' : ''}`}
          >
            {!disabled && (
              <span
                className="order-grip"
                aria-hidden="true"
                title="Ziehen zum Verschieben"
                onPointerDown={(e) => {
                  e.preventDefault();
                  (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                  setDragging(item);
                }}
                onPointerMove={onPointerMove}
                onPointerUp={() => setDragging(null)}
                onPointerCancel={() => setDragging(null)}
              >
                ⠿
              </span>
            )}
            <span className="order-rank">{i + 1}.</span>
            <span className="order-text">
              {item}
              {cards && (
                <span className="card-row small" aria-label={`${item}: Karten`}>
                  {cards.map((c) => (
                    <PlayingCard key={c} card={c} width={40} fourColor={fourColor} indexStyle={indexStyle} />
                  ))}
                </span>
              )}
            </span>
            <button
              type="button"
              className="btn key"
              disabled={disabled || i === 0}
              onClick={() => onChange(moveItem(order, i, i - 1))}
              aria-label={`${item} nach oben`}
            >
              ↑
            </button>
            <button
              type="button"
              className="btn key"
              disabled={disabled || i === order.length - 1}
              onClick={() => onChange(moveItem(order, i, i + 1))}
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
