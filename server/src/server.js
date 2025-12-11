import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { gameManager } from './gameManager.js';
import { GAME_PHASES } from './game/HeartsGame.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
app.use(cors());

// Serve static files from the built client
app.use(express.static(join(__dirname, '../../client/dist')));

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.NODE_ENV === 'production' 
      ? undefined 
      : "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

function broadcastGameState(game) {
  for (const player of game.players) {
    if (player && player.connected && !player.isBot) {
      io.to(player.id).emit('game-state', game.getState(player.id));
    }
  }
}

// Process bot actions with delays to make it feel natural
function processBotActions(game, delay = 1000) {
  setTimeout(() => {
    const actions = game.getBotActions();
    
    if (actions.length === 0) return;

    // Process one action at a time with delays
    const action = actions[0];
    
    if (action.type === 'pass') {
      const result = game.botPassCards(action.seatIndex, action.cardIds);
      if (result.success) {
        console.log(`Bot at seat ${action.seatIndex} passed cards`);
        broadcastGameState(game);
        // Check for more bot actions
        processBotActions(game, 500);
      }
    } else if (action.type === 'play') {
      const result = game.botPlayCard(action.seatIndex, action.cardId);
      if (result.success) {
        console.log(`Bot at seat ${action.seatIndex} played ${action.cardId}`);
        broadcastGameState(game);
        
        // If trick complete, wait then start next trick
        if (result.trickComplete) {
          setTimeout(() => {
            if (game.phase === GAME_PHASES.TRICK_END) {
              game.startNextTrick();
              broadcastGameState(game);
              // Continue with bot actions
              processBotActions(game, 800);
            }
          }, 2000);
        } else {
          // Continue with bot actions
          processBotActions(game, 800);
        }
      }
    }
  }, delay);
}

io.on('connection', (socket) => {
  console.log('Player connected:', socket.id);

  // Send current game state on connect
  socket.on('get-state', () => {
    const game = gameManager.getOrCreateGame();
    socket.emit('game-state', game.getState(socket.id));
  });

  // Player joins a seat
  socket.on('join-seat', ({ playerName, seatIndex }) => {
    const { game, player } = gameManager.joinGame(socket.id, playerName, seatIndex);
    
    if (player) {
      console.log(`${playerName} joined seat ${seatIndex}`);
      broadcastGameState(game);
      // Check if bots need to act
      processBotActions(game, 1000);
    } else {
      socket.emit('error', { message: 'Could not join seat' });
    }
  });

  // Add a bot to a seat
  socket.on('add-bot', ({ seatIndex }) => {
    const game = gameManager.getOrCreateGame();
    const bot = game.addBot(seatIndex);
    
    if (bot) {
      console.log(`Bot added to seat ${seatIndex}`);
      broadcastGameState(game);
      // Check if bots need to act
      processBotActions(game, 1000);
    } else {
      socket.emit('error', { message: 'Could not add bot to seat' });
    }
  });

  // Player selects cards to pass
  socket.on('pass-cards', ({ cardIds }) => {
    const game = gameManager.getGameForPlayer(socket.id);
    if (!game) {
      socket.emit('error', { message: 'Not in a game' });
      return;
    }

    const result = game.selectPassCards(socket.id, cardIds);
    if (result.success) {
      broadcastGameState(game);
      // Check if bots need to act after passing
      processBotActions(game, 500);
    } else {
      socket.emit('error', { message: result.error });
    }
  });

  // Player plays a card
  socket.on('play-card', ({ cardId }) => {
    const game = gameManager.getGameForPlayer(socket.id);
    if (!game) {
      socket.emit('error', { message: 'Not in a game' });
      return;
    }

    const result = game.playCard(socket.id, cardId);
    if (result.success) {
      broadcastGameState(game);
      
      // If trick complete, wait a moment then start next trick
      if (result.trickComplete) {
        setTimeout(() => {
          if (game.phase === GAME_PHASES.TRICK_END) {
            game.startNextTrick();
            broadcastGameState(game);
            // Check if bots need to play
            processBotActions(game, 800);
          }
        }, 2000);
      } else {
        // Check if bots need to play
        processBotActions(game, 800);
      }
    } else {
      socket.emit('error', { message: result.error });
    }
  });

  // Start next round
  socket.on('next-round', () => {
    const game = gameManager.getGameForPlayer(socket.id);
    if (!game) return;

    if (game.phase === GAME_PHASES.ROUND_END) {
      game.startNextRound();
      broadcastGameState(game);
      // Check if bots need to act
      processBotActions(game, 1000);
    }
  });

  // Reset game (for game over)
  socket.on('new-game', () => {
    const game = gameManager.getGameForPlayer(socket.id);
    if (!game) return;

    if (game.phase === GAME_PHASES.GAME_OVER) {
      // Reset the game
      const newGame = gameManager.resetGame(game.roomId);
      if (newGame) {
        // Broadcast empty state to all connected sockets
        io.emit('game-reset');
      }
    }
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log('Player disconnected:', socket.id);
    const { game, player } = gameManager.leaveGame(socket.id);
    
    if (game && player) {
      console.log(`${player.name} left the game`);
      broadcastGameState(game);
    }
  });
});

// Serve React app for all other routes (SPA support)
app.get('*', (req, res) => {
  res.sendFile(join(__dirname, '../../client/dist/index.html'));
});

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`Hearts server running on port ${PORT}`);
});

