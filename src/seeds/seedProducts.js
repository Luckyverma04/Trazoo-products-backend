import dotenv from "dotenv";
import mongoose from "mongoose";
import Product from "../models/product.model.js";

dotenv.config();

const SAMPLE_PRODUCTS = [
  // ================= APPAREL =================
  {
    name: "Bio-Washed Cotton Polo T-Shirt (220 GSM)",
    slug: "bio-washed-cotton-polo-tshirt-220gsm",
    category: "Apparel",
    subCategory: "Polo T-Shirts",
    brand: "Multiple Brands Available (Jack & Jones / USPA / Custom)",
    images: [
      "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "Combed ring-spun 220 GSM bio-washed pique cotton polo with breathable collar, ideal for employee kits and events.",
    occasionTags: ["Onboarding", "Events", "Rewards"],
    moq: 25,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 365 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 325 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 285 },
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
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "Soft 180 GSM single-jersey cotton tee built for hackathons, offsites, townhalls, and large onboarding batches.",
    occasionTags: ["Events", "Onboarding"],
    moq: 50,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 50, maxQty: 199, indicativeUnitPrice: 235 },
      { minQty: 200, maxQty: 499, indicativeUnitPrice: 205 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 179 },
    ],
    customizationMethods: [
      { method: "Screen Print", indicativeCostPerUnit: 20 },
      { method: "DTF Print", indicativeCostPerUnit: 30 },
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
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "Heavyweight 320 GSM brushed fleece zip hoodie with metal zipper and double-lined hood for winter gifting.",
    occasionTags: ["Onboarding", "New Year", "Rewards"],
    moq: 25,
    dispatchSla: "5–7 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 740 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 675 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 615 },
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
    budgetTags: [750, 1000],
  },
  {
    name: "Structured Twill Corporate Cap",
    slug: "structured-twill-corporate-cap",
    category: "Apparel",
    subCategory: "Caps & Headwear",
    brand: "Multiple Brands Available",
    images: [
      "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "6-panel brushed cotton twill cap with adjustable brass buckle strap, built for outdoor team days and events.",
    occasionTags: ["Events", "Onboarding"],
    moq: 50,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 50, maxQty: 199, indicativeUnitPrice: 145 },
      { minQty: 200, maxQty: 499, indicativeUnitPrice: 125 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 105 },
    ],
    customizationMethods: [
      { method: "Embroidery", indicativeCostPerUnit: 25 },
      { method: "DTF Print", indicativeCostPerUnit: 20 },
    ],
    hsnCode: "650500",
    gstRate: 12,
    spec: "100% Cotton Twill, 6-Panel",
    brandingPrice: 25,
    budgetTags: [100, 200],
  },

  // ================= DRINKWARE =================
  {
    name: "Vacuum Insulated SS Sipper Bottle (500 ml)",
    slug: "vacuum-insulated-ss-sipper-bottle-500ml",
    category: "Drinkware",
    subCategory: "Insulated Bottles",
    brand: "Multiple Brands Available (Milton / Cello / Borosil / Custom)",
    images: [
      "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "Double-wall 304 food-grade stainless steel flask keeping beverages hot for 12h and cold for 24h.",
    occasionTags: ["Onboarding", "Diwali", "Events", "Rewards"],
    moq: 25,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 315 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 275 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 245 },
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
    budgetTags: [300, 500],
  },
  {
    name: "LED Temperature-Display Smart Flask (500 ml)",
    slug: "led-temperature-display-smart-flask-500ml",
    category: "Drinkware",
    subCategory: "Smart Flasks",
    brand: "Multiple Brands Available",
    images: [
      "https://images.unsplash.com/photo-1523362628745-0c100150b504?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "Touch-cap LED temperature readout stainless steel bottle with tea infuser strainer and individual gift box.",
    occasionTags: ["Onboarding", "New Year", "Client Gift", "Diwali"],
    moq: 25,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 345 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 299 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 265 },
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
    budgetTags: [300, 500],
  },
  {
    name: "Double-Wall Insulated Coffee Tumbler (350 ml)",
    slug: "double-wall-insulated-coffee-tumbler-350ml",
    category: "Drinkware",
    subCategory: "Tumblers & Mugs",
    brand: "Multiple Brands Available (Borosil / Cello / Custom)",
    images: [
      "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "Powder-coated travel coffee tumbler with spill-resistant sipper lid — desk-friendly and commute-ready.",
    occasionTags: ["Onboarding", "Client Gift", "Rewards"],
    moq: 25,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 375 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 335 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 295 },
    ],
    customizationMethods: [
      { method: "Laser Engraving", indicativeCostPerUnit: 25 },
      { method: "UV Print", indicativeCostPerUnit: 35 },
    ],
    hsnCode: "961700",
    gstRate: 18,
    spec: "350 ml, SS 304 + BPA-Free Lid",
    brandingPrice: 25,
    budgetTags: [300, 500],
  },
  {
    name: "Matte Ceramic Desk Mug with Bamboo Lid (330 ml)",
    slug: "matte-ceramic-desk-mug-bamboo-lid-330ml",
    category: "Drinkware",
    subCategory: "Ceramic Mugs",
    brand: "Multiple Brands Available",
    images: [
      "https://images.unsplash.com/photo-1577937927133-66ef06acdf18?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "Minimalist matte ceramic desk mug paired with a bamboo coaster lid, ideal for welcome hampers.",
    occasionTags: ["Onboarding", "Diwali", "New Year"],
    moq: 50,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 50, maxQty: 199, indicativeUnitPrice: 225 },
      { minQty: 200, maxQty: 499, indicativeUnitPrice: 195 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 169 },
    ],
    customizationMethods: [
      { method: "UV Print", indicativeCostPerUnit: 30 },
      { method: "Screen Print", indicativeCostPerUnit: 20 },
      { method: "Laser Engraving", indicativeCostPerUnit: 20 },
    ],
    hsnCode: "691200",
    gstRate: 12,
    spec: "330 ml Ceramic + Bamboo Lid",
    brandingPrice: 25,
    budgetTags: [200, 300],
  },

  // ================= STATIONERY =================
  {
    name: "Hardbound PU Leatherette A5 Notebook (192 Pages)",
    slug: "hardbound-pu-leatherette-a5-notebook",
    category: "Stationery",
    subCategory: "Notebooks & Diaries",
    brand: "Multiple Brands Available (Victor / Moleskine-style / Custom)",
    images: [
      "https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "80 GSM cream ivory ruled pages with elastic band, ribbon bookmark, and pen loop in executive PU cover.",
    occasionTags: ["Onboarding", "Events", "New Year"],
    moq: 50,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 50, maxQty: 199, indicativeUnitPrice: 165 },
      { minQty: 200, maxQty: 499, indicativeUnitPrice: 140 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 119 },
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
    budgetTags: [100, 200],
  },
  {
    name: "Metal Twist Rollerball Executive Pen",
    slug: "metal-twist-rollerball-executive-pen",
    category: "Stationery",
    subCategory: "Executive Pens",
    brand: "Multiple Brands Available (Parker / Pierre Cardin / Custom)",
    images: [
      "https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "Weighted matte-metal rollerball pen with chrome clip and smooth blue German-ink refill.",
    occasionTags: ["Onboarding", "Events", "Client Gift"],
    moq: 50,
    dispatchSla: "2–4 days",
    pricingTiers: [
      { minQty: 50, maxQty: 199, indicativeUnitPrice: 115 },
      { minQty: 200, maxQty: 499, indicativeUnitPrice: 95 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 79 },
    ],
    customizationMethods: [
      { method: "Laser Engraving", indicativeCostPerUnit: 15 },
      { method: "UV Print", indicativeCostPerUnit: 20 },
    ],
    hsnCode: "960810",
    gstRate: 18,
    spec: "Matte Brass Body, Boxed",
    brandingPrice: 15,
    budgetTags: [100],
  },
  {
    name: "Bamboo & Cork Eco Desk Organizer Set",
    slug: "bamboo-cork-eco-desk-organizer-set",
    category: "Stationery",
    subCategory: "Desk Accessories",
    brand: "Multiple Brands Available",
    images: [
      "https://images.unsplash.com/photo-1507925921958-8a62f3d1a50d?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "Sustainable bamboo phone stand, pen holder, and cork sticky-note tray crafted for modern hybrid desks.",
    occasionTags: ["Onboarding", "New Year", "Client Gift"],
    moq: 25,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 440 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 390 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 345 },
    ],
    customizationMethods: [
      { method: "Laser Engraving", indicativeCostPerUnit: 25 },
      { method: "UV Print", indicativeCostPerUnit: 35 },
    ],
    hsnCode: "442090",
    gstRate: 12,
    spec: "Natural Bamboo & Cork",
    brandingPrice: 25,
    budgetTags: [300, 500],
  },
  {
    name: "Magnetic Executive Diary & Metal Pen Combo Box",
    slug: "magnetic-executive-diary-metal-pen-combo",
    category: "Stationery",
    subCategory: "Gift Sets",
    brand: "Multiple Brands Available",
    images: [
      "https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "Two-piece presentation box containing an A5 textured planner and matching anodized metal pen.",
    occasionTags: ["New Year", "Diwali", "Client Gift", "Onboarding"],
    moq: 25,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 380 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 335 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 295 },
    ],
    customizationMethods: [
      { method: "Laser Engraving", indicativeCostPerUnit: 30 },
      { method: "Blind Debossing", indicativeCostPerUnit: 25 },
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 25 },
    ],
    hsnCode: "482010",
    gstRate: 18,
    spec: "A5 Diary + Pen in Gift Box",
    brandingPrice: 30,
    budgetTags: [300, 500],
  },

  // ================= BAGS =================
  {
    name: 'Padded 15.6" Corporate Laptop Backpack',
    slug: "padded-15-6-corporate-laptop-backpack",
    category: "Bags",
    subCategory: "Laptop Backpacks",
    brand: "Multiple Brands Available (Wildcraft / American Tourister / Custom)",
    images: [
      "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "Water-resistant 1680D ballistic fabric backpack with dedicated 15.6-inch laptop sleeve, trolley strap, and USB port.",
    occasionTags: ["Onboarding", "Rewards", "Client Gift"],
    moq: 25,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 890 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 790 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 695 },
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
    name: "Canvas & Vegan Leather Executive Tote Bag",
    slug: "canvas-vegan-leather-executive-tote",
    category: "Bags",
    subCategory: "Totes & Messenger Bags",
    brand: "Multiple Brands Available",
    images: [
      "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "Heavy-duty 16 oz cotton canvas work tote with padded laptop divider and vegan leather handles.",
    occasionTags: ["Onboarding", "Events", "Client Gift"],
    moq: 25,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 480 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 425 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 375 },
    ],
    customizationMethods: [
      { method: "Screen Print", indicativeCostPerUnit: 25 },
      { method: "Embroidery", indicativeCostPerUnit: 40 },
      { method: "DTF Print", indicativeCostPerUnit: 35 },
    ],
    hsnCode: "420222",
    gstRate: 18,
    spec: "16 oz Canvas + Zip Closure",
    brandingPrice: 30,
    budgetTags: [500],
  },
  {
    name: "Neoprene Tech & Cable Organizer Pouch",
    slug: "neoprene-tech-cable-organizer-pouch",
    category: "Bags",
    subCategory: "Organizers",
    brand: "Multiple Brands Available",
    images: [
      "https://images.unsplash.com/photo-1622560480605-d83c853bc5c3?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "Compact zippered travel organizer for chargers, SSDs, earbuds, and power banks — fits neatly inside any welcome kit.",
    occasionTags: ["Onboarding", "Events"],
    moq: 50,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 50, maxQty: 199, indicativeUnitPrice: 245 },
      { minQty: 200, maxQty: 499, indicativeUnitPrice: 215 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 185 },
    ],
    customizationMethods: [
      { method: "Screen Print", indicativeCostPerUnit: 20 },
      { method: "UV Print", indicativeCostPerUnit: 30 },
    ],
    hsnCode: "420292",
    gstRate: 18,
    spec: "Water-Repellent Oxford Fabric",
    brandingPrice: 20,
    budgetTags: [200, 300],
  },

  // ================= ELECTRONICS & TECH =================
  {
    name: "10,000 mAh Fast-Charge Slim Power Bank",
    slug: "10000mah-fast-charge-slim-power-bank",
    category: "Electronics & Tech",
    subCategory: "Power Banks",
    brand: "Multiple Brands Available (Ambrane / Portronics / Boat / Custom)",
    images: [
      "https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "BIS-certified 10,000 mAh Li-Polymer power bank with 22.5W Type-C PD + dual USB output and metallic body.",
    occasionTags: ["Diwali", "Client Gift", "Rewards", "New Year"],
    moq: 25,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 795 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 720 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 645 },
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
    budgetTags: [750, 1000],
  },
  {
    name: "15W Bamboo Magnetic Wireless Charging Pad",
    slug: "15w-bamboo-magnetic-wireless-charging-pad",
    category: "Electronics & Tech",
    subCategory: "Chargers & Hubs",
    brand: "Multiple Brands Available",
    images: [
      "https://images.unsplash.com/photo-1586816879360-004f5b0c51e3?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "Eco-finish bamboo 15W fast wireless charger compatible with Qi/MagSafe devices with Type-C braided cable.",
    occasionTags: ["Onboarding", "Client Gift", "New Year", "Diwali"],
    moq: 25,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 540 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 480 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 425 },
    ],
    customizationMethods: [
      { method: "Laser Engraving", indicativeCostPerUnit: 25 },
      { method: "UV Print", indicativeCostPerUnit: 30 },
    ],
    hsnCode: "850440",
    gstRate: 18,
    spec: "15W Fast Qi Charge, Bamboo Top",
    brandingPrice: 25,
    budgetTags: [500],
  },
  {
    name: "Compact Portable Bluetooth Speaker (5W)",
    slug: "compact-portable-bluetooth-speaker-5w",
    category: "Electronics & Tech",
    subCategory: "Audio",
    brand: "Multiple Brands Available (Boat / JBL / Portronics)",
    images: [
      "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "IPX5 splash-resistant 5W wireless speaker with 8-hour battery, fabric mesh grill, and crisp bass output.",
    occasionTags: ["Diwali", "Rewards", "Client Gift"],
    moq: 25,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 920 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 830 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 745 },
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
    name: "Foldable Aluminum Laptop Riser Stand",
    slug: "foldable-aluminum-laptop-riser-stand",
    category: "Electronics & Tech",
    subCategory: "Desk Tech",
    brand: "Multiple Brands Available (Portronics / Zebronics / Custom)",
    images: [
      "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "Ergonomic 6-angle anodized aluminum laptop stand with anti-slip silicone pads and velvet travel pouch.",
    occasionTags: ["Onboarding", "Rewards"],
    moq: 25,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 410 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 360 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 315 },
    ],
    customizationMethods: [
      { method: "Laser Engraving", indicativeCostPerUnit: 25 },
      { method: "Screen Print", indicativeCostPerUnit: 20 },
    ],
    hsnCode: "761699",
    gstRate: 18,
    spec: "Anodized Aluminum, Fits 11–16\"",
    brandingPrice: 25,
    budgetTags: [300, 500],
  },

  // ================= TRAVEL =================
  {
    name: "Memory Foam Neck Pillow & Eye Mask Travel Set",
    slug: "memory-foam-neck-pillow-eye-mask-set",
    category: "Travel",
    subCategory: "Travel Comfort",
    brand: "Multiple Brands Available",
    images: [
      "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "Ergonomic washable velvet memory-foam travel pillow with contoured blackout sleep mask and drawstring pouch.",
    occasionTags: ["Events", "Client Gift", "Rewards"],
    moq: 25,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 460 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 405 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 355 },
    ],
    customizationMethods: [
      { method: "Embroidery", indicativeCostPerUnit: 35 },
      { method: "Screen Print", indicativeCostPerUnit: 25 },
    ],
    hsnCode: "940490",
    gstRate: 12,
    spec: "High-Density Memory Foam",
    brandingPrice: 30,
    budgetTags: [500],
  },
  {
    name: 'Hard-Shell Cabin Trolley Suitcase (20")',
    slug: "hard-shell-cabin-trolley-suitcase-20",
    category: "Travel",
    subCategory: "Luggage",
    brand: "Multiple Brands Available (Safari / American Tourister / VIP)",
    images: [
      "https://images.unsplash.com/photo-1565026057447-bc90a3dceb87?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "Lightweight polycarbonate 4-wheel 360° spinner cabin luggage with TSA number lock for milestone awards.",
    occasionTags: ["Rewards", "Client Gift", "Diwali"],
    moq: 15,
    dispatchSla: "5–7 days",
    pricingTiers: [
      { minQty: 15, maxQty: 49, indicativeUnitPrice: 2350 },
      { minQty: 50, maxQty: 199, indicativeUnitPrice: 2150 },
      { minQty: 200, maxQty: null, indicativeUnitPrice: 1950 },
    ],
    customizationMethods: [
      { method: "Metal Logo Plate", indicativeCostPerUnit: 65 },
      { method: "Custom Luggage Tag", indicativeCostPerUnit: 40 },
    ],
    hsnCode: "420212",
    gstRate: 18,
    spec: "20-inch Cabin, Polycarbonate",
    brandingPrice: 65,
    budgetTags: [2000],
  },

  // ================= WELLNESS =================
  {
    name: "Hammered Pure Copper Bottle & 2 Tumblers Gift Box",
    slug: "hammered-pure-copper-bottle-tumblers-set",
    category: "Wellness",
    subCategory: "Ayurvedic Drinkware",
    brand: "Multiple Brands Available",
    images: [
      "https://images.unsplash.com/photo-1556228578-8c89e6adf883?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "99% pure food-grade hammered copper 950 ml bottle with two matching tumblers in a velvet-lined festive box.",
    occasionTags: ["Diwali", "Client Gift", "New Year"],
    moq: 25,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 1120 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 990 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 890 },
    ],
    customizationMethods: [
      { method: "Laser Engraving", indicativeCostPerUnit: 35 },
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 30 },
      { method: "Gold Foil Stamping", indicativeCostPerUnit: 40 },
    ],
    hsnCode: "741810",
    gstRate: 12,
    spec: "Pure Copper, Lacquer Coated",
    brandingPrice: 35,
    budgetTags: [1000, 1500],
  },
  {
    name: "Aromatherapy Soy Candle & Essential Oil Box",
    slug: "aromatherapy-soy-candle-essential-oil-box",
    category: "Wellness",
    subCategory: "Home & Self-Care",
    brand: "Multiple Brands Available",
    images: [
      "https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "Hand-poured 180g lavender-bergamot soy wax candle paired with eucalyptus diffuser oil in a kraft rigid box.",
    occasionTags: ["Diwali", "New Year", "Client Gift"],
    moq: 25,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 490 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 435 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 385 },
    ],
    customizationMethods: [
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 25 },
      { method: "UV Print", indicativeCostPerUnit: 30 },
    ],
    hsnCode: "340600",
    gstRate: 18,
    spec: "100% Natural Soy Wax, 40h Burn",
    brandingPrice: 25,
    budgetTags: [500],
  },

  // ================= FOOD & HAMPERS =================
  {
    name: "Festive Dry Fruits & Roasted Almonds Jar Set (4x100g)",
    slug: "festive-dry-fruits-roasted-almonds-jar-set",
    category: "Food & Hampers",
    subCategory: "Festive Hampers",
    brand: "Multiple Brands Available",
    images: [
      "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "Four airtight glass jars of Californian almonds, roasted cashews, pistachios, and raisins in a festive gold-foiled box.",
    occasionTags: ["Diwali", "Client Gift", "New Year"],
    moq: 25,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 760 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 685 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 620 },
    ],
    customizationMethods: [
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 30 },
      { method: "Gold Foil Stamping", indicativeCostPerUnit: 40 },
      { method: "Custom Greeting Card", indicativeCostPerUnit: 15 },
    ],
    hsnCode: "081350",
    gstRate: 12,
    spec: "400g Net Weight, Glass Jars",
    brandingPrice: 30,
    budgetTags: [750, 1000],
  },
  {
    name: "Gourmet Coffee, Artisan Cookies & Honey Hamper",
    slug: "gourmet-coffee-artisan-cookies-honey-hamper",
    category: "Food & Hampers",
    subCategory: "Gourmet Boxes",
    brand: "Multiple Brands Available (Blue Tokai / Sleepy Owl / Custom)",
    images: [
      "https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "Curated gourmet hamper featuring Chikmagalur pour-over coffee, butter almond cookies, and raw wildflower honey.",
    occasionTags: ["Diwali", "New Year", "Client Gift", "Onboarding"],
    moq: 25,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 690 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 615 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 550 },
    ],
    customizationMethods: [
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 25 },
      { method: "Custom Greeting Card", indicativeCostPerUnit: 15 },
    ],
    hsnCode: "210111",
    gstRate: 18,
    spec: "3 Gourmet Items + Rigid Box",
    brandingPrice: 25,
    budgetTags: [750],
  },
  {
    name: "Assorted Dark Chocolate & Herbal Tea Gift Box",
    slug: "assorted-dark-chocolate-herbal-tea-box",
    category: "Food & Hampers",
    subCategory: "Chocolates & Tea",
    brand: "Multiple Brands Available (Vahdam / Smoor / Custom)",
    images: [
      "https://images.unsplash.com/photo-1549007994-cb92caebd54b?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "Single-origin 70% dark chocolate bar paired with chamomile green tea tins in a custom-sleeved presentation box.",
    occasionTags: ["Diwali", "New Year", "Client Gift"],
    moq: 50,
    dispatchSla: "3–5 days",
    pricingTiers: [
      { minQty: 50, maxQty: 199, indicativeUnitPrice: 465 },
      { minQty: 200, maxQty: 499, indicativeUnitPrice: 415 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 375 },
    ],
    customizationMethods: [
      { method: "Custom Box Sleeve", indicativeCostPerUnit: 25 },
      { method: "Gold Foil Stamping", indicativeCostPerUnit: 35 },
    ],
    hsnCode: "180690",
    gstRate: 18,
    spec: "Artisanal Chocolate + Loose Leaf Tea",
    brandingPrice: 25,
    budgetTags: [500],
  },

  // ================= AWARDS & RECOGNITION =================
  {
    name: "Faceted Optical Crystal Trophy with Wooden Base",
    slug: "faceted-optical-crystal-trophy-wooden-base",
    category: "Awards & Recognition",
    subCategory: "Trophies & Plaques",
    brand: "Custom Crafted",
    images: [
      "https://images.unsplash.com/photo-1567427017947-545c5f8d16ad?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "8-inch high-clarity K9 crystal award mounted on solid walnut base with individual recipient name engraving.",
    occasionTags: ["Rewards", "Events"],
    moq: 10,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 10, maxQty: 49, indicativeUnitPrice: 780 },
      { minQty: 50, maxQty: 199, indicativeUnitPrice: 690 },
      { minQty: 200, maxQty: null, indicativeUnitPrice: 610 },
    ],
    customizationMethods: [
      { method: "Laser Engraving", indicativeCostPerUnit: 50 },
      { method: "UV Print", indicativeCostPerUnit: 45 },
    ],
    hsnCode: "701399",
    gstRate: 18,
    spec: "8-inch K9 Crystal + Velvet Box",
    brandingPrice: 50,
    budgetTags: [750, 1000],
  },

  // ================= EVENT MERCHANDISE =================
  {
    name: "Satin Lanyard with Metal Hook & Acrylic Badge Holder",
    slug: "satin-lanyard-metal-hook-badge-holder",
    category: "Event Merchandise",
    subCategory: "Conference Kits",
    brand: "Custom Branded",
    images: [
      "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "Full-color sublimation 20 mm satin lanyard with safety breakaway clasp and frosted ID badge holder for conferences.",
    occasionTags: ["Events", "Onboarding"],
    moq: 100,
    dispatchSla: "Same-day dispatch",
    pricingTiers: [
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 55 },
      { minQty: 500, maxQty: 1999, indicativeUnitPrice: 42 },
      { minQty: 2000, maxQty: null, indicativeUnitPrice: 34 },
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

  // ================= PACKAGING =================
  {
    name: "Rigid Magnetic Corporate Gift Box with Custom Foam Insert",
    slug: "rigid-magnetic-corporate-gift-box-foam-insert",
    category: "Packaging",
    subCategory: "Custom Kit Boxes",
    brand: "Custom Branded Packaging",
    images: [
      "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=800&q=80",
    ],
    shortDescription:
      "1200 GSM rigid kappa board magnetic-flap gift box with precision die-cut EVA foam insert tailored to your kit items.",
    occasionTags: ["Onboarding", "Diwali", "New Year", "Client Gift", "Rewards"],
    moq: 25,
    dispatchSla: "4–6 days",
    pricingTiers: [
      { minQty: 25, maxQty: 99, indicativeUnitPrice: 240 },
      { minQty: 100, maxQty: 499, indicativeUnitPrice: 195 },
      { minQty: 500, maxQty: null, indicativeUnitPrice: 165 },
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
