/**
 * InformationSidebar.jsx
 * -----------------------------------------------------------------------------
 * PURPOSE
 *  Sidebar panel that displays product details, quantity controls, pricing
 *  summary (with optional per-layer add-on costs), and purchase actions.
 *  In embedded mode, it renders an "Add to Cart" path that can run exports
 *  before submitting line items.
 *
 * PROPS
 *  - variant: string | ID
 *      Shopify variant ID for the base product used when adding to cart.
 *  - product: {
 *      name: string,
 *      basePrice?: number|string,
 *      minimumQuantity?: number,
 *      options?: Array<{ name: string, value: string }>
 *    }
 *      Basic product metadata for display and pricing.
 *  - displayLayers: Array<{ type: 'text'|'image', ... }>
 *      Flattened layer list (fallback source for counting text/image layers).
 *  - allTextItems?: Array<any>
 *      Optional authoritative collection of all text items across angles.
 *      If provided and non-empty, used instead of `displayLayers` for counts.
 *  - allImageItems?: Array<any>
 *      Optional authoritative collection of all image items across angles.
 *  - prepareExports: () => Promise<void> | void
 *      Callback invoked before add-to-cart (used to export and/or upload
 *      angle images). Passed to AddToCartButton via `onBeforeAdd`.
 *  - useAddonPricing?: boolean
 *      When true, fetches dedicated “ADD-ON: Text” and “ADD-ON: Image”
 *      variant prices and applies per-layer charges.
 *
 * EXTERNALS / DEPENDENCIES
 *  - AddToCartButton, CheckoutButton
 *  - fetchAddons(): resolves { text: {variantId, price, ...}, image: {...} }
 *  - pricing helpers: countLayersFromArrays, calcAllTotals, formatMoney
 *
 * BEHAVIOUR
 *  - Detects "embedded" mode (query param embed=1 and inside an iframe) to
 *    decide whether to render the Add-to-Cart UI.
 *  - Quantities are clamped to >= product.minimumQuantity (default 1).
 *  - When `useAddonPricing` is true, loads add-on variant prices and computes
 *    totals: base × quantity + per-layer add-ons.
 *  - Displays a concise order subtotal and (optionally) a breakdown of
 *    add-on charges per text/image layer.
 *
 * EDGE CASES
 *  - Missing/invalid basePrice → treated as 0.
 *  - No layers present → “No add-ons detected.” message when add-on pricing on.
 *  - If add-on products fail to load, UI still renders base totals.
 */

import { useEffect, useMemo, useState } from "react";
import AddToCartButton from "./AddCartButton";
import CheckoutButton from "./CheckoutButton";
import { fetchAddons } from "../utils/ShopifyFetch_Storefront";
import { countLayersFromArrays, calcAllTotals, formatMoney } from "../utils/pricing";

