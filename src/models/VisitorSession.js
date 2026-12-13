import { scoreFields } from "../utils/leadScore.js";
import mongoose from "mongoose";

const visitorSessionSchema = new mongoose.Schema(
  {
    // Session & Visitor Identification
    sessionId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    visitorId: {
      type: String,
      required: true,
      index: true,
    },

    activityRevision: Number,
    intentActions: [String],
    leadEmails: [String],
    submissions: [{ _id: false, kind: String, recordId: mongoose.Schema.Types.ObjectId, email: String }],

    // Session Timing
    startTime: {
      type: Date,
      required: true,
      default: Date.now,
    },
    endTime: {
      type: Date,
      default: null,
    },
    totalTimeSeconds: {
      type: Number,
      default: 0,
    },

    // Pages Visited (in order)
    pagesVisited: [
      {
        route: String,
        pagePath: String,
        enteredAt: Date,
        exitedAt: Date,
        timeSpentSeconds: Number,
      },
    ],

    // Products Touched
    productsTouched: [
      {
        productId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
        },
        productName: String,
        category: String,
        interactionTypes: [String], // e.g., ["PRODUCT_VIEW", "PRODUCT_CLICK", "ADD_TO_PACKAGE"]
        firstInteractionAt: Date,
        lastInteractionAt: Date,
        interactionCount: { type: Number, default: 0 },
      },
    ],

    // Device & Browser Info
    device: {
      userAgent: String,
      platform: String,
      viewport: String,
      language: String,
      isMobile: Boolean,
      browser: String,
      os: String,
    },

    // Referrer & Location
    referrer: {
      type: String,
      default: "",
    },
    utm: {
      source: { type: String, default: "" },
      medium: { type: String, default: "" },
      campaign: { type: String, default: "" },
      term: { type: String, default: "" },
      content: { type: String, default: "" },
    },

    // Location (IP-based, optional)
    location: {
      country: String,
      region: String,
      city: String,
    },

    // Session Status
    isActive: {
      type: Boolean,
      default: true,
    },

    // Timestamp
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: false }
);

visitorSessionSchema.index({ updatedAt: -1, _id: -1 });

// Compound indexes
visitorSessionSchema.index({ visitorId: 1, createdAt: -1 });
visitorSessionSchema.index({ isActive: 1, createdAt: -1 });

// TTL Index - auto-delete sessions older than 180 days
visitorSessionSchema.index({ createdAt: 1 }, { expireAfterSeconds: 180 * 24 * 60 * 60 });

visitorSessionSchema.add(scoreFields);
visitorSessionSchema.index({ leadTemperature: 1, createdAt: -1 });

export default mongoose.models.VisitorSession || mongoose.model("VisitorSession", visitorSessionSchema);