import type { Suit } from '../engine/cards';

/**
 * Farbsymbole als SVG-Pfade in einer 100×100-Box.
 * Bewusst keine Unicode-Zeichen: ♥/♦ werden auf manchen Systemen als Emoji dargestellt.
 */
export function SuitShape({ suit }: { suit: Suit }) {
  switch (suit) {
    case 'h':
      return (
        <path d="M50 92 C22 68 0 50 0 29 C0 12 12 1 27 1 C38 1 46 8 50 18 C54 8 62 1 73 1 C88 1 100 12 100 29 C100 50 78 68 50 92 Z" />
      );
    case 'd':
      return <path d="M50 0 L86 50 L50 100 L14 50 Z" />;
    case 's':
      return (
        <path d="M50 0 C78 24 100 42 100 61 C100 76 89 86 75 86 C65 86 57 81 53 73 C54 85 59 93 67 100 L33 100 C41 93 46 85 47 73 C43 81 35 86 25 86 C11 86 0 76 0 61 C0 42 22 24 50 0 Z" />
      );
    case 'c':
      return (
        <g>
          <circle cx="50" cy="25" r="23" />
          <circle cx="24" cy="60" r="23" />
          <circle cx="76" cy="60" r="23" />
          <path d="M45 52 L55 52 C55 76 59 90 68 100 L32 100 C41 90 45 76 45 52 Z" />
        </g>
      );
  }
}

/** Platziert ein Farbsymbol mit Mittelpunkt (cx, cy) und Kantenlänge size; optional um 180° gedreht. */
export function Pip({
  suit,
  cx,
  cy,
  size,
  inverted = false,
}: {
  suit: Suit;
  cx: number;
  cy: number;
  size: number;
  inverted?: boolean;
}) {
  const s = size / 100;
  const rot = inverted ? ` rotate(180 50 50)` : '';
  return (
    <g transform={`translate(${cx - size / 2} ${cy - size / 2}) scale(${s})${rot}`}>
      <SuitShape suit={suit} />
    </g>
  );
}