export default function InformationSidebar({ 
  variant,
  product,
  displayLayers,
  allTextItems = [],
  allImageItems = [],
  prepareExports, 
  useAddonPricing = false,
}) {
  // --- Local state: quantity and add-on prices --------------------------------
  const [quantity, setQuantity] = useState(1);
  const [addons, setAddons] = useState({ text: null, image: null });
  const [loadingAddons, setLoadingAddons] = useState(false);

  // Detect embedded mode (iframe + ?embed=1); wrapped in try/catch for SSR safety
  const [isEmbedded, setIsEmbedded] = useState(false);
  useEffect(() => {
    try {
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        setIsEmbedded(window.top !== window && params.get("embed") === "1");
      }
    } catch {
      setIsEmbedded(false);
    }
  }, []);

  // Fetch add-on variant prices only when add-on pricing is enabled
  useEffect(() => {
    if (!useAddonPricing) return;
    let mounted = true;
    (async () => {
      try {
        setLoadingAddons(true);
        const res = await fetchAddons();
        if (mounted) setAddons(res);
      } finally {
        if (mounted) setLoadingAddons(false);
      }
    })();
    return () => { mounted = false; };
  }, [useAddonPricing]);

  // Resolve base price (number) from product; fallback to 0
  const basePrice = useMemo(() => {
    const n = parseFloat(product?.basePrice ?? 0);
    return Number.isFinite(n) ? n : 0;
  }, [product?.basePrice]);

  // Determine text/image items to count:
  // Prefer explicit allTextItems/allImageItems (if provided and non-empty),
  // otherwise derive from displayLayers.
  const textLayers = allTextItems.length
    ? allTextItems
    : (displayLayers || []).filter(l => l.type === "text");

  const imageLayers = allImageItems.length
    ? allImageItems
    : (displayLayers || []).filter(l => l.type === "image");

  // Count layers by type for add-on pricing
  const { textCount, imageCount } = countLayersFromArrays(textLayers, imageLayers);

  // Per-layer add-on prices (0 when disabled or not yet loaded)
  const addonTextPrice  = useAddonPricing ? (addons.text?.price  ?? 0) : 0;
  const addonImagePrice = useAddonPricing ? (addons.image?.price ?? 0) : 0;

  // Compute pricing summary: base-only vs add-on aware
  const pricing = useMemo(() => {
    if (!useAddonPricing) {
      return {
        perUnitSubtotal: basePrice,
        orderSubtotal: basePrice * quantity,
      };
    }
    return calcAllTotals({
      basePrice,
      quantity,
      textCount,
      imageCount,
      addonTextPrice,
      addonImagePrice,
    });
  }, [useAddonPricing, basePrice, quantity, textCount, imageCount, addonTextPrice, addonImagePrice]);
  
  return (
    <div className="p-6 flex flex-col justify-between h-full">
      {/* Product Info ---------------------------------------------------------- */}
      <div className="mb-4 mt-8">
        <h2 className="text-3xl font-semibold text-gray-900 mb-2">{product.name}</h2>

        {/* Option list: simple name/value pairs */}
        {product.options && Array.isArray(product.options) && product.options.map((opt, idx) => (
          <div key={idx} className="flex gap-2 text-lg">
            <span className="font-bold">{opt.name}:</span>
            <span>{opt.value}</span>
          </div>
        ))}

        {/* Base price per unit */}
        <div className="text-xl text-gray-800 font-semibold mt-2 mb-1">
          ${formatMoney(basePrice)}
          <span className="text-sm text-gray-800 font-normal"> EACH</span>
        </div>
      </div>

      {/* Quantity -------------------------------------------------------------- */}
      <div className="mb-4">
        <h3 className="font-extrabold text-gray-900 mb-4 text-lg">Quantity</h3>
        <div className="flex items-center gap-x-2 mb-2">
          <div className="flex items-center rounded-full border-2 border-black px-6 py-1 bg-white w-80 justify-between h-10">
            {/* Decrement; clamp to minimumQuantity (default 1) */}
            <button
              className="w-8 h-8 flex items-center justify-center rounded-full text-lg hover:bg-gray-100"
              onClick={() => setQuantity(q => Math.max(product.minimumQuantity ?? 1, q - 1))}
            >
              -
            </button>

            {/* Direct input with numeric sanitisation */}
            <input
              type="number"
              value={quantity}
              min={product.minimumQuantity ?? 1}
              className="w-16 text-center border-none focus:ring-0 focus:outline-none bg-transparent text-base appearance-none"
              style={{ MozAppearance: 'textfield' }}
              onChange={(e) => {
                const next = Math.max(product.minimumQuantity ?? 1, parseInt(e.target.value) || 1);
                setQuantity(next);
              }}
            />
            {/* Remove spinner controls across browsers */}
            <style>{`
              input[type=number]::-webkit-inner-spin-button,
              input[type=number]::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
              input[type=number] { -moz-appearance: textfield; }
            `}</style>

            {/* Increment */}
            <button
              className="w-8 h-8 flex items-center justify-center rounded-full text-lg hover:bg-gray-100"
              onClick={() => setQuantity(q => q + 1)}
            >
              +
            </button>
          </div>

        </div>
        <p className="text-xs text-gray-600">Minimum order quantity: {product.minimumQuantity}</p>
      </div>

      {/* Add-on Costs (visible only when add-on pricing is enabled) ------------- */}
      {useAddonPricing && (
        <div className="mb-4">
          <h3 className="font-extrabold text-gray-900 mb-2 text-lg">Addon Costs</h3>
          {loadingAddons && <div className="text-sm text-gray-500">Loading add-on prices…</div>}
          {!loadingAddons && (
            <>
              {/* Text add-on breakdown */}
              {textCount > 0 && addons.text && (
                <div className="text-sm text-purple-700 mb-2">
                  +${formatMoney(addonTextPrice)} per text × {textCount} = <b>${formatMoney(textCount * addonTextPrice)}</b>
                </div>
              )}
              {/* Image add-on breakdown */}
              {imageCount > 0 && addons.image && (
                <div className="text-sm text-blue-700 mb-2">
                  +${formatMoney(addonImagePrice)} per image × {imageCount} = <b>${formatMoney(imageCount * addonImagePrice)}</b>
                </div>
              )}
              {/* No layers present */}
              {(textCount === 0 && imageCount === 0) && (
                <div className="text-sm text-gray-600">No add-ons detected.</div>
              )}
            </>
          )}
        </div>
      )}

      {/* Price Summary + Actions ---------------------------------------------- */}
      <div className="border-t border-gray-200 pt-6 relative">
        {/* Order subtotal summary */}
        <div className="flex justify-around items-center mb-4">
          <span className="text-sm text-gray-600">{quantity}EA</span>
          <span className="text-xl font-bold text-gray-900">
            ${formatMoney(pricing?.orderSubtotal ?? basePrice * quantity)}
          </span>
        </div>

        {/* Embedded context: show Add-to-Cart button */}
        {isEmbedded && (
          <div className="flex gap-4 justify-around">
            <AddToCartButton
              variantId={variant}
              quantity={parseInt(quantity, 10)}
              layers={[...textLayers, ...imageLayers]}            
              addonTextVariantId={useAddonPricing ? (addons.text?.variantId || null) : null}
              addonImageVariantId={useAddonPricing ? (addons.image?.variantId || null) : null}
              onBeforeAdd={prepareExports}                        
              useAddonPricing={useAddonPricing}
            />
            
          </div>
        )}
      </div>
    </div>
  );
}
