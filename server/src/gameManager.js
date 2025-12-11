import { HeartsGame } from './game/HeartsGame.js';

class GameManager {
  constructor() {
    this.games = new Map();
    this.playerToGame = new Map();
  }

  getOrCreateGame(roomId = 'default') {
    if (!this.games.has(roomId)) {
      this.games.set(roomId, new HeartsGame(roomId));
    }
    return this.games.get(roomId);
  }

  getGameForPlayer(socketId) {
    const roomId = this.playerToGame.get(socketId);
    if (roomId) {
      return this.games.get(roomId);
    }
    return null;
  }

  joinGame(socketId, playerName, seatIndex, roomId = 'default') {
    const game = this.getOrCreateGame(roomId);
    const player = game.addPlayer(socketId, playerName, seatIndex);
    
    if (player) {
      this.playerToGame.set(socketId, roomId);
    }
    
    return { game, player };
  }

  leaveGame(socketId) {
    const game = this.getGameForPlayer(socketId);
    if (game) {
      const player = game.removePlayer(socketId);
      this.playerToGame.delete(socketId);
      
      // If game is empty and in waiting phase, remove it
      if (game.phase === 'waiting' && game.playerCount === 0) {
        this.games.delete(game.roomId);
      }
      
      return { game, player };
    }
    return { game: null, player: null };
  }

  resetGame(roomId = 'default') {
    const game = this.games.get(roomId);
    if (game) {
      // Create a new game but keep players
      const newGame = new HeartsGame(roomId);
      this.games.set(roomId, newGame);
      return newGame;
    }
    return null;
  }
}

export const gameManager = new GameManager();

