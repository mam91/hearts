function Seat({ player, seatIndex, isCurrentTurn, canJoin, onJoin, onAddBot, isMe, hasJoined }) {
  if (!player && canJoin) {
    return (
      <div className="seat empty can-join">
        <div className="seat-content">
          <button className="seat-button join-button" onClick={onJoin}>
            <span className="seat-icon">+</span>
            <span className="seat-label">Sit Here</span>
          </button>
          {hasJoined && (
            <button className="seat-button bot-button" onClick={onAddBot}>
              <span className="seat-icon">🤖</span>
              <span className="seat-label">Add Bot</span>
            </button>
          )}
        </div>
      </div>
    )
  }

  if (!player) {
    return (
      <div className="seat empty unavailable">
        <div className="seat-content">
          <span className="seat-icon">○</span>
          <span className="seat-label">Empty</span>
        </div>
      </div>
    )
  }

  return (
    <div className={`seat occupied ${isCurrentTurn ? 'current-turn' : ''} ${isMe ? 'is-me' : ''} ${player.isBot ? 'is-bot' : ''}`}>
      <div className="seat-content">
        <div className="player-avatar">
          {player.isBot ? '🤖' : player.name.charAt(0).toUpperCase()}
        </div>
        <span className="player-name">{player.name}</span>
        {isMe && <span className="you-badge">You</span>}
        {player.isBot && <span className="bot-badge">Bot</span>}
        {isCurrentTurn && <span className="turn-indicator">Playing...</span>}
        <div className="player-stats">
          <span className="tricks">{player.tricksWonCount} tricks</span>
          <span className="round-score">+{player.score}</span>
        </div>
      </div>
      {!player.connected && !player.isBot && <div className="disconnected-badge">Disconnected</div>}
    </div>
  )
}

export default Seat

