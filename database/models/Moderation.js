import mongoose from "mongoose";

const ModerationSchema = new mongoose.Schema({
  guildId: { type: String, required: true },
  userId: { type: String, required: true },
  
  // Bans
  bans: [{
    id: String,
    reason: String,
    moderator: String,
    moderatorId: String,
    timestamp: Date,
    active: { type: Boolean, default: true }
  }],
  
  // Warns
  warns: [{
    id: { type: Number },
    reason: String,
    moderator: String,
    moderatorId: String,
    timestamp: Date
  }],
  
  // Kicks
  kicks: [{
    id: String,
    reason: String,
    moderator: String,
    moderatorId: String,
    timestamp: Date
  }],
  
  // Timeouts
  timeouts: [{
    id: String,
    reason: String,
    duration: Number,
    moderator: String,
    moderatorId: String,
    timestamp: Date,
    expiresAt: Date
  }],
  
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

ModerationSchema.index({ guildId: 1, userId: 1 }, { unique: true });

export const Moderation = mongoose.model("Moderation", ModerationSchema);
