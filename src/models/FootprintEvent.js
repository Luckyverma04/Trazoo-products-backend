import mongoose from "mongoose";

const footprintEventSchema = new mongoose.Schema(
  {
    // Session & Visitor Identification
    sessionId: {
      type: String,
      required: true,
      index: true,
    },
    visitorId: {
      type: String,
      required: true,
      index: true,
    },

    // Page/Route Tracking
    route: {
      type: String,
      required: true,
      index: true,
    },
    pagePath: {
      type: String,
      required: true,
    },
    referrer: {
      type: String,
      default: "",
    },

    // Time Tracking
    timeSpentSeconds: {
      type: Number,
      default: 0,
    },

    // Event Type
    eventType: {
      type: String,
      enum: [
        "PAGE_VIEW",
        "PAGE_EXIT",
        "PRODUCT_VIEW",
        "PRODUCT_CLICK",
        "CUSTOMIZER_OPEN",
        "ADD_TO_PACKAGE",
      ],
      required: true,
      index: true,
    },

    // Product Interaction Details
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      default: null,
      index: true,
    },
    productName: {
      type: String,
      default: "",
    },
    category: {
      type: String,
      default: "",
    },

    // Additional Metadata
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },

    // Device & Browser Info
    device: {
      userAgent: String,
      platform: String,
      viewport: String,
      language: String,
    },

    // Timestamp
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  { timestamps: false } // We use createdAt manually
);

// Compound indexes for common queries
footprintEventSchema.index({ sessionId: 1, createdAt: 1 });
footprintEventSchema.index({ sessionId: 1, visitorId: 1, createdAt: 1, _id: 1 });
footprintEventSchema.index({ visitorId: 1, createdAt: -1 });
footprintEventSchema.index({ eventType: 1, createdAt: -1 });
footprintEventSchema.index({ productId: 1, eventType: 1 });
footprintEventSchema.index({ route: 1, createdAt: -1 });

// TTL Index - auto-delete events older than 90 days
footprintEventSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

export default mongoose.models.FootprintEvent || mongoose.model("FootprintEvent", footprintEventSchema);