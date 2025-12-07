import mongoose from "mongoose";

const EconomySchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true },
  cash: { type: Number, default: 1000 },
  bank: { type: Number, default: 0 },
  
  // Cooldowns
  lastWork: { type: Date, default: null },
  lastCrime: { type: Date, default: null },
  lastSlut: { type: Date, default: null },
  lastRob: { type: Date, default: null },
  
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

export const Economy = mongoose.model("Economy", EconomySchema);