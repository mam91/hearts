import { useState, useEffect, useCallback } from 'react'
import { io } from 'socket.io-client'
import GameTable from './components/GameTable'
import Scoreboard from './components/Scoreboard'

// In production, connect to same host; in dev, connect to localhost:3001
const SOCKET_URL = import.meta.env.PROD ? undefined : 'http://localhost:3001'
const socket = io(SOCKET_URL)

function App() {
  const [gameState, setGameState] = useState(null)
  const [playerName, setPlayerName] = useState('')
  const [nameInput, setNameInput] = useState('')
  const [selectedCards, setSelectedCards] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    socket.on('connect', () => {
      console.log('Connected to server')
      socket.emit('get-state')
    })

    socket.on('game-state', (state) => {
      console.log('Game state:', state)
      setGameState(state)
      setError(null)
      
      // Clear selected cards when phase changes or new round
      if (state.phase !== 'passing') {
        setSelectedCards([])
      }
    })

    socket.on('error', ({ message }) => {
      setError(message)
      setTimeout(() => setError(null), 3000)
    })

    socket.on('game-reset', () => {
      setGameState(null)
      setPlayerName('')
      setSelectedCards([])
      socket.emit('get-state')
    })

    return () => {
      socket.off('connect')
      socket.off('game-state')
      socket.off('error')
      socket.off('game-reset')
    }
  }, [])

  const handleJoinSeat = useCallback((seatIndex) => {
    if (!playerName) {
      setError('Please enter your name first')
      return
    }
    socket.emit('join-seat', { playerName, seatIndex })
  }, [playerName])

  const handleAddBot = useCallback((seatIndex) => {
    socket.emit('add-bot', { seatIndex })
  }, [])

  const handleSetName = useCallback((e) => {
    e.preventDefault()
    if (nameInput.trim()) {
      setPlayerName(nameInput.trim())
    }
  }, [nameInput])

  const handleCardClick = useCallback((cardId) => {
    if (!gameState) return

    // Handle passing phase
    if (gameState.phase === 'passing' && !gameState.myPassedCards) {
      setSelectedCards(prev => {
        if (prev.includes(cardId)) {
          return prev.filter(id => id !== cardId)
        }
        if (prev.length < 3) {
          return [...prev, cardId]
        }
        return prev
      })
      return
    }

    // Handle playing phase
    if (gameState.phase === 'playing' && gameState.currentPlayerIndex === gameState.mySeatIndex) {
      socket.emit('play-card', { cardId })
    }
  }, [gameState])

  const handlePassCards = useCallback(() => {
    if (selectedCards.length === 3) {
      socket.emit('pass-cards', { cardIds: selectedCards })
      setSelectedCards([])
    }
  }, [selectedCards])

  const handleNextRound = useCallback(() => {
    socket.emit('next-round')
  }, [])

  const handleNewGame = useCallback(() => {
    socket.emit('new-game')
  }, [])

  // Name entry screen
  if (!playerName) {
    return (
      <div className="name-entry">
        <div className="name-entry-card">
          <h1>Hearts</h1>
          <p className="subtitle">3-Player Card Game</p>
          <form onSubmit={handleSetName}>
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Enter your name"
              maxLength={15}
              autoFocus
            />
            <button type="submit">Enter Game</button>
          </form>
        </div>
      </div>
    )
  }

  if (!gameState) {
    return <div className="loading">Connecting to game server...</div>
  }

  return (
    <div className="app">
      <header className="header">
        <h1>Hearts</h1>
        <div className="player-info">
          Playing as: <strong>{playerName}</strong>
        </div>
      </header>

      {error && <div className="error-toast">{error}</div>}

      <main className="main">
        <GameTable
          gameState={gameState}
          playerName={playerName}
          onJoinSeat={handleJoinSeat}
          onAddBot={handleAddBot}
          onCardClick={handleCardClick}
          selectedCards={selectedCards}
        />

        <div className="sidebar">
          <Scoreboard players={gameState.players} />
          
          <div className="game-info">
            <div className="info-item">
              <span className="label">Round</span>
              <span className="value">{gameState.roundNumber || '-'}</span>
            </div>
            <div className="info-item">
              <span className="label">Phase</span>
              <span className="value">{gameState.phase}</span>
            </div>
            {gameState.phase === 'passing' && (
              <div className="info-item">
                <span className="label">Pass Direction</span>
                <span className="value">{gameState.passDirection}</span>
              </div>
            )}
            <div className="info-item">
              <span className="label">Hearts Broken</span>
              <span className="value">{gameState.heartsBroken ? 'Yes' : 'No'}</span>
            </div>
          </div>

          {gameState.phase === 'passing' && !gameState.myPassedCards && gameState.mySeatIndex !== undefined && (
            <div className="action-panel">
              <p>Select 3 cards to pass {gameState.passDirection}</p>
              <p className="selected-count">{selectedCards.length}/3 selected</p>
              <button 
                onClick={handlePassCards}
                disabled={selectedCards.length !== 3}
                className="action-button"
              >
                Pass Cards
              </button>
            </div>
          )}

          {gameState.phase === 'passing' && gameState.myPassedCards && (
            <div className="action-panel waiting">
              <p>Waiting for other players to pass...</p>
            </div>
          )}

          {gameState.phase === 'round_end' && (
            <div className="action-panel">
              <h3>Round Complete!</h3>
              <button onClick={handleNextRound} className="action-button">
                Next Round
              </button>
            </div>
          )}

          {gameState.phase === 'game_over' && (
            <div className="action-panel game-over">
              <h3>Game Over!</h3>
              <p>Winner: {gameState.players.reduce((min, p) => 
                !min || (p && p.totalScore < min.totalScore) ? p : min, null)?.name}</p>
              <button onClick={handleNewGame} className="action-button">
                New Game
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}

export default App

