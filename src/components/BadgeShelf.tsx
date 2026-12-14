import { asset } from '../assets';
import type { Badge } from '../state/badges';

/** Abzeichen-Regal: verdiente farbig, offene grau mit Bedingung als Hinweis. Namen kommen aus dem Code, nie aus dem Bild. */
export function BadgeShelf({ badges, highlight = [] }: { badges: Badge[]; highlight?: string[] }) {
  return (
    <ul className="badge-shelf">
      {badges.map((b) => (
        <li
          key={b.id}
          className={`badge-item ${b.earned ? 'earned' : 'locked'} ${highlight.includes(b.id) ? 'is-new' : ''}`}
          title={`${b.title}: ${b.condition}`}
        >
          <img src={asset(b.image)} alt="" width={72} height={72} />
          <span className="badge-name">{b.title}</span>
          <span className="badge-cond">{b.earned ? (highlight.includes(b.id) ? 'Neu verdient!' : 'Verdient') : b.condition}</span>
        </li>
      ))}
    </ul>
  );
}
