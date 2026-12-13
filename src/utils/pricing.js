/**
 * Shared server-side pricing utilities using Product.pricingTiers
 * and Product.customizationMethods as the single source of truth.
 */

function sanitizeTier(tier) {
  if (!tier || typeof tier !== "object") return null;
  if (tier.indicativeUnitPrice == null || tier.indicativeUnitPrice === "") return null;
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
    .sort((a, b) => a.minQty - b.minQty || (a.maxQty ?? Infinity) - (b.maxQty ?? Infinity));

  if (tiers.length === 0) {
    const fallback = Number(product?.unitPrice ?? product?.minUnitPrice ?? 0);
    return Number.isFinite(fallback) ? fallback : 0;
  }

  if (qty === 0) {
    return Number(tiers[0]?.indicativeUnitPrice ?? 0);
  }

  // A more specific quantity break takes precedence over an earlier open tier.
  for (let i = tiers.length - 1; i >= 0; i--) {
    const tier = tiers[i];
    if (qty >= tier.minQty && (tier.maxQty === null || qty <= tier.maxQty)) return tier.indicativeUnitPrice;
  }
  const previous = tiers.filter(tier => tier.minQty <= qty).pop();
  return (previous || tiers[0]).indicativeUnitPrice;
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
  if (normalized === "logo" && methods.length) {
    const costs = methods.map(method => Number(method.indicativeCostPerUnit)).filter(cost => Number.isFinite(cost) && cost >= 0);
    if (costs.length) return Math.min(...costs);
  }
  if (normalized === "logo" && product?.brandingSupported) {
    return Number(product?.brandingPrice ?? 0);
  }

  return 0;
}

export function kitLinePrice(product, quantity, item = {}) {
  const method = String(item.brandingMethod || item.brandingType || "logo").trim().toLowerCase();
  const branded = method !== "none" && method !== "no branding";
  const unitPrice = getIndicativeUnitPrice(product, quantity);
  const brandingPrice = getCustomizationCost(product, method);
  const minimum = branded ? Number(product.customBrandingMOQ || 0) : 0;
  return { unitPrice, brandingPrice, minimum, total: unitPrice + brandingPrice };
}

export const INDICATIVE_PRICING_DISCLAIMER =
  "Prices shown are indicative estimates only and are not fixed. Final pricing may be lower or higher depending on your exact quantity, brand preference, customization, and discussion with our team.";
