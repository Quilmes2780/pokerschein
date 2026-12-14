import type { TableSpec } from '../data/types';

/**
 * Tischgrafik (SVG): Sitze im Uhrzeigersinn, Sitz 1 unten Mitte. Hervorgehobener Sitz in Gold –
 * bei Positionsfragen (ask = "position") mit „?" statt Nummer, damit die Grafik nichts verrät.
 * Aktion und Stack stehen wie Chips vor dem Spieler auf dem Filz (dunkles Schild für guten Kontrast),
 * der Dealer-Button liegt auf der Bande zwischen Button-Sitz und nächstem Sitz.
 */
const W = 520;
const H = 320;
const CX = W / 2;
const CY = H / 2;

/** Grobe Textbreite für das Schild (Inter 12px, halbfett). */
const textWidth = (s: string) => s.length * 6.9;

export function PokerTable({ table }: { table: TableSpec }) {
  const { seats, button, hero, stacks, actions, pot, ask } = table;
  const angle = (seat: number) => Math.PI / 2 + ((seat - 1) * 2 * Math.PI) / seats; // y nach unten → im Uhrzeigersinn
  const pos = (seat: number, rx: number, ry: number) => {
    const a = angle(seat);
    return { x: CX + rx * Math.cos(a), y: CY + ry * Math.sin(a) };
  };
  const label =
    `Pokertisch mit ${seats} Sitzen. Button auf Sitz ${button}.` +
    (hero ? ` Markiert ist Sitz ${hero}.` : '') +
    (pot !== undefined ? ` Pot ${pot.toLocaleString('de-DE')}.` : '') +
    (actions?.length ? ` Aktionen: ${actions.map((a) => `Sitz ${a.seat} ${a.text}`).join(', ')}.` : '') +
    (stacks ? ` Stacks: ${Object.entries(stacks).map(([s, v]) => `Sitz ${s} ${v.toLocaleString('de-DE')}`).join(', ')}.` : '');

  // Bei vielen Sitzen rücken die Schilder etwas weiter nach innen, damit sie sich nicht berühren
  const inner = seats >= 9 ? { rx: 150, ry: 80 } : { rx: 156, ry: 84 };
  const d = pos(button + 0.5, 186, 104);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="poker-table" role="img" aria-label={label}>
      <title>{label}</title>
      <ellipse cx={CX} cy={CY} rx={212} ry={124} fill="#5a3b22" />
      <ellipse cx={CX} cy={CY} rx={200} ry={112} fill="#1f6b43" stroke="#174f32" strokeWidth={3} />
      {pot !== undefined && (
        <g>
          <rect x={CX - 52} y={CY - 15} width={104} height={28} rx={14} fill="rgba(0,0,0,0.35)" />
          <text x={CX} y={CY + 5} textAnchor="middle" className="pt-pot">
            Pot {pot.toLocaleString('de-DE')}
          </text>
        </g>
      )}
      <g aria-hidden="true">
        <circle cx={d.x} cy={d.y} r={11} fill="#fff" stroke="#111" strokeWidth={2} />
        <text x={d.x} y={d.y + 5} textAnchor="middle" className="pt-dealer">
          D
        </text>
      </g>
      {Array.from({ length: seats }, (_, i) => i + 1).map((seat) => {
        const p = pos(seat, 222, 136);
        const isHero = seat === hero;
        const stack = stacks?.[String(seat)];
        const action = actions?.find((a) => a.seat === seat)?.text;
        const lines = [action, stack !== undefined ? (stack === 0 ? 'keine Chips' : stack.toLocaleString('de-DE')) : undefined].filter(
          (x): x is string => x !== undefined,
        );
        const c = pos(seat, inner.rx, inner.ry);
        const w = Math.max(...lines.map(textWidth), 0) + 12;
        const h = lines.length * 15 + 5;
        return (
          <g key={seat}>
            <circle
              cx={p.x}
              cy={p.y}
              r={20}
              fill={isHero ? '#e3b23c' : '#f3efe3'}
              stroke={isHero ? '#7a5a10' : '#444'}
              strokeWidth={isHero ? 4 : 2}
            />
            <text x={p.x} y={p.y + 6} textAnchor="middle" className="pt-seat">
              {isHero && ask === 'position' ? '?' : seat}
            </text>
            {lines.length > 0 && (
              <g>
                <rect x={c.x - w / 2} y={c.y - h / 2} width={w} height={h} rx={6} fill="rgba(0,0,0,0.55)" />
                {lines.map((t, i) => (
                  <text
                    key={i}
                    x={c.x}
                    y={c.y - h / 2 + 15 + i * 15}
                    textAnchor="middle"
                    className={i === 0 && action ? 'pt-action' : 'pt-small'}
                  >
                    {t}
                  </text>
                ))}
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}
