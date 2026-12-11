/**
 * Shared server-side pricing utilities using Product.pricingTiers
 * and Product.customizationMethods as the single source of truth.
 */

function sanitizeTier(tier) {
  if (!tier || typeof tier !== "object") return null;
  const minQty = Number(tier.minQty);
  const maxQty = tier.maxQty !== undefined && tier.maxQty !== null ? Number(tier.maxQty) : null;
  const indicativeUnitPrice = Number(tier.indicativeUnitPrice);
  
  if (!Number.isFinite(minQty) || minQty < 1) return null;
  if (maxQty !== null && (!Number.isFinite(maxQty) || maxQty < minQty)) return null;
  if (!Number.isFinite(indicativeUnitPrice) || indicativeUnitPrice < 0) return null;
  
  return { minQty, maxQty, indicativeUnitPrice };
}

export function getIndicativeUnitPrice(product, quantity) {
  const qty = Number(quantity);
  if (!Number.isFinite(qty) || qty < 0) return 0;
  
  // Validate product and pricingTiers
  if (!product || !Array.isArray(product.pricingTiers)) {
    const fallback = Number(product?.unitPrice ?? product?.minUnitPrice ?? 0);
    return Number.isFinite(fallback) ? fallback : 0;
  }

  const tiers = product.pricingTiers
    .map(sanitizeTier)
    .filter(Boolean)
    .sort((a, b) => a.minQty - b.minQty);

  if (tiers.length === 0) {
    const fallback = Number(product?.unitPrice ?? product?.minUnitPrice ?? 0);
    return Number.isFinite(fallback) ? fallback : 0;
  }

  if (qty === 0) {
    return Number(tiers[0]?.indicativeUnitPrice ?? 0);
  }

  // Exact range match (minQty <= qty <= maxQty, or maxQty is null/open-ended)
  const matched = tiers.find(
    (tier) =>
      qty >= tier.minQty &&
      (tier.maxQty === null || qty <= tier.maxQty)
  );

  if (matched) {
    return matched.indicativeUnitPrice;
  }

  // Quantity exceeds the highest defined tier
  if (qty > tiers[tiers.length - 1].minQty) {
    return tiers[tiers.length - 1].indicativeUnitPrice;
  }

  // Quantity is below the smallest tier minQty -> use smallest-tier price
  return tiers[0].indicativeUnitPrice;
}

export function getCustomizationCost(product, brandingMethod) {
  if (!brandingMethod) return 0;

  const normalized = String(brandingMethod).trim().toLowerCase();
  if (!normalized || normalized === "none" || normalized === "no branding") {
    return 0;
  }

  const methods = Array.isArray(product?.customizationMethods)
    ? product.customizationMethods
    : [];

  const matched = methods.find(
    (m) => String(m.method || "").trim().toLowerCase() === normalized
  );

  if (matched) {
    return Number(matched.indicativeCostPerUnit ?? 0);
  }

  // Legacy fallback when brandingType === "logo" or product only has brandingPrice
  if (normalized === "logo" && product?.brandingSupported) {
    return Number(product?.brandingPrice ?? 0);
  }

  return 0;
}

export const INDICATIVE_PRICING_DISCLAIMER =
  "Prices shown are indicative estimates only and are not fixed. Final pricing may be lower or higher depending on your exact quantity, brand preference, customization, and discussion with our team.";
