import mongoose from "mongoose";

const UserStatsSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true },
  guildId: { type: String, required: true },
  
  // Messages & Voice
  totalMessages: { type: Number, default: 0 },
  totalVoiceTime: { type: Number, default: 0 }, // u sekundama
  
  // Daily tracking
  dailyMessages: {
    type: Map,
    of: Number,
    default: new Map()
  },
  
  dailyVoice: {
    type: Map,
    of: Number,
    default: new Map()
  },
  
  // Per-channel
  channelMessages: {
    type: Map,
    of: Number,
    default: new Map()
  },
  
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

export const UserStats = mongoose.model("UserStats", UserStatsSchema);