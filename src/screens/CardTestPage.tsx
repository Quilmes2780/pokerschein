import { useMemo, useState } from 'react';
import { type Card, cardIndex, cardsToString, createRng, fullDeck, shuffledDeck } from '../engine/cards';
import { describeHand, determineWinners, handClassNameDe } from '../engine/evaluator';
import { type IndexStyle, PlayingCard } from '../components/PlayingCard';
import { navigate } from '../router';

/**
 * Testseite Phase 1: zufälliges Board mit zwei Händen, Gewinner und gewertete fünf Karten.
 */

interface Deal {
  seed: number;
  board: Card[];
  hands: Card[][];
}

function dealFromSeed(seed: number): Deal {
  const deck = shuffledDeck(createRng(seed));
  return { seed, hands: [deck.slice(0, 2), deck.slice(2, 4)], board: deck.slice(4, 9) };
}

const randomSeed = () => Math.floor(Math.random() * 1_000_000_000);

export function CardTestPage() {
  const [deal, setDeal] = useState<Deal>(() => dealFromSeed(randomSeed()));
  const [revealed, setRevealed] = useState(false);
  const [fourColor, setFourColor] = useState(false);
  const [indexStyle, setIndexStyle] = useState<IndexStyle>('international');
  const [animate, setAnimate] = useState(true);
  const [showDeck, setShowDeck] = useState(false);
  const [dealCount, setDealCount] = useState(0);

  const result = useMemo(() => determineWinners(deal.board, deal.hands), [deal]);
  const isSplit = result.winners.length > 1;

  const newDeal = () => {
    setDeal(dealFromSeed(randomSeed()));
    setRevealed(false);
    setDealCount((n) => n + 1);
  };

  const cardProps = { fourColor, indexStyle };
  const anim = (i: number) => (animate ? i * 70 : null);

  /** Ist die Karte Teil der gewerteten Hand des Spielers? (für die Hervorhebung) */
  const usedBy = (card: Card, player: number) =>
    result.players[player].hand.cards.some((c) => cardIndex(c) === cardIndex(card));

  return (
    <div className="page">
      <header className="page-header">
        <button type="button" className="link-btn" onClick={() => navigate('/')}>
          ← Start
        </button>
        <h1>Der Pokerschein</h1>
        <p className="subtitle">Phase 1 · Kartentest: Wer gewinnt?</p>
      </header>

      <section className="sheet">
        <div className="controls">
          <button type="button" className="btn primary" onClick={newDeal}>
            Neue Hand geben
          </button>
          <button type="button" className="btn" onClick={() => setRevealed((r) => !r)}>
            {revealed ? 'Auflösung verbergen' : 'Auflösen'}
          </button>
          <label>
            <input type="checkbox" checked={fourColor} onChange={(e) => setFourColor(e.target.checked)} /> Vierfarbiges
            Deck
          </label>
          <label>
            <input
              type="checkbox"
              checked={indexStyle === 'deutsch'}
              onChange={(e) => setIndexStyle(e.target.checked ? 'deutsch' : 'international')}
            />{' '}
            Deutsche Eckzeichen (B, D, K)
          </label>
          <label>
            <input type="checkbox" checked={animate} onChange={(e) => setAnimate(e.target.checked)} /> Animation
          </label>
          <span className="seed">Seed {deal.seed}</span>
        </div>

        <div className="table-area" key={`${deal.seed}-${dealCount}`}>
          <div className="board">
            <h2>Board</h2>
            <div className="card-row">
              {deal.board.map((c, i) => (
                <PlayingCard
                  key={i}
                  card={c}
                  width={84}
                  {...cardProps}
                  animateDelay={anim(i + 4)}
                  dimmed={revealed && !result.winners.some((w) => usedBy(c, w))}
                />
              ))}
            </div>
          </div>

          <div className="players">
            {deal.hands.map((hand, p) => {
              const r = result.players[p].hand;
              const won = result.winners.includes(p);
              return (
                <div key={p} className={`player ${revealed && won ? 'is-winner' : ''}`}>
                  <h2>Spieler {p + 1}</h2>
                  <div className="card-row">
                    {hand.map((c, i) => (
                      <PlayingCard
                        key={i}
                        card={c}
                        width={84}
                        {...cardProps}
                        animateDelay={anim(p * 2 + i)}
                        dimmed={revealed && !usedBy(c, p)}
                      />
                    ))}
                  </div>
                  {revealed && (
                    <div className="result">
                      <p className="hand-name">
                        {describeHand(r)} <span className="hand-class">({handClassNameDe(r)})</span>
                      </p>
                      <p className="label">Gewertete fünf Karten:</p>
                      <div className="card-row small">
                        {r.cards.map((c, i) => (
                          <PlayingCard key={i} card={c} width={52} {...cardProps} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {revealed && (
          <div className={`verdict ${isSplit ? 'split' : ''}`} role="status">
            {isSplit
              ? `Split-Pot: Beide haben ${describeHand(result.players[0].hand)}.`
              : `Spieler ${result.winners[0] + 1} gewinnt mit ${describeHand(result.players[result.winners[0]].hand)}.`}
            <span className="notation">
              Board {cardsToString(deal.board)} · S1 {cardsToString(deal.hands[0])} · S2{' '}
              {cardsToString(deal.hands[1])}
            </span>
          </div>
        )}
      </section>

      <section className="sheet">
        <button type="button" className="btn" onClick={() => setShowDeck((s) => !s)}>
          {showDeck ? 'Deck ausblenden' : 'Alle 52 Karten anzeigen'}
        </button>
        {showDeck && (
          <div className="deck-grid">
            {(['s', 'h', 'd', 'c'] as const).map((suit) => (
              <div key={suit} className="card-row">
                {fullDeck()
                  .filter((c) => c.suit === suit)
                  .map((c) => (
                    <PlayingCard key={cardIndex(c)} card={c} width={64} {...cardProps} />
                  ))}
              </div>
            ))}
            <div className="card-row">
              <PlayingCard faceDown width={64} />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
