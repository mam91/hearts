function Seat({ player, seatIndex, isCurrentTurn, canJoin, onJoin, isMe }) {
  if (!player && canJoin) {
    return (
      <button className="seat empty" onClick={onJoin}>
        <div className="seat-content">
          <span className="seat-icon">+</span>
          <span className="seat-label">Click to sit</span>
        </div>
      </button>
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
    <div className={`seat occupied ${isCurrentTurn ? 'current-turn' : ''} ${isMe ? 'is-me' : ''}`}>
      <div className="seat-content">
        <div className="player-avatar">
          {player.name.charAt(0).toUpperCase()}
        </div>
        <span className="player-name">{player.name}</span>
        {isMe && <span className="you-badge">You</span>}
        {isCurrentTurn && <span className="turn-indicator">Playing...</span>}
        <div className="player-stats">
          <span className="tricks">{player.tricksWonCount} tricks</span>
          <span className="round-score">+{player.score}</span>
        </div>
      </div>
      {!player.connected && <div className="disconnected-badge">Disconnected</div>}
    </div>
  )
}

export default Seat

