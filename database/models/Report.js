import mongoose from "mongoose";

const ReportSchema = new mongoose.Schema({
  reportId: { type: String, required: true, unique: true },
  guildId: { type: String, required: true },
  
  type: { type: String, enum: ['message', 'user'], default: 'user' },
  
  reportedUserId: { type: String, required: true },
  reportedUser: String,
  
  reporterId: { type: String, required: true },
  reporter: String,
  
  messageId: { type: String, default: null },
  messageContent: { type: String, default: null },
  
  reason: String,
  status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED', 'BANNED', 'WARNED', 'KICKED', 'TIMEDOUT', 'DELETED'], default: 'PENDING' },
  
  moderatedBy: { type: String, default: null },
  moderatedAt: { type: Date, default: null },
  actionTaken: { type: String, default: null },
  actionReason: { type: String, default: null },
  actionDuration: { type: String, default: null },
  
  reportMessageId: { type: String, default: null },
  reportChannelId: { type: String, default: null },
  
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

export const Report = mongoose.model("Report", ReportSchema);