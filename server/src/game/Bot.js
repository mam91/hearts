import { Card } from './Card.js';

export class Bot {
  constructor(player) {
    this.player = player;
  }

  // Select 3 cards to pass - prioritize passing dangerous cards
  selectCardsToPass() {
    const hand = [...this.player.hand];
    const toPass = [];

    // Sort by "danger" - Q of spades is most dangerous, then high hearts, then high cards
    hand.sort((a, b) => {
      const dangerA = this.getCardDanger(a);
      const dangerB = this.getCardDanger(b);
      return dangerB - dangerA;
    });

    // Pass the 3 most dangerous cards
    for (let i = 0; i < 3 && i < hand.length; i++) {
      toPass.push(hand[i].id);
    }

    return toPass;
  }

  getCardDanger(card) {
    let danger = card.value; // Base danger is card value (0-12)

    // Queen of spades is extremely dangerous
    if (card.isQueenOfSpades) {
      danger += 100;
    }
    // High spades are dangerous (might get stuck with Q)
    else if (card.suit === 'spades' && card.value >= 10) {
      danger += 30;
    }
    // Hearts are moderately dangerous
    else if (card.isHeart) {
      danger += 20 + card.value;
    }
    // High cards in general are risky
    else if (card.value >= 10) {
      danger += 10;
    }

    return danger;
  }

  // Select a card to play
  selectCardToPlay(game) {
    const validCards = this.getValidCards(game);
    
    if (validCards.length === 0) {
      return null;
    }

    if (validCards.length === 1) {
      return validCards[0].id;
    }

    const isLeading = game.currentTrick.length === 0;
    const isLastToPlay = game.currentTrick.length === 2;

    if (isLeading) {
      return this.selectLeadCard(validCards, game);
    } else {
      return this.selectFollowCard(validCards, game, isLastToPlay);
    }
  }

  getValidCards(game) {
    const hand = this.player.hand;
    const validCards = [];

    for (const card of hand) {
      if (this.isValidPlay(card, game)) {
        validCards.push(card);
      }
    }

    return validCards;
  }

  isValidPlay(card, game) {
    const isFirstCard = game.currentTrick.length === 0;
    const isFirstTrick = game.players.every(p => p.tricksWon.length === 0) && game.currentTrick.length === 0;

    // First trick, first card - must be a club
    if (isFirstTrick && isFirstCard) {
      return card.suit === 'clubs';
    }

    // First trick - can't play points unless no choice
    if (isFirstTrick && !isFirstCard) {
      if (card.points > 0) {
        return !this.player.hand.some(c => c.points === 0);
      }
      // Must follow suit
      const leadSuit = game.currentTrick[0].card.suit;
      if (card.suit !== leadSuit) {
        return !this.player.hasSuit(leadSuit);
      }
      return true;
    }

    // Leading - can't lead hearts unless broken (or only have hearts)
    if (isFirstCard) {
      if (card.isHeart && !game.heartsBroken) {
        return this.player.hasOnlyHearts();
      }
      return true;
    }

    // Following - must follow suit if possible
    const leadSuit = game.currentTrick[0].card.suit;
    if (card.suit !== leadSuit) {
      return !this.player.hasSuit(leadSuit);
    }

    return true;
  }

  selectLeadCard(validCards, game) {
    // When leading, try to play low cards to avoid winning tricks
    // Avoid leading hearts if possible
    
    const nonHearts = validCards.filter(c => !c.isHeart);
    const cardsToConsider = nonHearts.length > 0 ? nonHearts : validCards;

    // Sort by value (lowest first)
    cardsToConsider.sort((a, b) => a.value - b.value);

    // Lead with lowest card
    return cardsToConsider[0].id;
  }

  selectFollowCard(validCards, game, isLastToPlay) {
    const leadSuit = game.currentTrick[0].card.suit;
    const followingSuit = validCards.some(c => c.suit === leadSuit);

    if (followingSuit) {
      // We must follow suit
      const suitCards = validCards.filter(c => c.suit === leadSuit);
      
      // Find the current winning card
      let winningValue = 0;
      for (const play of game.currentTrick) {
        if (play.card.suit === leadSuit && play.card.value > winningValue) {
          winningValue = play.card.value;
        }
      }

      // Check if trick has points
      const trickHasPoints = game.currentTrick.some(p => p.card.points > 0);

      if (isLastToPlay && !trickHasPoints) {
        // Safe to win - play highest card under winning card, or lowest if we must win
        const safeCards = suitCards.filter(c => c.value < winningValue);
        if (safeCards.length > 0) {
          // Play highest safe card
          safeCards.sort((a, b) => b.value - a.value);
          return safeCards[0].id;
        }
      }

      // Try to play under the winning card
      const underCards = suitCards.filter(c => c.value < winningValue);
      if (underCards.length > 0) {
        // Play highest card that won't win
        underCards.sort((a, b) => b.value - a.value);
        return underCards[0].id;
      }

      // We have to play over - play lowest
      suitCards.sort((a, b) => a.value - b.value);
      return suitCards[0].id;

    } else {
      // Can't follow suit - dump dangerous cards!
      
      // First priority: dump Queen of Spades
      const qos = validCards.find(c => c.isQueenOfSpades);
      if (qos) return qos.id;

      // Second priority: dump high hearts
      const hearts = validCards.filter(c => c.isHeart);
      if (hearts.length > 0) {
        hearts.sort((a, b) => b.value - a.value);
        return hearts[0].id;
      }

      // Third priority: dump highest card
      validCards.sort((a, b) => b.value - a.value);
      return validCards[0].id;
    }
  }
}

