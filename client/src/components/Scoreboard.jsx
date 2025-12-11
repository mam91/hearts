function Scoreboard({ players }) {
  const sortedPlayers = [...players]
    .filter(p => p)
    .sort((a, b) => a.totalScore - b.totalScore)

  return (
    <div className="scoreboard">
      <h2>Scores</h2>
      <div className="score-list">
        {sortedPlayers.map((player, index) => (
          <div key={player.id} className={`score-row ${index === 0 ? 'leader' : ''}`}>
            <span className="rank">#{index + 1}</span>
            <span className="name">{player.name}</span>
            <span className="score">
              {player.totalScore}
              {player.score > 0 && (
                <span className="round-addition"> (+{player.score})</span>
              )}
            </span>
          </div>
        ))}
        {sortedPlayers.length === 0 && (
          <div className="no-players">No players yet</div>
        )}
      </div>
    </div>
  )
}

export default Scoreboard

