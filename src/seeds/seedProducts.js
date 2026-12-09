import dotenv from "dotenv";
import mongoose from "mongoose";
import Product from "../models/product.model.js";

dotenv.config();

const SAMPLE_PRODUCTS = [
  // =====================================================
  // REAL SUPPLY SHEET PRODUCTS (#1 – #14)
  // =====================================================
  {
    name: "Agaro Royal Drip Coffee Maker 750W",
    slug: "agaro-royal-drip-coffee-maker-750w",
    category: "Home & Appliances",
    subCategory: "Coffee Makers",
    brand: "Agaro",
    images: [
      "/images/products/agaro-royal-drip-coffee-maker-750w.png",
    ],
    shortDescription:
      "750W 5-cup drip coffee maker with reusable mesh filter, borosilicate carafe, and anti-drip warming plate for executive & festive gifting.",
    occasionTags: ["Festive & Diwali", "Diwali", "New Year", "Client Gift", "Rewards"],
    moq: 50,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 1450 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 1410 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 1350 },
    ],
    customizationMethods: [
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 35 },
      { method: "UV Print", indicativeCostPerUnit: 45 },
      { method: "Custom Greeting Card", indicativeCostPerUnit: 15 },
    ],
    hsnCode: "85167100",
    gstRate: 18,
    spec: "750W, 600 ml Glass Carafe, Keep-Warm",
    brandingPrice: 35,
    budgetTags: [1500],
  },
  {
    name: "Wonderchef Air Fryer",
    slug: "wonderchef-air-fryer",
    category: "Home & Appliances",
    subCategory: "Kitchen Appliances",
    brand: "Wonderchef",
    images: [
      "/images/products/wonderchef-air-fryer.png",
    ],
    shortDescription:
      "Compact oil-free rapid air circulation fryer with temperature control and non-stick crisper basket — high-perceived-value festive & milestone gift.",
    occasionTags: ["Festive & Diwali", "Diwali", "Rewards", "Client Gift"],
    moq: 50,
    dispatchSla: "5–7 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 2150 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 2090 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 1990 },
    ],
    customizationMethods: [
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 45 },
      { method: "Custom Greeting Card", indicativeCostPerUnit: 15 },
    ],
    hsnCode: "85167990",
    gstRate: 18,
    spec: "Rapid Air Tech, Non-Stick Basket",
    brandingPrice: 45,
    budgetTags: [2000],
  },
  {
    name: "American Tourister Alvin RT Trolley Luggage",
    slug: "american-tourister-alvin-rt-trolley-luggage",
    category: "Travel",
    subCategory: "Luggage",
    brand: "American Tourister",
    images: [
      "/images/products/american-tourister-alvin-rt-trolley-luggage.png",
    ],
    shortDescription:
      "Branded 360° 4-wheel cabin trolley with number lock and telescopic handle — ideal for milestone awards, dealer schemes, and VIP client gifting.",
    occasionTags: ["Rewards", "Client Gift", "Festive & Diwali", "Diwali"],
    moq: 50,
    dispatchSla: "5–7 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 2580 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 2510 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 2390 },
    ],
    customizationMethods: [
      { method: "Custom Luggage Tag", indicativeCostPerUnit: 40 },
      { method: "Metal Logo Plate", indicativeCostPerUnit: 65 },
    ],
    hsnCode: "42021220",
    gstRate: 18,
    spec: "Cabin Spinner, Number Lock",
    brandingPrice: 55,
    budgetTags: [2000],
  },
  {
    name: "Borosil Nutrifresh NB07 Juicer & Smoothie Maker",
    slug: "borosil-nutrifresh-nb07-juicer-smoothie-maker",
    category: "Home & Appliances",
    subCategory: "Blenders & Juicers",
    brand: "Borosil",
    images: [
      "/images/products/borosil-nutrifresh-nb07-juicer-smoothie-maker.png",
    ],
    shortDescription:
      "High-speed Borosil nutri-blender with stainless steel blades and travel sipper jars for healthy desk and home routines.",
    occasionTags: ["Festive & Diwali", "Diwali", "New Year", "Rewards", "Client Gift"],
    moq: 50,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 1830 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 1780 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 1690 },
    ],
    customizationMethods: [
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 40 },
      { method: "Custom Greeting Card", indicativeCostPerUnit: 15 },
    ],
    hsnCode: "85094090",
    gstRate: 18,
    spec: "Copper Motor, Dual Blending Jars",
    brandingPrice: 40,
    budgetTags: [1500, 2000],
  },
  {
    name: "Lifelong LLOT10A 10 Litre Oven (OTG)",
    slug: "lifelong-llot10a-10l-oven-otg",
    category: "Home & Appliances",
    subCategory: "Kitchen Appliances",
    brand: "Lifelong",
    images: [
      "/images/products/lifelong-llot10a-10l-oven-otg.png",
    ],
    shortDescription:
      "10L compact OTG oven with temperature dial, 60-minute timer, and baking tray — popular Diwali & employee milestone appliance.",
    occasionTags: ["Festive & Diwali", "Diwali", "Rewards", "Client Gift"],
    moq: 50,
    dispatchSla: "5–7 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 1850 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 1800 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 1720 },
    ],
    customizationMethods: [
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 45 },
      { method: "Custom Greeting Card", indicativeCostPerUnit: 15 },
    ],
    hsnCode: "85166090",
    gstRate: 18,
    spec: "10 Litre, 800W, Quartz Heaters",
    brandingPrice: 45,
    budgetTags: [1500, 2000],
  },
  {
    name: "Borosil Handheld Garment Steamer GS03",
    slug: "borosil-handheld-garment-steamer-gs03",
    category: "Home & Appliances",
    subCategory: "Home Care",
    brand: "Borosil",
    images: [
      "/images/products/borosil-handheld-garment-steamer-gs03.png",
    ],
    shortDescription:
      "Fast-heat portable vertical garment steamer safe on formals, kurtas, and travel wear — thoughtful executive and festive gift.",
    occasionTags: ["Festive & Diwali", "Diwali", "Client Gift", "Rewards", "New Year"],
    moq: 50,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 1920 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 1865 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 1780 },
    ],
    customizationMethods: [
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 40 },
      { method: "Custom Greeting Card", indicativeCostPerUnit: 15 },
    ],
    hsnCode: "85167990",
    gstRate: 18,
    spec: "Quick Heat-Up, Detachable Tank",
    brandingPrice: 40,
    budgetTags: [1500, 2000],
  },
  {
    name: "Pigeon Electric Kettle",
    slug: "pigeon-electric-kettle",
    category: "Home & Appliances",
    subCategory: "Electric Kettles",
    brand: "Pigeon",
    images: [
      "/images/products/pigeon-electric-kettle.png",
    ],
    shortDescription:
      "Stainless steel rapid-boil electric kettle with auto shut-off and 360° swivel base, trusted for large-scale Diwali & institutional batches.",
    occasionTags: ["Festive & Diwali", "Diwali", "New Year", "Rewards", "Onboarding", "Institutional"],
    moq: 50,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 1630 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 1585 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 1495 },
    ],
    customizationMethods: [
      { method: "Laser Engraving", indicativeCostPerUnit: 35 },
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 35 },
    ],
    hsnCode: "85167990",
    gstRate: 18,
    spec: "SS Body, Auto Cut-Off, 360° Base",
    brandingPrice: 35,
    budgetTags: [1500],
  },
  {
    name: "Lavie Premium Tote Bag",
    slug: "lavie-premium-tote-bag",
    category: "Bags",
    subCategory: "Totes & Handbags",
    brand: "Lavie",
    images: [
      "/images/products/lavie-premium-tote-bag.png",
    ],
    shortDescription:
      "Structured Lavie faux-leather work tote with roomy zip compartments and refined metal hardware for client & leadership gifting.",
    occasionTags: ["Client Gift", "Rewards", "Festive & Diwali", "Diwali", "Events"],
    moq: 50,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 1860 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 1815 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 1720 },
    ],
    customizationMethods: [
      { method: "Custom Luggage Tag", indicativeCostPerUnit: 35 },
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 40 },
    ],
    hsnCode: "42022290",
    gstRate: 18,
    spec: "Vegan Leather, Zip Top Closure",
    brandingPrice: 40,
    budgetTags: [1500, 2000],
  },
  {
    name: "Zebronics Wireless Charger",
    slug: "zebronics-wireless-charger",
    category: "Electronics & Tech",
    subCategory: "Chargers & Hubs",
    brand: "Zebronics",
    images: [
      "/images/products/zebronics-wireless-charger.png",
    ],
    shortDescription:
      "Sleek Zebronics Qi fast wireless charging pad with over-voltage protection and Type-C input for modern hybrid work desks.",
    occasionTags: ["Onboarding", "Client Gift", "New Year", "Events"],
    moq: 50,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 1100 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 1060 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 990 },
    ],
    customizationMethods: [
      { method: "UV Print", indicativeCostPerUnit: 35 },
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 25 },
    ],
    hsnCode: "85044090",
    gstRate: 18,
    spec: "Qi Fast Charge, Type-C Input",
    brandingPrice: 35,
    budgetTags: [1000],
  },
  {
    name: "Butterfly Turbo + Pro Induction Cooktop",
    slug: "butterfly-turbo-pro-induction-cooktop",
    category: "Home & Appliances",
    subCategory: "Kitchen Appliances",
    brand: "Butterfly",
    images: [
      "/images/products/butterfly-turbo-pro-induction-cooktop.png",
    ],
    shortDescription:
      "High-efficiency micro-crystal glass induction cooktop with preset Indian cooking modes — proven favourite for Diwali & channel incentives.",
    occasionTags: ["Festive & Diwali", "Diwali", "Rewards", "Client Gift"],
    moq: 50,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 1640 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 1590 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 1510 },
    ],
    customizationMethods: [
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 40 },
      { method: "Custom Greeting Card", indicativeCostPerUnit: 15 },
    ],
    hsnCode: "85166010",
    gstRate: 18,
    spec: "Micro-Crystal Glass, Preset Modes",
    brandingPrice: 40,
    budgetTags: [1500],
  },
  {
    name: "Mixed Dry Fruits Gift Pack (300g Classic)",
    slug: "mixed-dry-fruits-gift-pack-300g-classic",
    category: "Food & Hampers",
    subCategory: "Dry Fruit Packs",
    brand: "Trazoo Curated",
    images: [
      "/images/products/mixed-dry-fruits-gift-pack-300g-classic.png",
    ],
    shortDescription:
      "300g classic festive pack of California almonds, W240 cashews, pistachios, and golden raisins with custom company branding sleeve.",
    occasionTags: ["Festive & Diwali", "Diwali", "New Year", "Client Gift", "Institutional"],
    moq: 50,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 640 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 615 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 580 },
    ],
    customizationMethods: [
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 25 },
      { method: "Gold Foil Stamping", indicativeCostPerUnit: 35 },
      { method: "Custom Greeting Card", indicativeCostPerUnit: 15 },
    ],
    hsnCode: "20081920",
    gstRate: 5,
    spec: "300g Assorted Dry Fruits, 5% GST",
    brandingPrice: 25,
    budgetTags: [500, 750],
  },
  {
    name: "Mixed Dry Fruits Gift Box (200g Premium Jar)",
    slug: "mixed-dry-fruits-gift-box-200g-premium-jar",
    category: "Food & Hampers",
    subCategory: "Dry Fruit Packs",
    brand: "Trazoo Curated",
    images: [
      "/images/products/mixed-dry-fruits-gift-box-200g-premium-jar.png",
    ],
    shortDescription:
      "200g airtight premium glass-jar assortment of roasted & salted dry fruits inside a custom-branded festive rigid box.",
    occasionTags: ["Festive & Diwali", "Diwali", "New Year", "Client Gift"],
    moq: 50,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 660 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 635 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 595 },
    ],
    customizationMethods: [
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 25 },
      { method: "Gold Foil Stamping", indicativeCostPerUnit: 35 },
      { method: "Custom Greeting Card", indicativeCostPerUnit: 15 },
    ],
    hsnCode: "20081920",
    gstRate: 5,
    spec: "200g Premium Jar Box, 5% GST",
    brandingPrice: 25,
    budgetTags: [500, 750],
  },
  {
    name: "Mixed Dry Fruits Luxury Gift Hamper (300g)",
    slug: "mixed-dry-fruits-luxury-gift-hamper-300g",
    category: "Food & Hampers",
    subCategory: "Dry Fruit Packs",
    brand: "Trazoo Curated",
    images: [
      "/images/products/mixed-dry-fruits-luxury-gift-hamper-300g.png",
    ],
    shortDescription:
      "300g luxury rigid-box dry fruit hamper with premium roasted almonds, cashews, pistachios, and gold-foiled corporate message card.",
    occasionTags: ["Festive & Diwali", "Diwali", "Client Gift", "New Year", "Rewards"],
    moq: 50,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 715 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 685 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 645 },
    ],
    customizationMethods: [
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 30 },
      { method: "Gold Foil Stamping", indicativeCostPerUnit: 40 },
      { method: "Custom Greeting Card", indicativeCostPerUnit: 15 },
    ],
    hsnCode: "20081920",
    gstRate: 5,
    spec: "300g Luxury Rigid Hamper, 5% GST",
    brandingPrice: 30,
    budgetTags: [750],
  },
  {
    name: "Eco Khadi Hand Bag",
    slug: "eco-khadi-hand-bag",
    category: "Bags",
    subCategory: "Eco & Conference Bags",
    brand: "Trazoo Curated",
    images: [
      "/images/products/eco-khadi-hand-bag.png",
    ],
    shortDescription:
      "Handwoven reusable eco khadi conference & kit carry bag with wide gusset and crisp multi-color logo screen print.",
    occasionTags: ["Events", "Onboarding", "Festive & Diwali", "Institutional"],
    moq: 50,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 105 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 98 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 88 },
    ],
    customizationMethods: [
      { method: "Screen Print", indicativeCostPerUnit: 15 },
      { method: "DTF Print", indicativeCostPerUnit: 25 },
    ],
    hsnCode: "42022220",
    gstRate: 18,
    spec: "Natural Eco Khadi Cotton",
    brandingPrice: 15,
    budgetTags: [100],
  },

  // =====================================================
  // EXPANDED DRY FRUITS COLLECTION (5% GST, HSN 20081920)
  // =====================================================
  {
    name: "4-Jar Classic Dry Fruit Gift Box (400g)",
    slug: "4-jar-classic-dry-fruit-gift-box-400g",
    category: "Food & Hampers",
    subCategory: "Dry Fruit Gift Boxes",
    brand: "Trazoo Curated",
    images: [
      "/images/products/4-jar-classic-dry-fruit-gift-box-400g.png",
    ],
    shortDescription:
      "Almonds, cashews, raisins, and pistachios packed in 4 airtight PET/glass jars inside a custom-branded rigid festive box.",
    occasionTags: ["Festive & Diwali", "Client Gift", "New Year", "Institutional"],
    moq: 50,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 650 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 615 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 575 },
    ],
    customizationMethods: [
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 25 },
      { method: "Gold Foil Stamping", indicativeCostPerUnit: 35 },
      { method: "Custom Greeting Card", indicativeCostPerUnit: 15 },
    ],
    hsnCode: "20081920",
    gstRate: 5,
    spec: "400g (4×100g Jars), 5% GST",
    brandingPrice: 25,
    budgetTags: [500, 750],
  },
  {
    name: "6-Jar Royal Dry Fruit Gift Box (600g)",
    slug: "6-jar-royal-dry-fruit-gift-box-600g",
    category: "Food & Hampers",
    subCategory: "Dry Fruit Gift Boxes",
    brand: "Trazoo Curated",
    images: [
      "/images/products/6-jar-royal-dry-fruit-gift-box-600g.png",
    ],
    shortDescription:
      "Almonds, cashews, pistachios, walnuts, raisins & anjeer in 6 sealed jars presented inside a gold-foiled corporate box.",
    occasionTags: ["Festive & Diwali", "Client Gift", "New Year"],
    moq: 50,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 980 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 930 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 870 },
    ],
    customizationMethods: [
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 30 },
      { method: "Gold Foil Stamping", indicativeCostPerUnit: 40 },
      { method: "Custom Greeting Card", indicativeCostPerUnit: 15 },
    ],
    hsnCode: "20081920",
    gstRate: 5,
    spec: "600g (6×100g Jars), 5% GST",
    brandingPrice: 35,
    budgetTags: [1000],
  },
  {
    name: "Diamond-Shaped Luxury Dry Fruit Box (4-Compartment, 450g)",
    slug: "diamond-shaped-luxury-dry-fruit-box-450g",
    category: "Food & Hampers",
    subCategory: "Dry Fruit Gift Boxes",
    brand: "Trazoo Curated",
    images: [
      "/images/products/diamond-shaped-luxury-dry-fruit-box-450g.png",
    ],
    shortDescription:
      "Signature festive metallic hardboard diamond-cut box featuring 4 premium dry fruit sections & custom logo sleeve.",
    occasionTags: ["Festive & Diwali", "Client Gift", "New Year"],
    moq: 50,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 820 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 780 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 725 },
    ],
    customizationMethods: [
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 30 },
      { method: "Gold Foil Stamping", indicativeCostPerUnit: 40 },
      { method: "Custom Greeting Card", indicativeCostPerUnit: 15 },
    ],
    hsnCode: "20081920",
    gstRate: 5,
    spec: "450g, 4-Compartment Diamond Box, 5% GST",
    brandingPrice: 35,
    budgetTags: [750, 1000],
  },
  {
    name: "Diamond-Shaped Grand Dry Fruit Box (6-Compartment, 650g)",
    slug: "diamond-shaped-grand-dry-fruit-box-650g",
    category: "Food & Hampers",
    subCategory: "Dry Fruit Gift Boxes",
    brand: "Trazoo Curated",
    images: [
      "/images/products/diamond-shaped-grand-dry-fruit-box-650g.png",
    ],
    shortDescription:
      "Premium 6-section diamond festive box packed with assorted roasted & classic dry fruits for leadership and VIP clients.",
    occasionTags: ["Festive & Diwali", "Client Gift", "New Year"],
    moq: 50,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 1180 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 1120 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 1040 },
    ],
    customizationMethods: [
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 35 },
      { method: "Gold Foil Stamping", indicativeCostPerUnit: 45 },
      { method: "Custom Greeting Card", indicativeCostPerUnit: 15 },
    ],
    hsnCode: "20081920",
    gstRate: 5,
    spec: "650g, 6-Compartment Diamond Box, 5% GST",
    brandingPrice: 40,
    budgetTags: [1000],
  },
  {
    name: "Wooden / Velvet Carved Dry Fruit Gift Box (4-Partition, 400g)",
    slug: "wooden-velvet-carved-dry-fruit-box-400g",
    category: "Food & Hampers",
    subCategory: "Dry Fruit Gift Boxes",
    brand: "Trazoo Curated",
    images: [
      "/images/products/wooden-velvet-carved-dry-fruit-box-400g.png",
    ],
    shortDescription:
      "Reusable handcrafted wooden & velvet-lined 4-partition keepsake box filled with 400g curated festive dry fruits.",
    occasionTags: ["Festive & Diwali", "Client Gift", "New Year"],
    moq: 50,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 890 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 845 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 790 },
    ],
    customizationMethods: [
      { method: "Laser Engraving", indicativeCostPerUnit: 35 },
      { method: "Gold Foil Stamping", indicativeCostPerUnit: 40 },
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 30 },
    ],
    hsnCode: "20081920",
    gstRate: 5,
    spec: "400g, Reusable Wooden/Velvet Box, 5% GST",
    brandingPrice: 35,
    budgetTags: [750, 1000],
  },
  {
    name: "Festive Dry Fruit & Chocolate Signature Hamper",
    slug: "festive-dry-fruit-chocolate-signature-hamper",
    category: "Food & Hampers",
    subCategory: "Festive Hampers",
    brand: "Trazoo Curated",
    images: [
      "/images/products/festive-dry-fruit-chocolate-signature-hamper.png",
    ],
    shortDescription:
      "4 dry fruit jars paired with artisan chocolate bars & personalized corporate greeting card in a rigid magnetic gift box.",
    occasionTags: ["Festive & Diwali", "Client Gift", "New Year"],
    moq: 50,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 1050 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 995 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 920 },
    ],
    customizationMethods: [
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 30 },
      { method: "Gold Foil Stamping", indicativeCostPerUnit: 40 },
      { method: "Custom Greeting Card", indicativeCostPerUnit: 15 },
    ],
    hsnCode: "20081920",
    gstRate: 5,
    spec: "4 Jars + Artisan Chocolates, 5% GST",
    brandingPrice: 35,
    budgetTags: [1000],
  },

  // =====================================================
  // EXPANDED HOME, KITCHEN APPLIANCES & TABLEWARE (Home & Appliances)
  // =====================================================
  {
    name: "18-Piece Opalware Dinner & Plate Set",
    slug: "18-piece-opalware-dinner-plate-set",
    category: "Home & Appliances",
    subCategory: "Dining & Tableware",
    brand: "Multiple Brands Available (La Opala / Borosil / Cello)",
    images: [
      "/images/products/18-piece-opalware-dinner-plate-set.png",
    ],
    shortDescription:
      "Toughened chip-resistant 18-piece opalware set with full plates, quarter plates & veg bowls in a corporate gift box.",
    occasionTags: ["Festive & Diwali", "Diwali", "Rewards", "Client Gift"],
    moq: 25,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 1380 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 1320 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 1240 },
    ],
    customizationMethods: [
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 40 },
      { method: "Custom Greeting Card", indicativeCostPerUnit: 15 },
    ],
    hsnCode: "70134900",
    gstRate: 18,
    spec: "18-Piece Toughened Opalware",
    brandingPrice: 40,
    budgetTags: [1500],
  },
  {
    name: "6-Piece Premium Crystal Glass / Tumbler Set",
    slug: "6-piece-premium-crystal-glass-tumbler-set",
    category: "Home & Appliances",
    subCategory: "Glassware",
    brand: "Multiple Brands Available (Borosil / Ocean)",
    images: [
      "/images/products/6-piece-premium-crystal-glass-tumbler-set.png",
    ],
    shortDescription:
      "Boxed 6-piece clarity crystal water/juice glass tumbler set — classic, budget-friendly festive & employee gift.",
    occasionTags: ["Festive & Diwali", "Diwali", "New Year", "Institutional"],
    moq: 50,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 480 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 450 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 415 },
    ],
    customizationMethods: [
      { method: "Laser Engraving", indicativeCostPerUnit: 35 },
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 25 },
    ],
    hsnCode: "70133700",
    gstRate: 18,
    spec: "Set of 6 Crystal Tumblers",
    brandingPrice: 25,
    budgetTags: [500],
  },
  {
    name: "6-Piece Cup & Saucer Tea Gift Set",
    slug: "6-piece-cup-saucer-tea-gift-set",
    category: "Home & Appliances",
    subCategory: "Dining & Tableware",
    brand: "Fine Bone China / Ceramic",
    images: [
      "/images/products/6-piece-cup-saucer-tea-gift-set.png",
    ],
    shortDescription:
      "6-piece fine ceramic / bone china cup and saucer set with subtle gold rim in a satin-lined presentation box.",
    occasionTags: ["Festive & Diwali", "Client Gift", "New Year"],
    moq: 50,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 680 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 640 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 590 },
    ],
    customizationMethods: [
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 30 },
      { method: "UV Print", indicativeCostPerUnit: 35 },
      { method: "Custom Greeting Card", indicativeCostPerUnit: 15 },
    ],
    hsnCode: "69111011",
    gstRate: 18,
    spec: "6 Cups + 6 Saucers, Gold Rim",
    brandingPrice: 30,
    budgetTags: [500, 750],
  },
  {
    name: "24-Piece Stainless Steel Cutlery & Spoon Gift Set (Velvet Box)",
    slug: "24-piece-stainless-steel-cutlery-velvet-box",
    category: "Home & Appliances",
    subCategory: "Cutlery & Tableware",
    brand: "Multiple Brands Available",
    images: [
      "/images/products/24-piece-stainless-steel-cutlery-velvet-box.png",
    ],
    shortDescription:
      "24-piece mirror-finish stainless steel cutlery set (dinner spoons, forks, tea spoons, knives) in silver or gold finish inside a velvet box.",
    occasionTags: ["Festive & Diwali", "Diwali", "Client Gift", "Rewards"],
    moq: 50,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 790 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 745 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 690 },
    ],
    customizationMethods: [
      { method: "Laser Engraving", indicativeCostPerUnit: 40 },
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 30 },
      { method: "Gold Foil Stamping", indicativeCostPerUnit: 35 },
    ],
    hsnCode: "82152000",
    gstRate: 12,
    spec: "24-Piece SS 304 + Velvet Box, 12% GST",
    brandingPrice: 35,
    budgetTags: [750],
  },
  {
    name: "3-Piece Insulated Hot-Pot Casserole Set",
    slug: "3-piece-insulated-hot-pot-casserole-set",
    category: "Home & Appliances",
    subCategory: "Kitchen & Dining",
    brand: "Multiple Brands Available (Milton / Cello)",
    images: [
      "/images/products/3-piece-insulated-hot-pot-casserole-set.png",
    ],
    shortDescription:
      "PU-insulated stainless-steel inner 3-piece hot-pot casserole set (500 ml, 1000 ml, 1500 ml) keeping meals warm for hours.",
    occasionTags: ["Festive & Diwali", "Diwali", "Rewards", "Institutional"],
    moq: 50,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 720 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 680 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 630 },
    ],
    customizationMethods: [
      { method: "Screen Print", indicativeCostPerUnit: 25 },
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 30 },
    ],
    hsnCode: "39241090",
    gstRate: 18,
    spec: "500ml + 1000ml + 1500ml Set",
    brandingPrice: 25,
    budgetTags: [750],
  },
  {
    name: "6-Piece Glass Pudding & Serving Bowl Set with Spoons",
    slug: "6-piece-glass-pudding-serving-bowl-set",
    category: "Home & Appliances",
    subCategory: "Glassware",
    brand: "Multiple Brands Available (Borosil / Yera)",
    images: [
      "/images/products/6-piece-glass-pudding-serving-bowl-set.png",
    ],
    shortDescription:
      "6-piece tempered clear glass dessert & serving bowl set with matching spoons in a festive corporate gift pack.",
    occasionTags: ["Festive & Diwali", "Diwali", "New Year", "Institutional"],
    moq: 50,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 540 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 505 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 465 },
    ],
    customizationMethods: [
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 25 },
      { method: "Custom Greeting Card", indicativeCostPerUnit: 15 },
    ],
    hsnCode: "70134900",
    gstRate: 18,
    spec: "6 Glass Bowls + 6 Spoons",
    brandingPrice: 25,
    budgetTags: [500],
  },
  {
    name: "3-Piece Non-Stick Cookware Gift Set",
    slug: "3-piece-non-stick-cookware-gift-set",
    category: "Home & Appliances",
    subCategory: "Cookware",
    brand: "Multiple Brands Available (Prestige / Wonderchef)",
    images: [
      "/images/products/3-piece-non-stick-cookware-gift-set.png",
    ],
    shortDescription:
      "PFOA-free 3-piece granite/non-stick cookware gift set containing Dosa Tawa, Fry Pan & Kadhai with tempered glass lid.",
    occasionTags: ["Festive & Diwali", "Diwali", "Rewards", "Client Gift"],
    moq: 25,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 1490 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 1420 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 1340 },
    ],
    customizationMethods: [
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 40 },
      { method: "Custom Greeting Card", indicativeCostPerUnit: 15 },
    ],
    hsnCode: "76151011",
    gstRate: 18,
    spec: "Tawa + Fry Pan + Kadhai w/ Lid",
    brandingPrice: 40,
    budgetTags: [1500],
  },
  {
    name: "Electric Sandwich Maker & Grill Toaster",
    slug: "electric-sandwich-maker-grill-toaster",
    category: "Home & Appliances",
    subCategory: "Kitchen Appliances",
    brand: "Multiple Brands Available (Prestige / Pigeon / Bajaj)",
    images: [
      "/images/products/electric-sandwich-maker-grill-toaster.png",
    ],
    shortDescription:
      "750W non-stick fixed-grill sandwich toaster with power indicators and cool-touch handle — practical festive & employee gift.",
    occasionTags: ["Festive & Diwali", "Diwali", "Rewards", "New Year"],
    moq: 25,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 1180 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 1130 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 1060 },
    ],
    customizationMethods: [
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 35 },
      { method: "Custom Greeting Card", indicativeCostPerUnit: 15 },
    ],
    hsnCode: "85167200",
    gstRate: 18,
    spec: "750W, Non-Stick Grill Plates",
    brandingPrice: 35,
    budgetTags: [1000, 1500],
  },
  {
    name: "3-Jar Mixer Grinder (500W–750W)",
    slug: "3-jar-mixer-grinder-500w-750w",
    category: "Home & Appliances",
    subCategory: "Kitchen Appliances",
    brand: "Multiple Brands Available (Bajaj / Prestige / Butterfly)",
    images: [
      "/images/products/3-jar-mixer-grinder-500w-750w.png",
    ],
    shortDescription:
      "Heavy-duty copper motor mixer grinder with 3 stainless steel jars (liquidizing, dry, chutney) for premium milestone & Diwali awards.",
    occasionTags: ["Festive & Diwali", "Diwali", "Rewards", "Client Gift"],
    moq: 25,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 2150 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 2060 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 1950 },
    ],
    customizationMethods: [
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 45 },
      { method: "Custom Greeting Card", indicativeCostPerUnit: 15 },
    ],
    hsnCode: "85094010",
    gstRate: 18,
    spec: "500W–750W Copper Motor, 3 SS Jars",
    brandingPrice: 45,
    budgetTags: [2000],
  },
  {
    name: "Stainless Steel 3-Container Insulated Office Lunchbox Set",
    slug: "stainless-steel-3-container-insulated-lunchbox-set",
    category: "Home & Appliances",
    subCategory: "Tiffins & Lunchboxes",
    brand: "Multiple Brands Available (Milton / Borosil)",
    images: [
      "/images/products/stainless-steel-3-container-insulated-lunchbox-set.png",
    ],
    shortDescription:
      "Leak-proof 3-container stainless steel insulated office lunchbox with soft washable carry jacket — high daily utility for teams.",
    occasionTags: ["Onboarding", "Festive & Diwali", "Rewards", "Institutional"],
    moq: 50,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 580 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 545 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 505 },
    ],
    customizationMethods: [
      { method: "Screen Print", indicativeCostPerUnit: 25 },
      { method: "Laser Engraving", indicativeCostPerUnit: 30 },
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 25 },
    ],
    hsnCode: "73239390",
    gstRate: 12,
    spec: "3×SS Containers + Jacket, 12% GST",
    brandingPrice: 25,
    budgetTags: [500],
  },
  {
    name: "Pure Copper Bottle & 2-Glass Gift Set",
    slug: "pure-copper-bottle-2-glass-gift-set",
    category: "Home & Appliances",
    subCategory: "Wellness Drinkware",
    brand: "Trazoo Curated",
    images: [
      "/images/products/pure-copper-bottle-2-glass-gift-set.png",
    ],
    shortDescription:
      "1L hammered pure food-grade copper bottle with two matching tumblers inside a velvet-lined rigid corporate gift box.",
    occasionTags: ["Festive & Diwali", "Diwali", "Client Gift", "New Year"],
    moq: 25,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 860 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 815 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 760 },
    ],
    customizationMethods: [
      { method: "Laser Engraving", indicativeCostPerUnit: 35 },
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 30 },
      { method: "Gold Foil Stamping", indicativeCostPerUnit: 40 },
    ],
    hsnCode: "74181021",
    gstRate: 12,
    spec: "1L Pure Copper + 2 Tumblers, 12% GST",
    brandingPrice: 35,
    budgetTags: [750, 1000],
  },
  {
    name: "Airtight Glass Kitchen Storage Jar Set (Set of 4)",
    slug: "airtight-glass-kitchen-storage-jar-set-4",
    category: "Home & Appliances",
    subCategory: "Kitchen Storage",
    brand: "Multiple Brands Available (Borosil / Cello)",
    images: [
      "/images/products/airtight-glass-kitchen-storage-jar-set-4.png",
    ],
    shortDescription:
      "Set of 4 borosilicate glass storage containers with airtight bamboo/stainless steel lids in a branded gift box.",
    occasionTags: ["Festive & Diwali", "Diwali", "New Year", "Client Gift"],
    moq: 50,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 620 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 585 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 540 },
    ],
    customizationMethods: [
      { method: "Laser Engraving", indicativeCostPerUnit: 25 },
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 30 },
    ],
    hsnCode: "70109000",
    gstRate: 18,
    spec: "4×Borosilicate Glass Jars",
    brandingPrice: 25,
    budgetTags: [500, 750],
  },
  {
    name: "Stainless Steel 7-Cup Spice Box (Masala Dabba) Gift Pack",
    slug: "stainless-steel-7-cup-spice-box-masala-dabba",
    category: "Home & Appliances",
    subCategory: "Kitchen & Dining",
    brand: "Multiple Brands Available",
    images: [
      "/images/products/stainless-steel-7-cup-spice-box-masala-dabba.png",
    ],
    shortDescription:
      "Mirror-finish heavy-gauge stainless steel 7-cup spice box with shatterproof see-through lid and measuring spoon.",
    occasionTags: ["Festive & Diwali", "Diwali", "Institutional", "Rewards"],
    moq: 50,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 50, maxQty: 99, indicativeUnitPrice: 440 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 410 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 375 },
    ],
    customizationMethods: [
      { method: "Laser Engraving", indicativeCostPerUnit: 25 },
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 25 },
    ],
    hsnCode: "73239390",
    gstRate: 12,
    spec: "7 Cups + See-Through Lid, 12% GST",
    brandingPrice: 25,
    budgetTags: [500],
  },
  {
    name: "Crompton / Havells Dry Iron & Travel Pouch Corporate Set",
    slug: "crompton-havells-dry-iron-corporate-set",
    category: "Home & Appliances",
    subCategory: "Home Care",
    brand: "Multiple Brands Available (Crompton / Havells / Bajaj)",
    images: [
      "/images/products/crompton-havells-dry-iron-corporate-set.png",
    ],
    shortDescription:
      "1000W non-stick PTFE soleplate dry iron with 360° swivel cord and overheat safety cutoff, ideal for wide corporate distribution.",
    occasionTags: ["Festive & Diwali", "Diwali", "Rewards", "New Year"],
    moq: 25,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 1250 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 1180 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 1110 },
    ],
    customizationMethods: [
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 35 },
      { method: "Custom Greeting Card", indicativeCostPerUnit: 15 },
    ],
    hsnCode: "85164000",
    gstRate: 18,
    spec: "1000W, Non-Stick Soleplate",
    brandingPrice: 35,
    budgetTags: [1000, 1500],
  },

  // =====================================================
  // CORE CORPORATE GIFTING CATALOG (CALIBRATED)
  // =====================================================
  {
    name: "Bio-Washed Cotton Polo T-Shirt (220 GSM)",
    slug: "bio-washed-cotton-polo-tshirt-220gsm",
    category: "Apparel",
    subCategory: "Polo T-Shirts",
    brand: "Multiple Brands Available (Jack & Jones / USPA / Custom)",
    images: [
      "/images/products/bio-washed-cotton-polo-tshirt-220gsm.png",
    ],
    shortDescription:
      "Combed ring-spun 220 GSM bio-washed pique cotton polo with breathable collar, ideal for employee onboarding kits and events.",
    occasionTags: ["Onboarding", "Events", "Rewards", "Institutional"],
    moq: 25,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 380 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 335 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 295 },
    ],
    customizationMethods: [
      { method: "Embroidery", indicativeCostPerUnit: 45 },
      { method: "Screen Print", indicativeCostPerUnit: 25 },
      { method: "DTF Print", indicativeCostPerUnit: 35 },
    ],
    hsnCode: "610510",
    gstRate: 5,
    spec: "220 GSM, 100% Cotton Pique",
    brandingPrice: 45,
    budgetTags: [300, 500],
  },
  {
    name: "Classic Corporate Crew-Neck T-Shirt (180 GSM)",
    slug: "classic-corporate-crew-neck-tshirt-180gsm",
    category: "Apparel",
    subCategory: "Round-Neck Tees",
    brand: "Multiple Brands Available",
    images: [
      "/images/products/classic-corporate-crew-neck-tshirt-180gsm.png",
    ],
    shortDescription:
      "Soft 180 GSM bio-washed single-jersey cotton tee built for hackathons, offsites, townhalls, and onboarding welcome kits.",
    occasionTags: ["Events", "Onboarding", "Institutional"],
    moq: 50,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 50, maxQty: 199, indicativeUnitPrice: 275 },
      { minQty: 200, maxQty: 499, indicativeUnitPrice: 255 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 240 },
    ],
    customizationMethods: [
      { method: "Screen Print", indicativeCostPerUnit: 25 },
      { method: "DTF Print", indicativeCostPerUnit: 35 },
    ],
    hsnCode: "610910",
    gstRate: 5,
    spec: "180 GSM, Bio-washed Cotton",
    brandingPrice: 25,
    budgetTags: [200, 300],
  },
  {
    name: "Fleece Corporate Zip Hoodie (320 GSM)",
    slug: "fleece-corporate-zip-hoodie-320gsm",
    category: "Apparel",
    subCategory: "Hoodies & Jackets",
    brand: "Multiple Brands Available (Puma / Adidas / Custom)",
    images: [
      "/images/products/fleece-corporate-zip-hoodie-320gsm.png",
    ],
    shortDescription:
      "Heavyweight 320 GSM brushed fleece zip hoodie with metal zipper and double-lined hood for winter & onboarding gifting.",
    occasionTags: ["Onboarding", "New Year", "Rewards", "Institutional"],
    moq: 25,
    dispatchSla: "5–7 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 760 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 690 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 625 },
    ],
    customizationMethods: [
      { method: "Embroidery", indicativeCostPerUnit: 55 },
      { method: "DTF Print", indicativeCostPerUnit: 40 },
      { method: "Screen Print", indicativeCostPerUnit: 30 },
    ],
    hsnCode: "611020",
    gstRate: 12,
    spec: "320 GSM, Cotton-Poly Fleece",
    brandingPrice: 55,
    budgetTags: [750],
  },
  {
    name: "Vacuum Insulated SS Sipper Bottle (500 ml)",
    slug: "vacuum-insulated-ss-sipper-bottle-500ml",
    category: "Drinkware",
    subCategory: "Insulated Bottles",
    brand: "Multiple Brands Available (Milton / Cello / Borosil / Custom)",
    images: [
      "/images/products/vacuum-insulated-ss-sipper-bottle-500ml.png",
    ],
    shortDescription:
      "Double-wall 304 food-grade stainless steel flask keeping beverages hot for 12h and cold for 24h.",
    occasionTags: ["Onboarding", "Festive & Diwali", "Events", "Rewards", "Institutional"],
    moq: 25,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 295 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 255 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 215 },
    ],
    customizationMethods: [
      { method: "Laser Engraving", indicativeCostPerUnit: 25 },
      { method: "UV Print", indicativeCostPerUnit: 35 },
      { method: "Screen Print", indicativeCostPerUnit: 20 },
    ],
    hsnCode: "961700",
    gstRate: 18,
    spec: "SS 304, 500 ml Matte Finish",
    brandingPrice: 25,
    budgetTags: [200, 300],
  },
  {
    name: "LED Temperature-Display Smart Flask (500 ml)",
    slug: "led-temperature-display-smart-flask-500ml",
    category: "Drinkware",
    subCategory: "Smart Flasks",
    brand: "Multiple Brands Available",
    images: [
      "/images/products/led-temperature-display-smart-flask-500ml.png",
    ],
    shortDescription:
      "Touch-cap LED temperature readout stainless steel bottle with tea infuser strainer and individual gift box.",
    occasionTags: ["Onboarding", "New Year", "Client Gift", "Festive & Diwali"],
    moq: 25,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 345 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 295 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 245 },
    ],
    customizationMethods: [
      { method: "Laser Engraving", indicativeCostPerUnit: 25 },
      { method: "UV Print", indicativeCostPerUnit: 35 },
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 20 },
    ],
    hsnCode: "961700",
    gstRate: 18,
    spec: "500 ml, Touch LED Cap",
    brandingPrice: 25,
    budgetTags: [300],
  },
  {
    name: "Double-Wall Insulated Coffee Tumbler (350 ml)",
    slug: "double-wall-insulated-coffee-tumbler-350ml",
    category: "Drinkware",
    subCategory: "Tumblers & Mugs",
    brand: "Multiple Brands Available (Borosil / Cello / Custom)",
    images: [
      "/images/products/double-wall-insulated-coffee-tumbler-350ml.png",
    ],
    shortDescription:
      "Powder-coated travel coffee tumbler with spill-resistant sipper lid — desk-friendly and commute-ready.",
    occasionTags: ["Onboarding", "Client Gift", "Rewards"],
    moq: 25,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 340 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 295 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 255 },
    ],
    customizationMethods: [
      { method: "Laser Engraving", indicativeCostPerUnit: 25 },
      { method: "UV Print", indicativeCostPerUnit: 35 },
    ],
    hsnCode: "961700",
    gstRate: 18,
    spec: "350 ml, SS 304 + BPA-Free Lid",
    brandingPrice: 25,
    budgetTags: [300],
  },
  {
    name: "Hardbound PU Leatherette A5 Notebook (192 Pages)",
    slug: "hardbound-pu-leatherette-a5-notebook",
    category: "Stationery",
    subCategory: "Notebooks & Diaries",
    brand: "Multiple Brands Available (Victor / Custom)",
    images: [
      "/images/products/hardbound-pu-leatherette-a5-notebook.png",
    ],
    shortDescription:
      "80 GSM cream ivory ruled pages with elastic band, ribbon bookmark, and pen loop in executive PU cover.",
    occasionTags: ["Onboarding", "Events", "New Year", "Institutional"],
    moq: 50,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 50, maxQty: 199, indicativeUnitPrice: 215 },
      { minQty: 200, maxQty: 499, indicativeUnitPrice: 195 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 180 },
    ],
    customizationMethods: [
      { method: "Blind Debossing", indicativeCostPerUnit: 20 },
      { method: "UV Print", indicativeCostPerUnit: 25 },
      { method: "Gold Foil Stamping", indicativeCostPerUnit: 30 },
    ],
    hsnCode: "482010",
    gstRate: 18,
    spec: "A5, 192 Pages, 80 GSM",
    brandingPrice: 20,
    budgetTags: [200],
  },
  {
    name: "Magnetic Executive Diary & Metal Pen Combo Box",
    slug: "magnetic-executive-diary-metal-pen-combo",
    category: "Stationery",
    subCategory: "Gift Sets",
    brand: "Multiple Brands Available",
    images: [
      "/images/products/magnetic-executive-diary-metal-pen-combo.png",
    ],
    shortDescription:
      "Two-piece presentation box containing an A5 PU leatherette diary and matching anodized metal rollerball pen.",
    occasionTags: ["New Year", "Festive & Diwali", "Client Gift", "Onboarding", "Institutional"],
    moq: 25,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 315 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 275 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 240 },
    ],
    customizationMethods: [
      { method: "Laser Engraving", indicativeCostPerUnit: 30 },
      { method: "Blind Debossing", indicativeCostPerUnit: 25 },
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 25 },
    ],
    hsnCode: "482010",
    gstRate: 18,
    spec: "A5 PU Diary + Metal Pen in Gift Box",
    brandingPrice: 30,
    budgetTags: [300],
  },
  {
    name: 'Padded 15.6" Corporate Laptop Backpack',
    slug: "padded-15-6-corporate-laptop-backpack",
    category: "Bags",
    subCategory: "Laptop Backpacks",
    brand: "Multiple Brands Available (Wildcraft / American Tourister / OEM)",
    images: [
      "/images/products/padded-15-6-corporate-laptop-backpack.png",
    ],
    shortDescription:
      "Water-resistant 1680D ballistic fabric backpack with dedicated 15.6-inch laptop sleeve, trolley strap, and USB port.",
    occasionTags: ["Onboarding", "Rewards", "Client Gift", "Institutional"],
    moq: 25,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 980 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 840 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 720 },
    ],
    customizationMethods: [
      { method: "Embroidery", indicativeCostPerUnit: 45 },
      { method: "Screen Print", indicativeCostPerUnit: 30 },
      { method: "Metal Logo Plate", indicativeCostPerUnit: 55 },
    ],
    hsnCode: "420292",
    gstRate: 18,
    spec: "24L, Water-Resistant 1680D",
    brandingPrice: 45,
    budgetTags: [750, 1000],
  },
  {
    name: "10,000 mAh Fast-Charge Slim Power Bank",
    slug: "10000mah-fast-charge-slim-power-bank",
    category: "Electronics & Tech",
    subCategory: "Power Banks",
    brand: "Multiple Brands Available (Ambrane / Portronics / Boat / Custom)",
    images: [
      "/images/products/10000mah-fast-charge-slim-power-bank.png",
    ],
    shortDescription:
      "BIS-certified 10,000 mAh Li-Polymer power bank with 22.5W Type-C PD + dual USB output and metallic body.",
    occasionTags: ["Festive & Diwali", "Client Gift", "Rewards", "New Year"],
    moq: 25,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 845 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 760 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 685 },
    ],
    customizationMethods: [
      { method: "UV Print", indicativeCostPerUnit: 35 },
      { method: "Laser Engraving", indicativeCostPerUnit: 30 },
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 25 },
    ],
    hsnCode: "850760",
    gstRate: 18,
    spec: "10,000 mAh, BIS Certified, 22.5W",
    brandingPrice: 35,
    budgetTags: [750],
  },
  {
    name: "Compact Portable Bluetooth Speaker (5W)",
    slug: "compact-portable-bluetooth-speaker-5w",
    category: "Electronics & Tech",
    subCategory: "Audio",
    brand: "Multiple Brands Available (Boat / JBL / Portronics)",
    images: [
      "/images/products/compact-portable-bluetooth-speaker-5w.png",
    ],
    shortDescription:
      "IPX5 splash-resistant 5W wireless speaker with 8-hour battery, fabric mesh grill, and crisp bass output.",
    occasionTags: ["Festive & Diwali", "Rewards", "Client Gift"],
    moq: 25,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 940 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 845 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 765 },
    ],
    customizationMethods: [
      { method: "UV Print", indicativeCostPerUnit: 40 },
      { method: "Laser Engraving", indicativeCostPerUnit: 30 },
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 25 },
    ],
    hsnCode: "851821",
    gstRate: 18,
    spec: "Bluetooth 5.3, 5W, 8h Playtime",
    brandingPrice: 35,
    budgetTags: [750, 1000],
  },
  {
    name: "Faceted Optical Crystal Trophy with Wooden Base",
    slug: "faceted-optical-crystal-trophy-wooden-base",
    category: "Awards & Recognition",
    subCategory: "Trophies & Plaques",
    brand: "Custom Crafted",
    images: [
      "/images/products/faceted-optical-crystal-trophy-wooden-base.png",
    ],
    shortDescription:
      "8-inch high-clarity K9 crystal award mounted on solid walnut base with individual recipient name engraving.",
    occasionTags: ["Rewards", "Events", "Institutional"],
    moq: 10,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 10, maxQty: 49, indicativeUnitPrice: 795 },
      { minQty: 50, maxQty: 199, indicativeUnitPrice: 695 },
      { minQty: 200, maxQty: null, indicativeUnitPrice: 620 },
    ],
    customizationMethods: [
      { method: "Laser Engraving", indicativeCostPerUnit: 50 },
      { method: "UV Print", indicativeCostPerUnit: 45 },
    ],
    hsnCode: "701399",
    gstRate: 18,
    spec: "8-inch K9 Crystal + Velvet Box",
    brandingPrice: 50,
    budgetTags: [750],
  },
  {
    name: "Satin Lanyard with Metal Hook & Acrylic Badge Holder",
    slug: "satin-lanyard-metal-hook-badge-holder",
    category: "Event Merchandise",
    subCategory: "Conference Kits",
    brand: "Custom Branded",
    images: [
      "/images/products/satin-lanyard-metal-hook-badge-holder.png",
    ],
    shortDescription:
      "Full-color sublimation 20 mm satin lanyard with safety breakaway clasp and frosted ID badge holder for conferences & campuses.",
    occasionTags: ["Events", "Onboarding", "Institutional"],
    moq: 100,
    dispatchSla: "Same-day dispatch",
    pricingTiers: [
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 62 },
      { minQty: 500, maxQty: 1999, indicativeUnitPrice: 48 },
      { minQty: 2000, maxQty: null, indicativeUnitPrice: 39 },
    ],
    customizationMethods: [
      { method: "Sublimation Print", indicativeCostPerUnit: 10 },
      { method: "Screen Print", indicativeCostPerUnit: 8 },
    ],
    hsnCode: "630790",
    gstRate: 12,
    spec: "20 mm Satin + Swivel Hook",
    brandingPrice: 10,
    budgetTags: [100],
  },
  {
    name: "Rigid Magnetic Corporate Gift Box with Custom Foam Insert",
    slug: "rigid-magnetic-corporate-gift-box-foam-insert",
    category: "Packaging",
    subCategory: "Custom Kit Boxes",
    brand: "Custom Branded Packaging",
    images: [
      "/images/products/rigid-magnetic-corporate-gift-box-foam-insert.png",
    ],
    shortDescription:
      "1200 GSM rigid kappa board magnetic-flap gift box with precision die-cut EVA foam insert tailored to your kit items.",
    occasionTags: ["Onboarding", "Festive & Diwali", "New Year", "Client Gift", "Rewards", "Institutional"],
    moq: 25,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 245 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 199 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 169 },
    ],
    customizationMethods: [
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 35 },
      { method: "Gold Foil Stamping", indicativeCostPerUnit: 45 },
      { method: "UV Print", indicativeCostPerUnit: 40 },
    ],
    hsnCode: "481910",
    gstRate: 18,
    spec: "1200 GSM Kappa Board + Die-Cut EVA",
    brandingPrice: 35,
    budgetTags: [200, 300],
  },
];

async function seedProducts() {
  if (!process.env.MONGO_URI) {
    console.error("❌ MONGO_URI is not set in .env");
    process.exit(1);
  }

  const shouldReset = process.argv.includes("--reset");

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✔ Connected to MongoDB");

    if (shouldReset) {
      const removed = await Product.deleteMany({});
      console.log(`🗑 Cleared ${removed.deletedCount} existing products (--reset)`);
    }

    let created = 0;
    let updated = 0;

    for (const item of SAMPLE_PRODUCTS) {
      const existing = await Product.findOne({
        $or: [{ slug: item.slug }, { name: item.name, category: item.category }],
      });

      if (existing) {
        Object.assign(existing, {
          ...item,
          isActive: true,
        });
        await existing.save(); // Triggers pre('save') hook to update minUnitPrice & minMoq
        updated += 1;
      } else {
        await Product.create({
          ...item,
          isActive: true,
        });
        created += 1;
      }
    }

    console.log(
      `✅ Seed complete: ${created} created, ${updated} updated (${SAMPLE_PRODUCTS.length} total SKUs).`
    );
    process.exit(0);
  } catch (error) {
    console.error("❌ Seed failed:", error.message);
    process.exit(1);
  }
}

seedProducts();
