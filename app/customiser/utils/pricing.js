// utils/pricing.js

/** Safe numeric parse */
export function toNumber(v, fallback = 0) {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : fallback;
}

/** Money formatting (keeps your existing fixed-2 style) */
export function formatMoney(n) {
  return toNumber(n).toFixed(2);
}

/** Count text/image layers from two arrays (sidebar style) */
export function countLayersFromArrays(textLayers = [], imageLayers = []) {
  return { textCount: textLayers.length, imageCount: imageLayers.length };
}

/** Count text/image layers from a single mixed array (button style) */
export function countLayersGeneric(layers = []) {
  let textCount = 0, imageCount = 0;
  for (const l of layers || []) {
    if (l?.type === "text") textCount++;
    else if (l?.type === "image") imageCount++;
  }
  return { textCount, imageCount };
}

/** Per-unit subtotal = base + (textCount * addonText) + (imageCount * addonImage) */
export function calcPerUnitSubtotal({
  basePrice = 0,
  textCount = 0,
  imageCount = 0,
  addonTextPrice = 0,
  addonImagePrice = 0,
}) {
  const base = toNumber(basePrice);
  const text = toNumber(addonTextPrice) * toNumber(textCount);
  const image = toNumber(addonImagePrice) * toNumber(imageCount);
  return base + text + image;
}

/** Order subtotal = per-unit * quantity */
export function calcOrderSubtotal({ perUnitSubtotal = 0, quantity = 1 }) {
  const q = Math.max(1, parseInt(quantity, 10) || 1);
  return toNumber(perUnitSubtotal) * q;
}

/** Line-by-line breakdown rows for UI */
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

/** One-call helper for sidebar totals */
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
