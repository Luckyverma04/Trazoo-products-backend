import { scoreFields } from "../utils/leadScore.js";
import mongoose from "mongoose";

/* ================= COMMUNICATION LOG ================= */

const communicationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["WHATSAPP", "EMAIL", "CALL"],
      required: true,
    },

    message: {
      type: String,
      default: "",
    },

    sentBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    sentAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

/* ================= HISTORY LOG ================= */

const historySchema = new mongoose.Schema(
  {
    action: {
      type: String,
      default: "",
    },

    comment: {
      type: String,
      default: "",
    },

    by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

/* ================= GIFT PACKAGE ITEM ================= */

const packageItemSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    productName: {
      type: String,
      trim: true,
      required: true,
    },
    category: {
      type: String,
      trim: true,
      default: "",
    },
    brandingMethod: {
      type: String,
      trim: true,
      default: "None",
    },
    // Server-computed indicative prices (never trusted from client)
    indicativeUnitPrice: {
      type: Number,
      default: 0,
    },
    indicativeBrandingCost: {
      type: Number,
      default: 0,
    },
    lineUnitTotal: {
      type: Number,
      default: 0,
    },
  },
  { _id: false }
);

/* ================= ENQUIRY SCHEMA ================= */

const enquirySchema = new mongoose.Schema(
  {
    guestSessionId: { type: String, index: true },
    // ==================================================
    // BASIC LEAD INFORMATION
    // ==================================================

    fullName: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      lowercase: true,
      trim: true,
      default: "",
    },

    phone: {
      type: String,
      required: true,
      trim: true,
    },

    company: {
      type: String,
      trim: true,
      default: "",
    },

    location: {
      type: String,
      trim: true,
      default: "",
    },

    deliveryCity: {
      type: String,
      trim: true,
      default: "",
    },

    // ==================================================
    // REQUIREMENT DETAILS
    // ==================================================

    enquiryType: {
      type: String,
      enum: ["GENERAL", "GIFT_PACKAGE", "CUSTOM_SOURCING"],
      default: "GENERAL",
    },

    lookingFor: {
      type: String,
      trim: true,
      default: "",
    },

    requirement: {
      type: String,
      trim: true,
      default: "",
    },

    quantity: {
      type: Number,
      default: null,
    },

    kitQuantity: {
      type: Number,
      default: null,
    },

    occasion: {
      type: String,
      trim: true,
      default: "",
    },

    customBrandRequest: {
      type: String,
      trim: true,
      default: "",
    },

    neededByDate: {
      type: Date,
      default: null,
    },

    notes: {
      type: String,
      trim: true,
      default: "",
    },

    items: {
      type: [packageItemSchema],
      default: [],
    },

    estimatedPerKit: {
      type: Number,
      default: null,
    },

    estimatedTotal: {
      type: Number,
      default: null,
    },

    pricingDisclaimer: {
      type: String,
      default: "",
    },

    utm: {
      source: { type: String, trim: true, default: "" },
      medium: { type: String, trim: true, default: "" },
      campaign: { type: String, trim: true, default: "" },
      term: { type: String, trim: true, default: "" },
      content: { type: String, trim: true, default: "" },
    },

    requiredBy: {
      type: Date,
      default: null,
    },

    // ==================================================
    // STEP 2 REQUIREMENT DETAILS
    // ==================================================

    overallBudget: {
      type: String,
      default: "",
      trim: true,
    },

    deliveryRequirement: {
      type: String,
      default: "",
      trim: true,
    },

    // ==================================================
    // SOURCE IDENTIFIER
    // ==================================================

    leadSource: {
      type: String,
      enum: ["WEBSITE", "SELF", "DIGITAL"],
      default: "WEBSITE",
    },

    // ==================================================
    // LEAD FLOW STATUS
    // ==================================================

    status: {
      type: String,
      enum: [
        "PENDING",
        "ACTIVE",
        "CONFIRMED",
        "COMPLETED",
        "CANCELLED",
      ],
      default: "PENDING",
      uppercase: true,
      trim: true,
    },

    finalStatus: {
      type: String,
      enum: [
        "IN_PROCESS",
        "NOT_INTERESTED",
        "CONVERTED",
      ],
      default: "IN_PROCESS",
    },

    // ==================================================
    // CALL TRACKING
    // ==================================================

    callStatus: {
      type: String,
      enum: [
        "CONNECTED",
        "DNP",
        "WRONG_NUMBER",
        "CALL_BACK",
      ],
      default: "DNP",
    },

    subStatus: {
      type: String,
      enum: [
        "PROSPECT",
        "NON_PROSPECT",
      ],
      default: "PROSPECT",
    },

    // ==================================================
    // ASSIGNMENT
    // ==================================================

    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    // ==================================================
    // COMMUNICATION
    // ==================================================

    communications: {
      type: [communicationSchema],
      default: [],
    },

    // ==================================================
    // ACTIVITY HISTORY
    // ==================================================

    history: {
      type: [historySchema],
      default: [],
    },

    // ==================================================
    // DUPLICATE FLAG
    // ==================================================

    isDuplicate: {
      type: Boolean,
      default: false,
    },
  },

  {
    timestamps: true,
  }
);

export const enquiryTransitions = {
  PENDING: ["ACTIVE", "CANCELLED"],
  ACTIVE: ["CONFIRMED", "CANCELLED", "PENDING"],
  CONFIRMED: ["COMPLETED", "CANCELLED"],
  COMPLETED: ["CANCELLED"],
  CANCELLED: [],
};

enquirySchema.index({ assignedTo: 1, createdAt: -1 });
enquirySchema.add(scoreFields);
enquirySchema.index({ leadTemperature: 1, createdAt: -1 });

export default mongoose.model("Enquiry", enquirySchema);