import { createDeck, shuffleDeck, Card } from './Card.js';
import { Player } from './Player.js';
import { Bot } from './Bot.js';

export const GAME_PHASES = {
  WAITING: 'waiting',
  DEALING: 'dealing',
  PASSING: 'passing',
  PLAYING: 'playing',
  TRICK_END: 'trick_end',
  ROUND_END: 'round_end',
  GAME_OVER: 'game_over'
};

export const PASS_DIRECTIONS = ['left', 'right', 'keep'];

export class HeartsGame {
  constructor(roomId) {
    this.roomId = roomId;
    this.players = [null, null, null]; // 3 seats
    this.bots = new Map(); // seatIndex -> Bot
    this.phase = GAME_PHASES.WAITING;
    this.currentTrick = [];
    this.currentPlayerIndex = -1;
    this.leadPlayerIndex = -1;
    this.roundNumber = 0;
    this.heartsBroken = false;
    this.passDirection = 0; // 0=left, 1=right, 2=keep
    this.lastTrickWinner = null;
    this.lastTrick = null;
  }

  get playerCount() {
    return this.players.filter(p => p !== null).length;
  }

  get isFull() {
    return this.playerCount === 3;
  }

  get currentPlayer() {
    if (this.currentPlayerIndex < 0) return null;
    return this.players[this.currentPlayerIndex];
  }

  get passDirectionName() {
    return PASS_DIRECTIONS[this.passDirection % 3];
  }

  addPlayer(socketId, name, seatIndex) {
    if (seatIndex < 0 || seatIndex > 2) return null;
    if (this.players[seatIndex] !== null) return null;
    if (this.phase !== GAME_PHASES.WAITING) return null;

    const player = new Player(socketId, name, seatIndex);
    this.players[seatIndex] = player;

    // Auto-start when 3 players join
    if (this.isFull) {
      this.startGame();
    }

    return player;
  }

  addBot(seatIndex) {
    if (seatIndex < 0 || seatIndex > 2) return null;
    if (this.players[seatIndex] !== null) return null;
    if (this.phase !== GAME_PHASES.WAITING) return null;

    const botId = `bot_${seatIndex}_${Date.now()}`;
    const botNames = ['Alice Bot', 'Bob Bot', 'Charlie Bot'];
    const player = new Player(botId, botNames[seatIndex], seatIndex);
    player.isBot = true;
    this.players[seatIndex] = player;

    // Create bot AI
    const bot = new Bot(player);
    this.bots.set(seatIndex, bot);

    // Auto-start when 3 players join
    if (this.isFull) {
      this.startGame();
    }

    return player;
  }

  isBot(seatIndex) {
    return this.bots.has(seatIndex);
  }

  getBot(seatIndex) {
    return this.bots.get(seatIndex);
  }

  // Get bot actions needed (returns array of actions bots should take)
  getBotActions() {
    const actions = [];

    // Check if current player is a bot during playing phase
    if (this.phase === GAME_PHASES.PLAYING) {
      const currentPlayer = this.players[this.currentPlayerIndex];
      if (currentPlayer && currentPlayer.isBot) {
        const bot = this.bots.get(this.currentPlayerIndex);
        if (bot) {
          const cardId = bot.selectCardToPlay(this);
          if (cardId) {
            actions.push({ type: 'play', seatIndex: this.currentPlayerIndex, cardId });
          }
        }
      }
    }

    // Check for bots that need to pass during passing phase
    if (this.phase === GAME_PHASES.PASSING) {
      for (let i = 0; i < 3; i++) {
        const player = this.players[i];
        if (player && player.isBot && !player.passedCards) {
          const bot = this.bots.get(i);
          if (bot) {
            const cardIds = bot.selectCardsToPass();
            actions.push({ type: 'pass', seatIndex: i, cardIds });
          }
        }
      }
    }

    return actions;
  }

  // Execute a bot's play
  botPlayCard(seatIndex, cardId) {
    const player = this.players[seatIndex];
    if (!player || !player.isBot) return { success: false, error: 'Not a bot' };

    // Temporarily use the bot's ID to play
    return this.playCard(player.id, cardId);
  }

  // Execute a bot's pass
  botPassCards(seatIndex, cardIds) {
    const player = this.players[seatIndex];
    if (!player || !player.isBot) return { success: false, error: 'Not a bot' };

    return this.selectPassCards(player.id, cardIds);
  }

  removePlayer(socketId) {
    const index = this.players.findIndex(p => p && p.id === socketId);
    if (index !== -1) {
      const player = this.players[index];
      if (this.phase === GAME_PHASES.WAITING) {
        this.players[index] = null;
      } else {
        // Mark as disconnected but keep in game
        player.connected = false;
      }
      return player;
    }
    return null;
  }

