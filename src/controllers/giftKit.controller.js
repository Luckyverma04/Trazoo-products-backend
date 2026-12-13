import { log } from "../utils/logger.js";
import Product from "../models/product.model.js";
import cloudinary from "../config/cloudinary.js";
import fs from "fs";
import mongoose from "mongoose";
import {
  kitLinePrice,
} from "../utils/pricing.js";

/* =======================
   CONSTANTS - UPDATED TO MATCH FRONTEND
======================= */
const ALLOWED_CATEGORIES = [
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
];

/* =======================
   PRODUCT APIs (ADMIN)
======================= */

// ✅ Create Product
function parseBudgets(value) {
  if (value == null || value === "") return [];
  try {
    const values = typeof value === "string" ? JSON.parse(value) : value;
    if (!Array.isArray(values) || values.some(tag => !Number.isFinite(Number(tag)) || Number(tag) <= 0)) return null;
    return [...new Set(values.map(Number))];
  } catch {
    return null;
  }
}

export const createProduct = async (req, res) => {
  try {
    const {
      name,
      description,
      shortDescription,
      category,
      subCategory,
      brand,
      unitPrice,
      brandingPrice,
      minOrderQty,
      moq,
      customBrandingMOQ,
      brandingSupported,
      budgetTags,
      occasionTags,
      dispatchSla,
      pricingTiers,
      customizationMethods,
      hsnCode,
      gstRate,
      spec,
      useCases,
    } = req.body;

    const budgets = parseBudgets(budgetTags);
    if (!budgets || typeof name !== "string" || !name.trim()) {
      if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(400).json({ message: "Provide a product name and valid budget tags." });
    }
    if (!ALLOWED_CATEGORIES.includes(category)) {
      if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(400).json({
        message: `Invalid category. Allowed: ${ALLOWED_CATEGORIES.join(", ")}`,
      });
    }

    const existing = await Product.findOne({
      name: name.trim(),
      category,
    });

    if (existing) {
      if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      return res.status(400).json({
        message: "Product already exists in this category",
      });
    }

    if (!req.file) {
      return res.status(400).json({ message: "Product image required" });
    }

    const result = await cloudinary.uploader.upload(req.file.path, {
      folder: "products",
    });

    fs.unlinkSync(req.file.path);

    const parseJsonField = (val, fallback) => {
      if (val === undefined || val === null || val === "") return fallback;
      if (typeof val !== "string") return val;
      return JSON.parse(val);
    };

    const product = await Product.create({
      name: name.trim(),
      description: description || shortDescription || "",
      shortDescription: shortDescription || description || "",
      category,
      subCategory: subCategory || "",
      brand: brand || "Multiple Brands Available",
      unitPrice: unitPrice !== undefined && unitPrice !== "" ? Number(unitPrice) : 0,
      brandingPrice: brandingPrice !== undefined && brandingPrice !== "" ? Number(brandingPrice) : 0,
      moq: moq ? Number(moq) : minOrderQty ? Number(minOrderQty) : 25,
      minOrderQty: minOrderQty ? Number(minOrderQty) : moq ? Number(moq) : 25,
      customBrandingMOQ: customBrandingMOQ ? Number(customBrandingMOQ) : null,
      brandingSupported: brandingSupported !== undefined ? brandingSupported : true,
      budgetTags: budgets,
      occasionTags: parseJsonField(occasionTags, []),
      dispatchSla: dispatchSla || "3–5 days",
      pricingTiers: parseJsonField(pricingTiers, []),
      customizationMethods: parseJsonField(customizationMethods, []),
      hsnCode: hsnCode || "",
      gstRate: gstRate !== undefined && gstRate !== "" ? Number(gstRate) : 18,
      images: [result.secure_url],
      spec: spec || null,
      useCases: parseJsonField(useCases, []),
      isActive: true,
    });

    res.status(201).json({
      success: true,
      product,
    });
  } catch (error) {
    if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ message: error.message });
  }
};

