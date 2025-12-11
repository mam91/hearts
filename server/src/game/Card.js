export const SUITS = ['hearts', 'diamonds', 'clubs', 'spades'];
export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

export class Card {
  constructor(suit, rank) {
    this.suit = suit;
    this.rank = rank;
  }

  get value() {
    return RANKS.indexOf(this.rank);
  }

  get id() {
    return `${this.rank}_${this.suit}`;
  }

  get isHeart() {
    return this.suit === 'hearts';
  }

  get isQueenOfSpades() {
    return this.suit === 'spades' && this.rank === 'Q';
  }

  get points() {
    if (this.isHeart) return 1;
    if (this.isQueenOfSpades) return 13;
    return 0;
  }

  toJSON() {
    return {
      suit: this.suit,
      rank: this.rank,
      id: this.id,
      value: this.value,
      points: this.points
    };
  }

  static fromJSON(data) {
    return new Card(data.suit, data.rank);
  }
}

export function createDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      // Remove 2 of diamonds for 3-player game
      if (suit === 'diamonds' && rank === '2') continue;
      deck.push(new Card(suit, rank));
    }
  }
  return deck;
}

export function shuffleDeck(deck) {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

