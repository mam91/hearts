import Card from './Card'

function Hand({ cards, onCardClick, selectedCards, isMyTurn, phase, canPlay, canSelect }) {
  return (
    <div className={`hand ${isMyTurn ? 'my-turn' : ''}`}>
      <div className="hand-cards">
        {cards.map((card, index) => (
          <Card
            key={card.id}
            card={card}
            onClick={() => onCardClick(card.id)}
            selected={selectedCards.includes(card.id)}
            style={{ '--card-index': index, '--total-cards': cards.length }}
            clickable={canPlay || canSelect}
          />
        ))}
      </div>
      {isMyTurn && phase === 'playing' && (
        <div className="turn-prompt">Your turn - click a card to play</div>
      )}
    </div>
  )
}

export default Hand

