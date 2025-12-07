import mongoose from "mongoose";

const GameStatsSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true },
  guildId: { type: String, required: true },
  
  // Games - Coinflip
  coinflipPlayed: { type: Number, default: 0 },
  coinflipWins: { type: Number, default: 0 },
  coinflipLosses: { type: Number, default: 0 },
  
  // Games - Blackjack
  blackjackPlayed: { type: Number, default: 0 },
  blackjackWins: { type: Number, default: 0 },
  
  // Games - Mines
  minesPlayed: { type: Number, default: 0 },
  minesWins: { type: Number, default: 0 },
  
  // Games - Roulette
  roulettePlayed: { type: Number, default: 0 },
  rouletteWins: { type: Number, default: 0 },
  
  // Games - Towers
  towersPlayed: { type: Number, default: 0 },
  towersWins: { type: Number, default: 0 },
  towersHighest: { type: Number, default: 0 },
  
  // Games - Trivia
  triviaPlayed: { type: Number, default: 0 },
  triviaCorrect: { type: Number, default: 0 },
  
  // Games - Riddle
  riddlePlayed: { type: Number, default: 0 },
  riddleSolved: { type: Number, default: 0 },
  
  // Games - Flags
  flagsPlayed: { type: Number, default: 0 },
  flagsCorrect: { type: Number, default: 0 },
  
  // Games - Guess
  guessPlayed: { type: Number, default: 0 },
  guessWins: { type: Number, default: 0 },
  
  // Games - Word
  wordPlayed: { type: Number, default: 0 },
  wordWins: { type: Number, default: 0 },
  wordFastestTime: { type: Number, default: Infinity },
  
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

export const GameStats = mongoose.model("GameStats", GameStatsSchema);
