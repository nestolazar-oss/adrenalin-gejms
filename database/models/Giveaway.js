import mongoose from "mongoose";

const GiveawaySchema = new mongoose.Schema({
  giveawayId: { type: String, required: true, unique: true },
  guildId: { type: String, required: true },
  channelId: { type: String, required: true },
  messageId: { type: String, required: true },
  
  prize: { type: String, required: true },
  winnersCount: { type: Number, default: 1 },
  
  status: { type: String, enum: ['ACTIVE', 'ENDED'], default: 'ACTIVE' },
  
  participants: [String],
  winners: [String],
  
  createdBy: String,
  
  endsAt: { type: Date, required: true },
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

export const Giveaway = mongoose.model("Giveaway", GiveawaySchema);
