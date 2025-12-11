import Card from './Card'

function GameBoard({ currentTrick, lastTrick, lastTrickWinner, phase, players, mySeatIndex }) {
  const trick = phase === 'trick_end' ? lastTrick : currentTrick

  // Position cards around the center based on who played them
  // My card at bottom, opponents at top-left and top-right
  const getCardPosition = (playerIndex) => {
    if (mySeatIndex === undefined) {
      const positions = ['bottom', 'top-left', 'top-right']
      return positions[playerIndex]
    }
    
    const relativeIndex = (playerIndex - mySeatIndex + 3) % 3
    const positions = ['bottom', 'top-left', 'top-right']
    return positions[relativeIndex]
  }

  return (
    <div className="game-board">
      {phase === 'waiting' && (
        <div className="board-message">
          <h2>Waiting for players...</h2>
          <p>{players.filter(p => p).length}/3 players joined</p>
        </div>
      )}

      {phase === 'dealing' && (
        <div className="board-message">
          <h2>Dealing cards...</h2>
        </div>
      )}

      {phase === 'passing' && (
        <div className="board-message">
          <h2>Passing Phase</h2>
          <p>Select 3 cards to pass</p>
        </div>
      )}

      {(phase === 'playing' || phase === 'trick_end') && (
        <div className="trick-area">
          {trick && trick.map((play, index) => (
            <div 
              key={index} 
              className={`played-card ${getCardPosition(play.playerIndex)}`}
            >
              <Card card={play.card} small />
              <span className="player-label">
                {players[play.playerIndex]?.name}
              </span>
            </div>
          ))}
        </div>
      )}

      {phase === 'trick_end' && lastTrickWinner !== null && (
        <div className="trick-winner">
          {players[lastTrickWinner]?.name} wins the trick!
        </div>
      )}

      {phase === 'round_end' && (
        <div className="board-message">
          <h2>Round Complete!</h2>
        </div>
      )}

      {phase === 'game_over' && (
        <div className="board-message game-over">
          <h2>Game Over!</h2>
        </div>
      )}
    </div>
  )
}

export default GameBoard

