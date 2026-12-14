import type { CSSProperties } from 'react';
import { type Card, type Rank, type Suit, RANK_LABELS_DE, cardNameDe, parseCard } from '../engine/cards';
import { Pip } from './SuitIcon';
import { pipLayout } from './pipLayout';
import { asset } from '../assets';

/**
 * Spielkarte als SVG – Karten werden immer im Code gerendert, nie als Bild (Konzept, Abschnitt 0).
 */

export type IndexStyle = 'international' | 'deutsch';

const INTL_LABELS: Record<Rank, string> = {
  2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9',
  10: '10', 11: 'J', 12: 'Q', 13: 'K', 14: 'A',
};

const TWO_COLOR: Record<Suit, string> = { s: '#111', c: '#111', h: '#c8102e', d: '#c8102e' };
/** Vierfarbiges Deck: Karo blau, Kreuz grün (hilft bei Flush-Fragen). */
const FOUR_COLOR: Record<Suit, string> = { s: '#111', c: '#16803c', h: '#c8102e', d: '#1f5fbf' };

export function suitColor(suit: Suit, fourColor: boolean): string {
  return (fourColor ? FOUR_COLOR : TWO_COLOR)[suit];
}

export interface PlayingCardProps {
  card?: Card | string;
  /** Breite in Pixeln; Höhe ergibt sich aus dem Format 5:7. */
  width?: number;
  fourColor?: boolean;
  indexStyle?: IndexStyle;
  faceDown?: boolean;
  /** Karte hervorheben (z. B. Teil der gewerteten fünf Karten). */
  highlighted?: boolean;
  /** Karte abschwächen (z. B. nicht gewertet). */
  dimmed?: boolean;
  selected?: boolean;
  /** Einflug-Animation beim Aufdecken; Verzögerung in ms. Wird bei „reduzierter Bewegung" ignoriert. */
  animateDelay?: number | null;
  onClick?: () => void;
  className?: string;
}

const W = 200;
const H = 280;

export function PlayingCard({
  card,
  width = 80,
  fourColor = false,
  indexStyle = 'international',
  faceDown = false,
  highlighted = false,
  dimmed = false,
  selected = false,
  animateDelay = null,
  onClick,
  className = '',
}: PlayingCardProps) {
  const c = typeof card === 'string' ? parseCard(card) : card;
  const height = (width * H) / W;
  const classes = ['playing-card', className];
  if (highlighted) classes.push('is-highlighted');
  if (dimmed) classes.push('is-dimmed');
  if (selected) classes.push('is-selected');
  if (onClick) classes.push('is-clickable');
  if (animateDelay !== null) classes.push('deal-in');
  const style: CSSProperties | undefined =
    animateDelay !== null ? { animationDelay: `${animateDelay}ms` } : undefined;

  const label = faceDown || !c ? 'Verdeckte Karte' : cardNameDe(c);

  const svg = (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={width}
      height={height}
      role="img"
      aria-label={label}
      className={classes.join(' ')}
      style={style}
    >
      <title>{label}</title>
      {faceDown || !c ? <CardBack /> : <CardFace card={c} fourColor={fourColor} indexStyle={indexStyle} />}
    </svg>
  );

  if (!onClick) return svg;
  return (
    <button type="button" className="card-button" onClick={onClick} aria-pressed={selected} aria-label={label}>
      {svg}
    </button>
  );
}

function CardFace({ card, fourColor, indexStyle }: { card: Card; fourColor: boolean; indexStyle: IndexStyle }) {
  const color = suitColor(card.suit, fourColor);
  const label = (indexStyle === 'deutsch' ? RANK_LABELS_DE : INTL_LABELS)[card.rank];
  const isFace = card.rank >= 11 && card.rank <= 13;
  const isAce = card.rank === 14;

  const corner = (
    <g>
      <text
        x={26}
        y={46}
        textAnchor="middle"
        fontSize={label.length > 1 ? 38 : 44}
        fontWeight={700}
        fontFamily="'Inter', 'Segoe UI', Arial, sans-serif"
        letterSpacing={label.length > 1 ? -3 : 0}
        fill={color}
      >
        {label}
      </text>
      <g fill={color}>
        <Pip suit={card.suit} cx={26} cy={70} size={26} />
      </g>
    </g>
  );

  return (
    <g>
      <rect x={1.5} y={1.5} width={W - 3} height={H - 3} rx={14} fill="#fff" stroke="#9a9a9a" strokeWidth={3} />
      {corner}
      <g transform={`rotate(180 ${W / 2} ${H / 2})`}>{corner}</g>
      <g fill={color}>
        {isAce && <Pip suit={card.suit} cx={100} cy={140} size={92} />}
        {!isAce && !isFace && pipLayout(card.rank).map((p, i) => (
          <Pip key={i} suit={card.suit} cx={p.x} cy={p.y} size={card.rank >= 9 ? 36 : 40} inverted={p.inverted} />
        ))}
      </g>
      {isFace && <FaceCardCenter label={label} suit={card.suit} color={color} />}
    </g>
  );
}

/** Bildkarten schlicht: Rahmen, großer Buchstabe, Farbsymbol – keine Figurengrafik. */
function FaceCardCenter({ label, suit, color }: { label: string; suit: Suit; color: string }) {
  return (
    <g>
      <rect x={46} y={40} width={108} height={200} rx={8} fill="none" stroke={color} strokeWidth={3} opacity={0.55} />
      <rect x={52} y={46} width={96} height={188} rx={6} fill={color} opacity={0.06} />
      <text
        x={100}
        y={150}
        textAnchor="middle"
        fontSize={92}
        fontWeight={700}
        fontFamily="Georgia, 'Times New Roman', serif"
        fill={color}
      >
        {label}
      </text>
      <g fill={color}>
        <Pip suit={suit} cx={100} cy={196} size={38} />
        <Pip suit={suit} cx={100} cy={64} size={24} inverted />
      </g>
    </g>
  );
}

/** Platzhalter-Rückseite (wird in Phase 5 ggf. durch das Higgsfield-Motiv ergänzt). */
function CardBack() {
  return (
    <g>
      <defs>
        <clipPath id="card-back-clip">
          <rect x={14} y={14} width={W - 28} height={H - 28} rx={8} />
        </clipPath>
      </defs>
      <rect x={1.5} y={1.5} width={W - 3} height={H - 3} rx={14} fill="#fff" stroke="#9a9a9a" strokeWidth={3} />
      {/* Fallback-Farbe, falls das Bild (Higgsfield, ohne Text) nicht lädt */}
      <rect x={14} y={14} width={W - 28} height={H - 28} rx={8} fill="#6d1a2a" />
      <image
        href={asset('cardback.webp')}
        x={14}
        y={14}
        width={W - 28}
        height={H - 28}
        preserveAspectRatio="xMidYMid slice"
        clipPath="url(#card-back-clip)"
      />
      <rect x={14} y={14} width={W - 28} height={H - 28} rx={8} fill="none" stroke="#c9a54a" strokeWidth={3} />
    </g>
  );
}
