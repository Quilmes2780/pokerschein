import type { TableSpec } from '../data/types';

/**
 * Tischgrafik (SVG): Sitze im Uhrzeigersinn, Sitz 1 unten Mitte. Button als „D"-Scheibe,
 * hervorgehobener Sitz in Gold. Vereinfachte Version – Stacks/Aktionen werden als Text gezeigt.
 */
const W = 440;
const H = 280;
const CX = W / 2;
const CY = H / 2;

export function PokerTable({ table }: { table: TableSpec }) {
  const { seats, button, hero, stacks, actions, pot } = table;
  const pos = (seat: number, rx: number, ry: number) => {
    const a = Math.PI / 2 + ((seat - 1) * 2 * Math.PI) / seats; // y nach unten → wachsender Winkel = im Uhrzeigersinn
    return { x: CX + rx * Math.cos(a), y: CY + ry * Math.sin(a) };
  };
  const label =
    `Pokertisch mit ${seats} Sitzen. Button auf Sitz ${button}.` + (hero ? ` Markiert ist Sitz ${hero}.` : '');

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="poker-table" role="img" aria-label={label}>
      <title>{label}</title>
      <ellipse cx={CX} cy={CY} rx={180} ry={104} fill="#5a3b22" />
      <ellipse cx={CX} cy={CY} rx={168} ry={93} fill="#1f6b43" stroke="#174f32" strokeWidth={3} />
      {pot !== undefined && (
        <text x={CX} y={CY + 6} textAnchor="middle" className="pt-pot">
          Pot {pot.toLocaleString('de-DE')}
        </text>
      )}
      {Array.from({ length: seats }, (_, i) => i + 1).map((seat) => {
        const p = pos(seat, 196, 118);
        const isHero = seat === hero;
        const stack = stacks?.[String(seat)];
        const action = actions?.find((a) => a.seat === seat)?.text;
        return (
          <g key={seat}>
            <circle cx={p.x} cy={p.y} r={20} fill={isHero ? '#e3b23c' : '#f3efe3'} stroke={isHero ? '#7a5a10' : '#444'} strokeWidth={isHero ? 4 : 2} />
            <text x={p.x} y={p.y + 6} textAnchor="middle" className="pt-seat">
              {isHero ? '?' : seat}
            </text>
            {stack !== undefined && (
              <text x={p.x} y={p.y + 36} textAnchor="middle" className="pt-small">
                {stack.toLocaleString('de-DE')}
              </text>
            )}
            {action && (
              <text x={p.x} y={p.y - 26} textAnchor="middle" className="pt-small">
                {action}
              </text>
            )}
          </g>
        );
      })}
      {(() => {
        const b = pos(button, 140, 70);
        return (
          <g aria-hidden="true">
            <circle cx={b.x} cy={b.y} r={12} fill="#fff" stroke="#111" strokeWidth={2} />
            <text x={b.x} y={b.y + 5} textAnchor="middle" className="pt-dealer">
              D
            </text>
          </g>
        );
      })()}
    </svg>
  );
}
