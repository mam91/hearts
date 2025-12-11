# 3-Player Hearts

A real-time multiplayer Hearts card game for 3 players built with React and Socket.io.

## Features

- **Real-time Multiplayer**: Play with friends over the network using WebSockets
- **Seat Selection**: Click on an empty seat to join the game
- **Auto-start**: Game begins automatically when 3 players join
- **Full Hearts Rules**: 
  - 51-card deck (2 of diamonds removed)
  - 17 cards dealt per player
  - Passing phase: left → right → keep rotation
  - Hearts = 1 point, Queen of Spades = 13 points
  - Shooting the moon (collect all hearts + Q♠ = 26 points to opponents)
  - Game ends when a player reaches 100+ points

## Quick Start

### Prerequisites
- Node.js 18+ installed

### Installation

```bash
# Install all dependencies
npm install
cd server && npm install
cd ../client && npm install
cd ..
```

### Running the Game

```bash
# Start both server and client
npm run dev
```

Or run them separately:

```bash
# Terminal 1 - Start server
cd server && npm run dev

# Terminal 2 - Start client  
cd client && npm run dev
```

### Playing

1. Open http://localhost:5173 in your browser
2. Enter your name
3. Click on an empty seat to join
4. When 3 players have joined, the game starts automatically
5. **Passing Phase**: Select 3 cards and click "Pass Cards"
6. **Playing Phase**: Click a card to play it when it's your turn

## Game Rules

### Passing
- Round 1: Pass 3 cards to the left
- Round 2: Pass 3 cards to the right  
- Round 3: Keep your cards (no passing)
- Repeat...

### Playing
- Player with the lowest club leads the first trick
- Must follow suit if possible
- Cannot play hearts or Queen of Spades on the first trick (unless you have no other option)
- Cannot lead with hearts until hearts have been "broken"
- Highest card of the led suit wins the trick

### Scoring
- Each heart: 1 point
- Queen of Spades: 13 points
- **Shooting the Moon**: If you collect ALL hearts AND the Queen of Spades, everyone else gets 26 points instead of you
- Game ends when any player reaches 100+ points
- **Lowest score wins!**

## Tech Stack

- **Frontend**: React, Vite, Socket.io-client
- **Backend**: Node.js, Express, Socket.io
- **Styling**: Custom CSS with elegant card game aesthetic

## Project Structure

```
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── App.jsx        # Main application
│   │   └── styles.css     # Styling
│   └── package.json
├── server/                 # Node.js backend
│   ├── src/
│   │   ├── game/          # Game logic
│   │   ├── server.js      # Express + Socket.io
│   │   └── gameManager.js # Room management
│   └── package.json
└── package.json           # Root package
```

## Testing Locally with Multiple Players

To test the multiplayer functionality locally:

1. Open http://localhost:5173 in 3 different browser windows/tabs
2. Enter a different name in each window
3. Have each player click on a different seat
4. The game will start when all 3 seats are filled!

## Deployment

### Option 1: Railway (Easiest)

1. Push your code to GitHub
2. Go to [railway.app](https://railway.app)
3. Click "New Project" → "Deploy from GitHub repo"
4. Select your repository
5. Railway auto-detects the config and deploys!

### Option 2: Render

1. Push your code to GitHub
2. Go to [render.com](https://render.com)
3. Click "New" → "Web Service"
4. Connect your GitHub repo
5. Render will use the `render.yaml` config automatically

### Option 3: Manual Deploy (Any Node.js Host)

```bash
# Build the client
cd client && npm install && npm run build

# Install server deps
cd ../server && npm install

# Start the server (serves both API and static files)
npm start
```

Set the `PORT` environment variable if needed (defaults to 3001).

---

Enjoy playing Hearts! ♥️♠️♦️♣️

