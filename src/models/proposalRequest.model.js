import { scoreFields } from "../utils/leadScore.js";
import mongoose from "mongoose";

const proposalRequestSchema = new mongoose.Schema(
  {
    guestSessionId: { type: String, index: true },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    company: {
      type: String,
      trim: true,
      default: "",
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
    },
    programme: {
      type: String,
      trim: true,
      default: "",
    },
    qty: {
      type: Number,
      default: null,
    },
    deadline: {
      type: Date,
      default: null,
    },
    brief: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

proposalRequestSchema.add(scoreFields);
proposalRequestSchema.index({ leadTemperature: 1, createdAt: -1 });

export default mongoose.model("ProposalRequest", proposalRequestSchema);