import Card from './Card'

function Hand({ cards, onCardClick, selectedCards, isMyTurn, phase, canPlay, canSelect }) {
  // Calculate overlap based on number of cards to fit nicely
  // With 17 cards, we need more overlap than with fewer cards
  const cardWidth = 70
  const maxHandWidth = 800 // Maximum width for hand display
  const minOverlap = 25
  const maxOverlap = 50
  
  // Calculate optimal overlap
  const totalCardsWidth = cards.length * cardWidth
  const neededOverlap = cards.length > 1 
    ? Math.min(maxOverlap, Math.max(minOverlap, (totalCardsWidth - maxHandWidth) / (cards.length - 1) + minOverlap))
    : 0

  return (
    <div className={`hand ${isMyTurn ? 'my-turn' : ''}`}>
      <div className="hand-cards">
        {cards.map((card, index) => (
          <Card
            key={card.id}
            card={card}
            onClick={() => onCardClick(card.id)}
            selected={selectedCards.includes(card.id)}
            style={{ 
              '--card-index': index,
              marginLeft: index === 0 ? 0 : `-${neededOverlap}px`
            }}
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

