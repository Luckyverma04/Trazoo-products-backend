import mongoose from "mongoose";

const pricingTierSchema = new mongoose.Schema(
  {
    minQty: {
      type: Number,
      required: true,
      min: 1,
    },
    maxQty: {
      type: Number,
      default: null,
    },
    indicativeUnitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const customizationMethodSchema = new mongoose.Schema(
  {
    method: {
      type: String,
      required: true,
      trim: true,
    },
    indicativeCostPerUnit: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
  },
  { _id: false }
);

function slugify(value = "") {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const productSchema = new mongoose.Schema(
  {
    // Core info
    name: {
      type: String,
      required: true,
      trim: true,
    },

    slug: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
      sparse: true,
    },

    category: {
      type: String,
      enum: [
        "Apparel",
        "Drinkware",
        "Stationery",
        "Bags",
        "Electronics & Tech",
        "Home & Appliances",
        "Travel",
        "Wellness",
        "Food & Hampers",
        "Awards & Recognition",
        "Event Merchandise",
        "Packaging",
      ],
      required: true,
    },

    subCategory: {
      type: String,
      trim: true,
      default: "",
    },

    brand: {
      type: String,
      trim: true,
      default: "Multiple Brands Available",
    },

    images: {
      type: [String],
      default: [],
    },

    shortDescription: {
      type: String,
      trim: true,
      default: "",
    },

    // Kept for backward compatibility with existing admin/kit tools
    description: {
      type: String,
      trim: true,
      default: "",
    },

    occasionTags: {
      type: [String],
      default: [],
    },

    // B2B fields
    moq: {
      type: Number,
      default: 25,
      min: 1,
    },

    dispatchSla: {
      type: String,
      trim: true,
      default: "3–5 days",
    },

    // Single source of truth for indicative base unit pricing
    pricingTiers: {
      type: [pricingTierSchema],
      default: [],
    },

    customizationMethods: {
      type: [customizationMethodSchema],
      default: [],
    },

    hsnCode: {
      type: String,
      trim: true,
      default: "",
    },

    gstRate: {
      type: Number,
      default: 18,
      min: 0,
      max: 28,
    },

    // Denormalized fields for fast filtering & sorting (auto-updated in pre('save'))
    minUnitPrice: {
      type: Number,
      default: 0,
      index: true,
    },

    minMoq: {
      type: Number,
      default: 25,
      index: true,
    },

    // Legacy / backward-compatible fields
    unitPrice: {
      type: Number,
      default: 0,
    },

    brandingPrice: {
      type: Number,
      default: 0,
    },

    minOrderQty: {
      type: Number,
      default: 25,
    },

    customBrandingMOQ: {
      type: Number,
      default: null,
    },

    brandingSupported: {
      type: Boolean,
      default: true,
    },

    budgetTags: [
      {
        type: Number,
      },
    ],

    spec: {
      type: String,
      default: null,
    },

    useCases: [
      {
        type: String,
      },
    ],

    // Status
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

// Text index for clean search across product catalog
productSchema.index({
  name: "text",
  shortDescription: "text",
  description: "text",
  category: "text",
  subCategory: "text",
  brand: "text",
  occasionTags: "text",
});

productSchema.index({ category: 1, isActive: 1 });
productSchema.index({ occasionTags: 1 });
// Compound indexes for common query patterns in getActiveProducts
productSchema.index({ isActive: 1, category: 1, minUnitPrice: 1 });
productSchema.index({ isActive: 1, category: 1, minMoq: 1 });
productSchema.index({ isActive: 1, minUnitPrice: 1, createdAt: -1 });
productSchema.index({ isActive: 1, minMoq: 1, minUnitPrice: 1 });
productSchema.index({ isActive: 1, createdAt: -1 });
productSchema.index({ isActive: 1, occasionTags: 1, minUnitPrice: 1 });
productSchema.index({ isActive: 1, category: 1, occasionTags: 1, minUnitPrice: 1 });
productSchema.index({ isActive: 1, budgetTags: 1 });
productSchema.index({ isActive: 1, budgetTags: 1, minUnitPrice: 1 });

productSchema.pre("save", function (next) {
  // Auto-generate slug when missing
  if (!this.slug && this.name) {
    this.slug = slugify(this.name);
  }

  // Keep shortDescription & description mutually populated
  if (!this.shortDescription && this.description) {
    this.shortDescription = this.description;
  } else if (!this.description && this.shortDescription) {
    this.description = this.shortDescription;
  }

  // Keep moq & minOrderQty in sync
  if (this.moq != null && (this.minOrderQty == null || this.isModified("moq"))) {
    this.minOrderQty = this.moq;
  } else if (this.minOrderQty != null && this.moq == null) {
    this.moq = this.minOrderQty;
  }

  // Sort pricingTiers ascending and compute denormalized minUnitPrice / minMoq
  if (Array.isArray(this.pricingTiers) && this.pricingTiers.length > 0) {
    this.pricingTiers.sort((a, b) => a.minQty - b.minQty);

    const prices = this.pricingTiers
      .map((tier) => Number(tier.indicativeUnitPrice))
      .filter((price) => Number.isFinite(price) && price >= 0);

    const tierMinQtys = this.pricingTiers
      .map((tier) => Number(tier.minQty))
      .filter((qty) => Number.isFinite(qty) && qty > 0);

    this.minUnitPrice = prices.length > 0 ? Math.min(...prices) : 0;

    const baseMoq = Number(this.moq || this.minOrderQty || 0);
    const lowestTierMoq = tierMinQtys.length > 0 ? Math.min(...tierMinQtys) : 0;
    this.minMoq =
      baseMoq > 0 && lowestTierMoq > 0
        ? Math.min(baseMoq, lowestTierMoq)
        : baseMoq || lowestTierMoq || 25;

    // Keep legacy unitPrice populated if unset or zero
    if (!this.unitPrice || this.unitPrice <= 0) {
      this.unitPrice = this.minUnitPrice;
    }
  } else {
    const fallbackPrice = Number(this.unitPrice || 0);
    this.minUnitPrice = Number.isFinite(fallbackPrice) ? fallbackPrice : 0;
    this.minMoq = Number(this.moq || this.minOrderQty || 25);
  }

  next();
});

export default mongoose.model("Product", productSchema);
