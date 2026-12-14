import type { ReactNode } from 'react';
import { MASCOT, type MascotMood } from '../assets';

/** Der „Fahrlehrer-Croupier" (Konzept 6.1) mit Sprechblase. */
export function Mascot({ mood = 'neutral', children }: { mood?: MascotMood; children: ReactNode }) {
  return (
    <div className={`mascot mascot-${mood}`}>
      <img src={MASCOT[mood]} alt="" className="mascot-img" width={96} height={127} />
      <div className="mascot-bubble" role="note" aria-label="Kommentar des Fahrlehrer-Croupiers">
        {children}
      </div>
    </div>
  );
}