// ✅ Get All Products (Admin - Shows both active and inactive)
export const getAllProducts = async (req, res) => {
  try {
    const { search, category, status } = req.query;
    const sort = { createdAt: -1, _id: -1 };
    if (req.query.page === undefined) return res.json(await Product.find({}).sort(sort).lean());
    const page = Math.min(100000, Math.max(1, parseInt(req.query.page, 10) || 1));
    const limit = 24;
    const filter = {};
    if (category) filter.category = String(category);
    if (status === "active" || status === "inactive") filter.isActive = status === "active";
    if (search) {
      const regex = new RegExp(String(search).trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = ["name", "category", "description", "sku"].map(field => ({ [field]: regex }));
    }
    const [products, total] = await Promise.all([
      Product.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
      Product.countDocuments(filter),
    ]);
    res.json({ products, total, page, totalPages: Math.max(1, Math.ceil(total / limit)) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Helper to parse multi-value query params (?category=A&category=B or ?category=A,B)
const parseMultiParam = (raw) => {
  if (!raw) return [];
  const arr = Array.isArray(raw) ? raw : [raw];
  return arr
    .flatMap((item) => String(item).split(","))
    .map((item) => item.trim())
    .filter(Boolean);
};

// Expand footer/alias occasion terms so both legacy links and new tags match
const expandOccasionAliases = (occasions) => {
  const aliasMap = {
    festive: ["Festive", "Diwali", "New Year", "Festive & Diwali"],
    diwali: ["Diwali", "Festive", "Festive & Diwali"],
    "festive & diwali": ["Festive & Diwali", "Diwali", "Festive"],
    "client gifting": ["Client Gift", "Client gifting"],
    "client gift": ["Client Gift", "Client gifting"],
    institutional: ["Institutional", "Institutional Gifting"],
    "institutional gifting": ["Institutional", "Institutional Gifting"],
  };

  const expanded = new Set();
  for (const occ of occasions) {
    const mapped = aliasMap[occ.toLowerCase()];
    if (mapped) {
      mapped.forEach((m) => expanded.add(m));
    } else {
      expanded.add(occ);
    }
  }
  return Array.from(expanded);
};

const CORE_CATEGORY_ORDER = [
  "Apparel",
  "Drinkware",
  "Electronics & Tech",
  "Stationery",
  "Wellness",
  "Travel",
  "Bags",
  "Home & Appliances",
  "Food & Hampers",
  "Awards & Recognition",
];

const SECONDARY_CATEGORY_ORDER = ["Event Merchandise", "Packaging"];

// Low-cost packaging/carry items pushed behind flagship SKUs in curated order
const PACKAGING_SUBCATEGORY_RE =
  /packaging|mailer|carton|pouch|carry bag|tissue|tube|sleeve/i;

/** Deterministic Mulberry32 PRNG for reproducible per-session/window rotation. */
const createSeededRng = (seed) => {
  let state = (Number(seed) || 1) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** Fisher-Yates shuffle returning a new array using the supplied RNG. */
const shuffleWithRng = (list, rng) => {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

/** Round-robin interleave across an ordered list of category buckets. */
const interleaveBuckets = (buckets, order) => {
  const result = [];
  const cursors = new Map(order.map((cat) => [cat, 0]));
  let remaining = true;

  while (remaining) {
    remaining = false;
    for (const cat of order) {
      const items = buckets.get(cat);
      const idx = cursors.get(cat) || 0;
      if (items && idx < items.length) {
        result.push(items[idx]);
        cursors.set(cat, idx + 1);
        if (idx + 1 < items.length) remaining = true;
      }
    }
  }
  return result;
};

/**
 * Curate default product order: rotate within each category, interleave flagship
 * gifting categories upfront, and defer Packaging/low-cost mailers after core items.
 */
const buildCuratedProductMix = (products, seedInput) => {
  const rng = createSeededRng(seedInput);
  const coreBuckets = new Map();
  const secondaryBuckets = new Map();

  for (const product of products) {
    const cat = product.category || "Other";
    const isDeferredPackaging =
      cat === "Packaging" ||
      (cat === "Bags" && PACKAGING_SUBCATEGORY_RE.test(product.subCategory || ""));
    const targetMap =
      isDeferredPackaging || SECONDARY_CATEGORY_ORDER.includes(cat)
        ? secondaryBuckets
        : coreBuckets;

    if (!targetMap.has(cat)) targetMap.set(cat, []);
    targetMap.get(cat).push(product);
  }

  for (const [cat, items] of coreBuckets.entries()) {
    coreBuckets.set(cat, shuffleWithRng(items, rng));
  }
  for (const [cat, items] of secondaryBuckets.entries()) {
    secondaryBuckets.set(cat, shuffleWithRng(items, rng));
  }

  const extraCoreCats = [...coreBuckets.keys()].filter(
    (cat) => !CORE_CATEGORY_ORDER.includes(cat)
  );
  const coreOrder = [...CORE_CATEGORY_ORDER, ...extraCoreCats];

  const extraSecondaryCats = [...secondaryBuckets.keys()].filter(
    (cat) => !SECONDARY_CATEGORY_ORDER.includes(cat)
  );
  const secondaryOrder = [...SECONDARY_CATEGORY_ORDER, ...extraSecondaryCats];

  return [
    ...interleaveBuckets(coreBuckets, coreOrder),
    ...interleaveBuckets(secondaryBuckets, secondaryOrder),
  ];
};

// ✅ Get Active Products Only (Frontend - supports search & B2B filters)
export const getActiveProducts = async (req, res) => {
  try {
    const { q, budget, minPrice, maxPrice, moq, sort, seed, page, limit } = req.query;
    const categories = parseMultiParam(req.query.category);
    const occasions = expandOccasionAliases([
      ...parseMultiParam(req.query.occasion),
      ...parseMultiParam(req.query.bestFor),
    ]);

    const filter = { isActive: true };

    if (categories.length > 0) {
      filter.category = { $in: categories };
    }

    if (occasions.length > 0) {
      filter.$and = filter.$and || [];
      filter.$and.push({
        $or: [
          { occasionTags: { $in: occasions } },
          { useCases: { $in: occasions } },
        ],
      });
    }

    // Budget range filter on denormalized minUnitPrice
    const budgetBands = parseMultiParam(budget);
    const priceConditions = [];

    for (const band of budgetBands) {
      if (band === "under-500") {
        priceConditions.push({ minUnitPrice: { $lte: 499 } });
      } else if (band === "500-1500") {
        priceConditions.push({ minUnitPrice: { $gte: 500, $lte: 1500 } });
      } else if (band === "1500-3000") {
        priceConditions.push({ minUnitPrice: { $gte: 1501, $lte: 3000 } });
      } else if (band === "3000-plus") {
        priceConditions.push({ minUnitPrice: { $gte: 3001 } });
      } else if (band === "500-1000") {
        priceConditions.push({ minUnitPrice: { $gte: 500, $lte: 1000 } });
      } else if (band === "1000-2500") {
        priceConditions.push({ minUnitPrice: { $gte: 1001, $lte: 2500 } });
      } else if (band === "2500-plus") {
        priceConditions.push({ minUnitPrice: { $gte: 2501 } });
      }
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      const range = {};
      if (minPrice !== undefined && minPrice !== "") range.$gte = Number(minPrice);
      if (maxPrice !== undefined && maxPrice !== "") range.$lte = Number(maxPrice);
      if (Object.keys(range).length > 0) {
        priceConditions.push({ minUnitPrice: range });
      }
    }

    if (priceConditions.length > 0) {
      filter.$and = filter.$and || [];
      filter.$and.push({ $or: priceConditions });
    }

    // MOQ filter (e.g. moq=25 returns products with minMoq <= 25)
    if (moq !== undefined && moq !== "") {
      const maxMoq = Number(moq);
      if (Number.isFinite(maxMoq) && maxMoq > 0) {
        filter.minMoq = { $lte: maxMoq };
      }
    }

    const sortMode = String(sort || "curated").trim().toLowerCase();

    // Pagination params:
    // - page=1, limit=20 (default on first load)
    // - subsequent "Load more": limit=10
    // - max limit=60, overall catalog cap ~60
    const pageNum = Math.max(1, parseInt(page) || 1);
    const limitNum = Math.min(60, Math.max(1, parseInt(limit) || (pageNum === 1 ? 20 : 10)));
    const skip = (pageNum - 1) * limitNum;

    // Projection for lean queries (only fields needed by ProductRange/ProductCard)
    const projection = {
      name: 1,
      shortDescription: 1,
      category: 1,
      subCategory: 1,
      brand: 1,
      images: 1,
      minUnitPrice: 1,
      minMoq: 1,
      dispatchSla: 1,
      customizationMethods: 1,
      pricingTiers: 1,
      occasionTags: 1,
      useCases: 1,
      budgetTags: 1,
      isActive: 1,
      slug: 1,
    };

    // Cap the overall matching set to ~60 items for a single catalog session
    const MAX_OVERALL_RESULTS = 60;

    const sorts = new Map([
      ["price_asc", { minUnitPrice: 1, createdAt: -1 }],
      ["price_desc", { minUnitPrice: -1, createdAt: -1 }],
      ["moq_asc", { minMoq: 1, minUnitPrice: 1 }],
      ["newest", { createdAt: -1 }],
    ]);
    const explicitSort = sorts.get(sortMode);
    const search = String(q || "").trim();

    async function queryCatalog(match, ranked) {
      const sort = explicitSort || (ranked ? { searchScore: { $meta: "textScore" } } : { createdAt: 1 });
      const fields = ranked ? { ...projection, searchScore: { $meta: "textScore" } } : projection;
      if (explicitSort) {
        const [result] = await Product.aggregate([
          { $match: match },
          { $sort: { ...sort, _id: 1 } },
          { $limit: MAX_OVERALL_RESULTS },
          { $facet: {
            products: [{ $skip: skip }, { $limit: limitNum }, { $project: projection }],
            count: [{ $count: "total" }],
          } },
        ]);
        return { products: result.products, total: result.count[0]?.total || 0 };
      }
      const products = await Product.find(match, fields).sort({ ...sort, _id: 1 }).limit(MAX_OVERALL_RESULTS).lean();
      return { products, total: products.length };
    }

    let result;
    if (search) {
      try {
        result = await queryCatalog({ ...filter, $text: { $search: search } }, true);
      } catch (error) {
        if (error.code !== 27 && !/text index required/i.test(error.message)) throw error;
      }
      if (!result?.total) {
        const escaped = search
          .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const regex = new RegExp(escaped, "i");
        filter.$and = filter.$and || [];
        filter.$and.push({
          $or: [
            { name: regex },
            { shortDescription: regex },
            { description: regex },
            { category: regex },
            { subCategory: regex },
            { brand: regex },
            { occasionTags: regex },
          ],
        });
        result = await queryCatalog(filter, false);
      }
    } else {
      result = await queryCatalog(filter, false);
    }
    const { products: rawProducts, total } = result;
    if (explicitSort) {
      const totalPages = Math.ceil(total / limitNum);
      return res.json({ products: rawProducts, total, page: pageNum, limit: limitNum, totalPages, hasMore: pageNum < totalPages });
    }
    const parsedSeed = Number(seed);
    const effectiveSeed =
      sortMode === "shuffle"
        ? Date.now() ^ Math.floor(Math.random() * 1e9)
        : Number.isFinite(parsedSeed) && parsedSeed > 0
        ? parsedSeed
        : Math.floor(Date.now() / (30 * 60 * 1000)) + 1;

    const curated = buildCuratedProductMix(rawProducts, effectiveSeed);
    // Apply pagination to curated results (already capped at MAX_OVERALL_RESULTS)
    const paginated = curated.slice(skip, skip + limitNum);
    const cappedTotal = Math.min(total, MAX_OVERALL_RESULTS);
    const totalPages = Math.ceil(cappedTotal / limitNum);
    const hasMore = pageNum < totalPages;

    res.json({
      products: paginated,
      total: cappedTotal,
      page: pageNum,
      limit: limitNum,
      totalPages,
      hasMore,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Get Single Active Product by ID or Slug
export const getProductByIdOrSlug = async (req, res) => {
  try {
    const { idOrSlug } = req.params;
    const query = mongoose.Types.ObjectId.isValid(idOrSlug)
      ? { _id: idOrSlug, isActive: true }
      : { slug: idOrSlug, isActive: true };

    const product = await Product.findOne(query);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* =======================
   USER TOOL APIs
======================= */

// ✅ Get Products by Budget
export const getProductsByBudget = async (req, res) => {
  try {
    const budget = Number(req.params.budget);

    const products = await Product.find({
      isActive: true,
      budgetTags: { $in: [budget] },
    });

    res.json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Get Products by Category + Budget
export const getProductsByCategoryAndBudget = async (req, res) => {
  try {
    const { budget, category } = req.query;

    if (!ALLOWED_CATEGORIES.includes(category)) {
      return res.status(400).json({ message: "Invalid category" });
    }

    const products = await Product.find({
      isActive: true,
      category,
      budgetTags: { $in: [Number(budget)] },
    });

    res.json(products);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Upload Brand Logo
export const uploadBrandLogo = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Logo file required" });
    }

    const result = await cloudinary.uploader.upload(req.file.path, {
      folder: "brand-logos",
    });

    fs.unlinkSync(req.file.path);

    res.json({
      success: true,
      logoUrl: result.secure_url,
    });
  } catch (error) {
    if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
    res.status(500).json({ message: error.message });
  }
};

// ✅ Update Product
// ✅ Update Product - COMPLETE VERSION WITH IMAGE HANDLING
export const updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      if (req.file?.path && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      return res.status(404).json({ message: "Product not found" });
    }

    const {
      name,
      description,
      shortDescription,
      category,
      subCategory,
      brand,
      unitPrice,
      brandingPrice,
      minOrderQty,
      moq,
      customBrandingMOQ,
      brandingSupported,
      budgetTags,
      occasionTags,
      dispatchSla,
      pricingTiers,
      customizationMethods,
      hsnCode,
      gstRate,
      spec,
      useCases,
    } = req.body;

    // Validate category
    if (category && !ALLOWED_CATEGORIES.includes(category)) {
      return res.status(400).json({
        message: `Invalid category. Allowed: ${ALLOWED_CATEGORIES.join(", ")}`,
      });
    }

    const parseJsonField = (val) =>
      typeof val === "string" ? JSON.parse(val) : val;

    if (name) product.name = name.trim();
    if (description !== undefined) product.description = description;
    if (shortDescription !== undefined) product.shortDescription = shortDescription;
    if (category) product.category = category;
    if (subCategory !== undefined) product.subCategory = subCategory;
    if (brand !== undefined) product.brand = brand;
    if (unitPrice !== undefined && unitPrice !== "") product.unitPrice = Number(unitPrice);
    if (brandingPrice !== undefined && brandingPrice !== "") product.brandingPrice = Number(brandingPrice);
    if (moq !== undefined && moq !== "") product.moq = Number(moq);
    if (minOrderQty !== undefined && minOrderQty !== "") product.minOrderQty = Number(minOrderQty);
    if (customBrandingMOQ !== undefined) {
      product.customBrandingMOQ = customBrandingMOQ ? Number(customBrandingMOQ) : null;
    }
    if (brandingSupported !== undefined) product.brandingSupported = brandingSupported;
    if (dispatchSla !== undefined) product.dispatchSla = dispatchSla;
    if (hsnCode !== undefined) product.hsnCode = hsnCode;
    if (gstRate !== undefined && gstRate !== "") product.gstRate = Number(gstRate);
    if (spec !== undefined) product.spec = spec;
    if (useCases) product.useCases = parseJsonField(useCases);
    if (occasionTags) product.occasionTags = parseJsonField(occasionTags);
    if (pricingTiers) product.pricingTiers = parseJsonField(pricingTiers);
    if (customizationMethods) {
      product.customizationMethods = parseJsonField(customizationMethods);
    }

    if (budgetTags !== undefined) {
      const budgets = parseBudgets(budgetTags);
      if (!budgets) {
        if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        return res.status(400).json({ message: "Invalid budget tags." });
      }
      product.budgetTags = budgets;
    }

    // ✅ Handle image upload if new file provided
    if (req.file) {
      try {
        const result = await cloudinary.uploader.upload(req.file.path, {
          folder: "products",
        });
        product.images = [result.secure_url];
        fs.unlinkSync(req.file.path);
      } catch (uploadError) {
        if (req.file.path && fs.existsSync(req.file.path)) {
          fs.unlinkSync(req.file.path);
        }
        return res.status(500).json({ message: "Image upload failed: " + uploadError.message });
      }
    }

    // Save triggers pre('save') to recompute minUnitPrice & minMoq
    await product.save();

    res.json({
      success: true,
      message: "Product updated successfully!",
      product,
    });
  } catch (error) {
    if (req.file && req.file.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    log("error", "update_product_error", { requestId: req.id, type: error.name });
    res.status(500).json({ message: error.message });
  }
};

// ✅ Toggle Product Status (Active/Inactive)
export const toggleProductStatus = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    product.isActive = !product.isActive;
    await product.save();

    res.json({ success: true, isActive: product.isActive });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ✅ Delete Product
export const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.json({ success: true, message: "Product deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* =======================
   AUTO KIT SUGGESTIONS
======================= */

export const getKitSuggestions = async (req, res) => {
  try {
    const budget = Number(req.query.budget);

    if (!budget || budget <= 0) {
      return res.status(400).json({
        success: false,
        message: "Valid budget is required",
      });
    }

    const quantity = Number(req.query.quantity || 20);
    if (!Number.isSafeInteger(quantity) || quantity < 1 || !Number.isFinite(budget)) {
      return res.status(400).json({ message: "Invalid quantity or budget." });
    }
    const priced = product => {
      const { unitPrice, brandingPrice } = kitLinePrice(product, quantity, req.query);
      return { ...product, unitPrice, brandingPrice };
    };
    const active = await Product.find({ isActive: true }).lean();
    const box = active.find(product => product.category === "Packaging");
    const cost = product => product.unitPrice + product.brandingPrice;
    const products = active.filter(product => product.category !== "Packaging").map(priced)
      .filter(product => cost(product) <= budget).sort((a, b) => cost(a) - cost(b));

    // 3️⃣ Correct category grouping
    const categories = {
      apparel: [],
      stationery: [],
      drinkware: [],
      bags: [],
      electronics: [],
      appliances: [],
      travel: [],
      wellness: [],
      food: [],
      awards: [],
      merchandise: [],
    };

    products.forEach((product) => {
      switch (product.category) {
        case "Apparel":
          categories.apparel.push(product);
          break;
        case "Stationery":
          categories.stationery.push(product);
          break;
        case "Drinkware":
          categories.drinkware.push(product);
          break;
        case "Bags":
          categories.bags.push(product);
          break;
        case "Electronics & Tech":
          categories.electronics.push(product);
          break;
        case "Home & Appliances":
          categories.appliances.push(product);
          break;
        case "Travel":
          categories.travel.push(product);
          break;
        case "Wellness":
          categories.wellness.push(product);
          break;
        case "Food & Hampers":
          categories.food.push(product);
          break;
        case "Awards & Recognition":
          categories.awards.push(product);
          break;
        case "Event Merchandise":
          categories.merchandise.push(product);
          break;
        default:
          break;
      }
    });

    res.status(200).json({
      success: true,
      budget,
      box: box ? priced(box) : null,
      categories,
      note: "Products shown are within selected budget",
    });
  } catch (error) {
    log("error", "kit_suggestion_error", { requestId: req.id, type: error.name });
    res.status(500).json({
      success: false,
      message: "Failed to load kit suggestions",
    });
  }
};

/* =======================
   PRICE PREVIEW API
======================= */

export const calculateKitPrice = async (req, res) => {
  try {
    const { quantity, selectedProducts } = req.body;

    if (!Number.isSafeInteger(Number(quantity)) || quantity < 20 || !Array.isArray(selectedProducts) ||
        !selectedProducts.length || selectedProducts.some(item => !mongoose.isObjectIdOrHexString(item?.productId))) {
      return res.status(400).json({ message: "Select valid products and a quantity of at least 20." });
    }

    let perKitPrice = 0;
    const pricingBreakup = [];

    for (const item of selectedProducts) {
      const product = await Product.findOne({ _id: item.productId, isActive: true });

      if (!product) {
        return res
          .status(404)
          .json({ message: "Selected product not found" });
      }

      const { minimum, total: itemPrice } = kitLinePrice(product, quantity, item);
      if (quantity < minimum) {
        return res.status(400).json({ message: `${product.name} requires minimum order of ${minimum}` });
      }

      perKitPrice += itemPrice;

      pricingBreakup.push({
        productId: product._id,
        name: product.name,
        category: product.category,
        price: itemPrice,
      });
    }

    const totalPrice = perKitPrice * quantity;

    res.json({
      success: true,
      perKitPrice,
      totalPrice,
      pricingBreakup,
      note: "GST will be applicable separately",
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

