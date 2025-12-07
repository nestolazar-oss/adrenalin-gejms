import mongoose from "mongoose";

const TicketSchema = new mongoose.Schema({
  ticketId: { type: String, required: true, unique: true },
  channelId: { type: String, required: true },
  guildId: { type: String, required: true },
  
  userId: { type: String, required: true },
  type: { type: String, enum: ['support', 'report', 'partner'], default: 'support' },
  
  status: { type: String, enum: ['open', 'closed'], default: 'open' },
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  
  claimedBy: { type: String, default: null },
  claimedAt: { type: Date, default: null },
  
  members: [String],
  blacklist: [String],
  
  messageCount: { type: Number, default: 0 },
  
  createdAt: { type: Date, default: Date.now },
  closedAt: { type: Date, default: null },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

export const Ticket = mongoose.model("Ticket", TicketSchema);