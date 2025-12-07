import mongoose from "mongoose";

const InviteSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  guildId: { type: String, required: true },
  
  invites: { type: Number, default: 0 },
  invitedUsers: [String],
  
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

InviteSchema.index({ userId: 1, guildId: 1 }, { unique: true });

export const Invite = mongoose.model("Invite", InviteSchema);