/**
 * pricing.js
 * -----------------------------------------------------------------------------
 * PURPOSE
 *  Centralized helpers for counting canvas layers (text/images) and computing
 *  per-unit and order totals (incl. optional add-on pricing), plus formatting.
 *
 * EXPORTS
 *  - toNumber(v, fallback?): number
 *  - formatMoney(n): string
 *  - countLayersFromArrays(textLayers, imageLayers): { textCount, imageCount }
 *  - countLayersGeneric(layers): { textCount, imageCount }
 *  - calcPerUnitSubtotal(opts): number
 *  - calcOrderSubtotal(opts): number
 *  - buildBreakdown(opts): Array<{ label: string, value: number }>
 *  - calcAllTotals(opts): { perUnitSubtotal, orderSubtotal, priceBreakdown }
 *
 * DESIGN NOTES
 *  - Parsing is defensive (toNumber) to avoid NaN propagation from UI inputs.
 *  - Formatting mirrors the existing fixed-2 decimal style used in UI.
 *  - Counting helpers support both “split arrays” (sidebar) and “mixed list”
 *    (generic) use-cases so buttons and panels can share logic safely.
 *  - Subtotals are pure functions: pass plain numbers; formatting handled by parent.
 */

// ——— Parsing / Formatting ————————————————————————————————————————————————

/** Safe numeric parse (fallback on invalid input instead of yielding NaN). */
export function toNumber(v, fallback = 0) {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : fallback;
}

/** Money formatting (fixed to 2 decimals; caller can prepend currency symbol). */
export function formatMoney(n) {
  return toNumber(n).toFixed(2);
}

// ——— Layer Counting ————————————————————————————————————————————————

/**
 * Count text/image layers when the caller already keeps them as two arrays.
 * Useful for sidebars that maintain separate collections.
 */
export function countLayersFromArrays(textLayers = [], imageLayers = []) {
  return { textCount: textLayers.length, imageCount: imageLayers.length };
}

/**
 * Count text/image layers from a single mixed array of layer objects with a
 * `.type` field ("text" | "image"). Useful for compact button components.
 */
export function countLayersGeneric(layers = []) {
  let textCount = 0, imageCount = 0;
  for (const l of layers || []) {
    if (l?.type === "text") textCount++;
    else if (l?.type === "image") imageCount++;
  }
  return { textCount, imageCount };
}

// ——— Pricing Math ————————————————————————————————————————————————

/**
 * Per-unit subtotal:
 *   basePrice + (textCount × addonTextPrice) + (imageCount × addonImagePrice)
 */
export function calcPerUnitSubtotal({
  basePrice = 0,
  textCount = 0,
  imageCount = 0,
  addonTextPrice = 0,
  addonImagePrice = 0,
}) {
  const base  = toNumber(basePrice);
  const text  = toNumber(addonTextPrice)  * toNumber(textCount);
  const image = toNumber(addonImagePrice) * toNumber(imageCount);
  return base + text + image;
}

/** Order subtotal for a given quantity (guarding against invalid quantity). */
export function calcOrderSubtotal({ perUnitSubtotal = 0, quantity = 1 }) {
  const q = Math.max(1, parseInt(quantity, 10) || 1);
  return toNumber(perUnitSubtotal) * q;
}

/**
 * Build UI-ready breakdown rows for display (Base, Text add-ons, Image add-ons).
 * Rows with zero cost are omitted to keep the UI concise.
 */
export function buildBreakdown({
  basePrice = 0,
  textCount = 0,
  imageCount = 0,
  addonTextPrice = 0,
  addonImagePrice = 0,
}) {
  const rows = [{ label: "Base Price", value: toNumber(basePrice) }];
  if (textCount > 0 && toNumber(addonTextPrice) > 0) {
    rows.push({
      label: `Text Add-ons (${textCount}×$${formatMoney(addonTextPrice)})`,
      value: toNumber(addonTextPrice) * textCount,
    });
  }
  if (imageCount > 0 && toNumber(addonImagePrice) > 0) {
    rows.push({
      label: `Image Add-ons (${imageCount}×$${formatMoney(addonImagePrice)})`,
      value: toNumber(addonImagePrice) * imageCount,
    });
  }
  return rows;
}

/**
 * Convenience: compute all display totals in one call.
 * Returns:
 *  - perUnitSubtotal
 *  - orderSubtotal
 *  - priceBreakdown (rows)
 */
export function calcAllTotals({
  basePrice = 0,
  quantity = 1,
  textCount = 0,
  imageCount = 0,
  addonTextPrice = 0,
  addonImagePrice = 0,
}) {
  const perUnitSubtotal = calcPerUnitSubtotal({
    basePrice, textCount, imageCount, addonTextPrice, addonImagePrice,
  });
  const orderSubtotal = calcOrderSubtotal({ perUnitSubtotal, quantity });
  const priceBreakdown = buildBreakdown({
    basePrice, textCount, imageCount, addonTextPrice, addonImagePrice,
  });
  return { perUnitSubtotal, orderSubtotal, priceBreakdown };
}
