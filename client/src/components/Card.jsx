function Card({ card, onClick, selected, style, clickable, small }) {
  const suitSymbols = {
    hearts: '♥',
    diamonds: '♦',
    clubs: '♣',
    spades: '♠'
  }

  const suitColors = {
    hearts: 'red',
    diamonds: 'red',
    clubs: 'black',
    spades: 'black'
  }

  return (
    <div
      className={`card ${suitColors[card.suit]} ${selected ? 'selected' : ''} ${clickable ? 'clickable' : ''} ${small ? 'small' : ''}`}
      onClick={clickable ? onClick : undefined}
      style={style}
    >
      <div className="card-corner top-left">
        <span className="rank">{card.rank}</span>
        <span className="suit">{suitSymbols[card.suit]}</span>
      </div>
      <div className="card-center">
        <span className="suit-large">{suitSymbols[card.suit]}</span>
      </div>
      <div className="card-corner bottom-right">
        <span className="rank">{card.rank}</span>
        <span className="suit">{suitSymbols[card.suit]}</span>
      </div>
    </div>
  )
}

export default Card