  getPlayerBySocketId(socketId) {
    return this.players.find(p => p && p.id === socketId);
  }

  startGame() {
    this.roundNumber = 1;
    this.dealCards();
  }

  dealCards() {
    this.phase = GAME_PHASES.DEALING;
    this.heartsBroken = false;
    this.lastTrick = null;
    this.lastTrickWinner = null;

    // Reset players for new round
    for (const player of this.players) {
      if (player) player.resetForNewRound();
    }

    // Create and shuffle deck (51 cards, no 2 of diamonds)
    const deck = shuffleDeck(createDeck());

    // Deal 17 cards to each player
    for (let i = 0; i < 51; i++) {
      const playerIndex = i % 3;
      this.players[playerIndex].addCards([deck[i]]);
    }

    // Move to passing phase (or playing if "keep" round)
    if (this.passDirectionName === 'keep') {
      this.startPlayPhase();
    } else {
      this.phase = GAME_PHASES.PASSING;
    }
  }

  selectPassCards(socketId, cardIds) {
    if (this.phase !== GAME_PHASES.PASSING) return { success: false, error: 'Not in passing phase' };
    if (cardIds.length !== 3) return { success: false, error: 'Must select exactly 3 cards' };

    const player = this.getPlayerBySocketId(socketId);
    if (!player) return { success: false, error: 'Player not found' };
    if (player.passedCards) return { success: false, error: 'Already passed cards' };

    // Verify player has these cards
    for (const cardId of cardIds) {
      if (!player.hasCard(cardId)) {
        return { success: false, error: 'Invalid card selection' };
      }
    }

    // Store the cards to pass
    player.passedCards = cardIds.map(id => player.removeCard(id));

    // Check if all players have passed
    if (this.players.every(p => p.passedCards !== null)) {
      this.executePass();
    }

    return { success: true };
  }

  executePass() {
    const direction = this.passDirectionName;

    for (let i = 0; i < 3; i++) {
      const fromPlayer = this.players[i];
      let toPlayerIndex;

      if (direction === 'left') {
        toPlayerIndex = (i + 1) % 3;
      } else if (direction === 'right') {
        toPlayerIndex = (i + 2) % 3;
      }

      const toPlayer = this.players[toPlayerIndex];
      toPlayer.receivedCards = fromPlayer.passedCards;
    }

    // Add received cards to hands
    for (const player of this.players) {
      player.addCards(player.receivedCards);
    }

    this.startPlayPhase();
  }

  startPlayPhase() {
    this.phase = GAME_PHASES.PLAYING;
    this.currentTrick = [];

    // Find player with 2 of clubs (or 3 of clubs since 2 of diamonds removed)
    // Actually for 3-player, we start with whoever has 3 of clubs
    let startingCard = '3_clubs';
    let startingPlayer = this.players.findIndex(p => p.hasCard(startingCard));
    
    if (startingPlayer === -1) {
      // Fallback: find lowest club
      for (const rank of ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A']) {
        for (let i = 0; i < 3; i++) {
          if (this.players[i].hasCard(`${rank}_clubs`)) {
            startingPlayer = i;
            break;
          }
        }
        if (startingPlayer !== -1) break;
      }
    }

    this.currentPlayerIndex = startingPlayer;
    this.leadPlayerIndex = startingPlayer;
  }

  playCard(socketId, cardId) {
    if (this.phase !== GAME_PHASES.PLAYING) {
      return { success: false, error: 'Not in playing phase' };
    }

    const player = this.getPlayerBySocketId(socketId);
    if (!player) return { success: false, error: 'Player not found' };
    
    if (player.seatIndex !== this.currentPlayerIndex) {
      return { success: false, error: 'Not your turn' };
    }

    if (!player.hasCard(cardId)) {
      return { success: false, error: 'You do not have that card' };
    }

    const card = player.hand.find(c => c.id === cardId);

    // Validate the play
    const validation = this.validatePlay(player, card);
    if (!validation.valid) {
      return { success: false, error: validation.error };
    }

    // Remove card from hand and add to trick
    player.removeCard(cardId);
    this.currentTrick.push({ player, card });

    // Check if hearts broken
    if (card.isHeart) {
      this.heartsBroken = true;
    }

    // Check if trick is complete
    if (this.currentTrick.length === 3) {
      return this.completeTrick();
    }

    // Move to next player
    this.currentPlayerIndex = (this.currentPlayerIndex + 1) % 3;
    return { success: true };
  }

