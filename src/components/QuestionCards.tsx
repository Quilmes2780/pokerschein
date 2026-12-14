import type { QuestionCards as Cards } from '../data/types';
import { PlayingCard } from './PlayingCard';
import { useSettings } from '../state/settings';

/** Kartenanzeige einer Frage: Board, eigene Hand, Gegnerhände („Spieler 1", „Spieler 2" …). */
export function QuestionCards({ cards, animateKey }: { cards: Cards; animateKey: string }) {
  const { fourColor, indexStyle, animations } = useSettings();
  const props = { fourColor, indexStyle };
  let n = 0;
  const delay = () => (animations ? n++ * 60 : null);

  return (
    <div className="q-cards" key={animateKey}>
      {cards.board && cards.board.length > 0 && (
        <div className="q-cards-group board-group">
          <span className="q-cards-label">Board</span>
          <div className="card-row">
            {cards.board.map((c, i) => (
              <PlayingCard key={i} card={c} width={72} {...props} animateDelay={delay()} />
            ))}
          </div>
        </div>
      )}
      <div className="q-cards-hands">
        {cards.hero && (
          <div className="q-cards-group">
            <span className="q-cards-label">Deine Hand</span>
            <div className="card-row">
              {cards.hero.map((c, i) => (
                <PlayingCard key={i} card={c} width={72} {...props} animateDelay={delay()} />
              ))}
            </div>
          </div>
        )}
        {cards.villain?.map((hand, p) => (
          <div className="q-cards-group" key={p}>
            <span className="q-cards-label">
              {cards.hero ? (cards.villain!.length === 1 ? 'Gegner' : `Gegner ${p + 1}`) : `Spieler ${p + 1}`}
            </span>
            <div className="card-row">
              {hand.map((c, i) => (
                <PlayingCard key={i} card={c} width={72} {...props} animateDelay={delay()} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
