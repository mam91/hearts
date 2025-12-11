import Seat from './Seat'
import Hand from './Hand'
import GameBoard from './GameBoard'

function GameTable({ gameState, playerName, onJoinSeat, onAddBot, onCardClick, selectedCards }) {
  const { players, phase, mySeatIndex, currentPlayerIndex } = gameState

  // Seat positions for 3 players: current player at bottom, others at top-left and top-right
  const seatPositions = ['bottom', 'top-left', 'top-right']

  // Reorder seats so current player is always at bottom
  const getDisplayIndex = (seatIndex) => {
    if (mySeatIndex === undefined) return seatIndex
    return (seatIndex - mySeatIndex + 3) % 3
  }

  const getPositionClass = (seatIndex) => {
    const displayIndex = getDisplayIndex(seatIndex)
    return seatPositions[displayIndex]
  }

  const isWaitingPhase = phase === 'waiting'
  const hasJoined = mySeatIndex !== undefined

  return (
    <div className="game-table">
      <div className="table-surface">
        {/* Seats around the table */}
        {players.map((player, index) => (
          <div key={index} className={`seat-container ${getPositionClass(index)}`}>
            <Seat
              player={player}
              seatIndex={index}
              isCurrentTurn={currentPlayerIndex === index}
              canJoin={isWaitingPhase && !player}
              onJoin={() => onJoinSeat(index)}
              onAddBot={() => onAddBot(index)}
              isMe={index === mySeatIndex}
              hasJoined={hasJoined}
            />
            {player && index !== mySeatIndex && player.handCount > 0 && (
              <div className="opponent-hand">
                <div className="card-stack">
                  <div className="card-back" />
                  <div className="card-back" />
                  <div className="card-back" />
                </div>
                <span className="card-count">{player.handCount} cards</span>
              </div>
            )}
          </div>
        ))}

        {/* Central play area */}
        <GameBoard 
          currentTrick={gameState.currentTrick}
          lastTrick={gameState.lastTrick}
          lastTrickWinner={gameState.lastTrickWinner}
          phase={phase}
          players={players}
          mySeatIndex={mySeatIndex}
        />
      </div>

      {/* Player's hand at the bottom */}
      {hasJoined && gameState.myHand && (
        <Hand
          cards={gameState.myHand}
          onCardClick={onCardClick}
          selectedCards={selectedCards}
          isMyTurn={currentPlayerIndex === mySeatIndex}
          phase={phase}
          canPlay={phase === 'playing' && currentPlayerIndex === mySeatIndex}
          canSelect={phase === 'passing' && !gameState.myPassedCards}
        />
      )}
    </div>
  )
}

export default GameTable

