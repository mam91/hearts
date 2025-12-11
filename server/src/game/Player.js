export class Player {
  constructor(id, name, seatIndex) {
    this.id = id;
    this.name = name;
    this.seatIndex = seatIndex;
    this.hand = [];
    this.tricksWon = [];
    this.score = 0;
    this.totalScore = 0;
    this.passedCards = null;
    this.receivedCards = null;
    this.connected = true;
    this.isBot = false;
  }

  addCards(cards) {
    this.hand.push(...cards);
    this.sortHand();
  }

  removeCard(cardId) {
    const index = this.hand.findIndex(c => c.id === cardId);
    if (index !== -1) {
      return this.hand.splice(index, 1)[0];
    }
    return null;
  }

  hasCard(cardId) {
    return this.hand.some(c => c.id === cardId);
  }

  hasSuit(suit) {
    return this.hand.some(c => c.suit === suit);
  }

  hasOnlyHearts() {
    return this.hand.every(c => c.isHeart);
  }

  sortHand() {
    const suitOrder = ['clubs', 'diamonds', 'spades', 'hearts'];
    this.hand.sort((a, b) => {
      const suitDiff = suitOrder.indexOf(a.suit) - suitOrder.indexOf(b.suit);
      if (suitDiff !== 0) return suitDiff;
      return a.value - b.value;
    });
  }

  winTrick(cards) {
    this.tricksWon.push(cards);
  }

  calculateRoundScore() {
    let points = 0;
    for (const trick of this.tricksWon) {
      for (const card of trick) {
        points += card.points;
      }
    }
    this.score = points;
    return points;
  }

  resetForNewRound() {
    this.hand = [];
    this.tricksWon = [];
    this.score = 0;
    this.passedCards = null;
    this.receivedCards = null;
  }

  toJSON(hideCards = false) {
    return {
      id: this.id,
      name: this.name,
      seatIndex: this.seatIndex,
      handCount: this.hand.length,
      hand: hideCards ? [] : this.hand.map(c => c.toJSON()),
      tricksWonCount: this.tricksWon.length,
      score: this.score,
      totalScore: this.totalScore,
      hasPassed: this.passedCards !== null,
      connected: this.connected,
      isBot: this.isBot
    };
  }
}

