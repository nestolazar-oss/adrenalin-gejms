import mongoose from "mongoose";

const WordGameSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  guildId: { type: String, required: true },
  
  totalWins: { type: Number, default: 0 },
  totalTime: { type: Number, default: 0 },
  avgTime: { type: Number, default: 0 },
  bestTime: { type: Number, default: Infinity },
  
  difficulties: {
    easy: { wins: { type: Number, default: 0 }, bestTime: { type: Number, default: Infinity } },
    medium: { wins: { type: Number, default: 0 }, bestTime: { type: Number, default: Infinity } },
    hard: { wins: { type: Number, default: 0 }, bestTime: { type: Number, default: Infinity } }
  },
  
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

WordGameSchema.index({ userId: 1, guildId: 1 }, { unique: true });

export const WordGame = mongoose.model("WordGame", WordGameSchema);