  validatePlay(player, card) {
    const isFirstCard = this.currentTrick.length === 0;
    const isFirstTrick = this.players.every(p => p.tricksWon.length === 0) && this.currentTrick.length === 0;

    if (isFirstTrick && isFirstCard) {
      // First card of first trick must be lowest club
      if (card.suit !== 'clubs') {
        return { valid: false, error: 'Must lead with a club on first trick' };
      }
    }

    if (isFirstTrick && !isFirstCard) {
      // Cannot play hearts or queen of spades on first trick
      if (card.points > 0 && player.hand.some(c => c.points === 0)) {
        return { valid: false, error: 'Cannot play points on first trick' };
      }
    }

    if (isFirstCard && !isFirstTrick) {
      // Leading a new trick
      if (card.isHeart && !this.heartsBroken && !player.hasOnlyHearts()) {
        return { valid: false, error: 'Hearts not broken yet' };
      }
    }

    if (!isFirstCard) {
      // Must follow suit if possible
      const leadSuit = this.currentTrick[0].card.suit;
      if (card.suit !== leadSuit && player.hasSuit(leadSuit)) {
        return { valid: false, error: 'Must follow suit' };
      }
    }

    return { valid: true };
  }

  completeTrick() {
    const leadSuit = this.currentTrick[0].card.suit;
    
    // Find winner (highest card of lead suit)
    let winningPlay = this.currentTrick[0];
    for (const play of this.currentTrick) {
      if (play.card.suit === leadSuit && play.card.value > winningPlay.card.value) {
        winningPlay = play;
      }
    }

    const winner = winningPlay.player;
    winner.winTrick(this.currentTrick.map(p => p.card));

    this.lastTrick = this.currentTrick.map(p => ({
      playerIndex: p.player.seatIndex,
      card: p.card.toJSON()
    }));
    this.lastTrickWinner = winner.seatIndex;

    this.phase = GAME_PHASES.TRICK_END;

    return { 
      success: true, 
      trickComplete: true, 
      winner: winner.seatIndex,
      trick: this.lastTrick
    };
  }

  startNextTrick() {
    this.currentTrick = [];
    this.currentPlayerIndex = this.lastTrickWinner;
    this.leadPlayerIndex = this.lastTrickWinner;
    this.phase = GAME_PHASES.PLAYING;

    // Check if round is over (all cards played)
    if (this.players[0].hand.length === 0) {
      return this.endRound();
    }

    return { success: true };
  }

  endRound() {
    this.phase = GAME_PHASES.ROUND_END;

    // Calculate scores
    const scores = this.players.map(p => p.calculateRoundScore());
    
    // Check for shooting the moon
    const moonShooter = this.players.find(p => p.score === 26);
    if (moonShooter) {
      // Moon shooter gets 0, others get 26
      for (const player of this.players) {
        if (player === moonShooter) {
          player.score = 0;
        } else {
          player.score = 26;
        }
      }
    }

    // Add to total scores
    for (const player of this.players) {
      player.totalScore += player.score;
    }

    // Check for game over
    const maxScore = Math.max(...this.players.map(p => p.totalScore));
    if (maxScore >= 100) {
      this.phase = GAME_PHASES.GAME_OVER;
      return { 
        success: true, 
        roundEnd: true, 
        gameOver: true,
        moonShooter: moonShooter ? moonShooter.seatIndex : null
      };
    }

    return { 
      success: true, 
      roundEnd: true, 
      gameOver: false,
      moonShooter: moonShooter ? moonShooter.seatIndex : null
    };
  }

  startNextRound() {
    this.roundNumber++;
    this.passDirection = (this.passDirection + 1) % 3;
    this.dealCards();
    return { success: true };
  }

  getState(forSocketId = null) {
    const state = {
      roomId: this.roomId,
      phase: this.phase,
      players: this.players.map(p => {
        if (!p) return null;
        // Hide other players' cards
        return p.toJSON(forSocketId && p.id !== forSocketId);
      }),
      currentPlayerIndex: this.currentPlayerIndex,
      leadPlayerIndex: this.leadPlayerIndex,
      currentTrick: this.currentTrick.map(p => ({
        playerIndex: p.player.seatIndex,
        card: p.card.toJSON()
      })),
      heartsBroken: this.heartsBroken,
      passDirection: this.passDirectionName,
      roundNumber: this.roundNumber,
      lastTrick: this.lastTrick,
      lastTrickWinner: this.lastTrickWinner
    };

    // Add player's own hand if requested
    if (forSocketId) {
      const player = this.getPlayerBySocketId(forSocketId);
      if (player) {
        state.myHand = player.hand.map(c => c.toJSON());
        state.mySeatIndex = player.seatIndex;
        state.myPassedCards = player.passedCards ? true : false;
      }
    }

    return state;
  }
}

