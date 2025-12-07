import mongoose from "mongoose";

const SuggestionSchema = new mongoose.Schema({
  suggestionId: { type: String, required: true, unique: true },
  guildId: { type: String, required: true },
  
  authorId: { type: String, required: true },
  author: String,
  
  text: { type: String, required: true },
  status: { type: String, enum: ['PENDING', 'ACCEPTED', 'REJECTED'], default: 'PENDING' },
  
  upvotes: { type: Number, default: 0 },
  downvotes: { type: Number, default: 0 },
  
  upvotedBy: [String],
  downvotedBy: [String],
  
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

export const Suggestion = mongoose.model("Suggestion", SuggestionSchema);
