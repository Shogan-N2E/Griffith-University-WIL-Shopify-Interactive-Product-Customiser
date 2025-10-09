/**
 * AddCartButton.jsx
 * -----------------------------------------------------------------------------
 * PURPOSE
 *  "Add to Cart" control for the customiser. In embedded mode (iframe + ?embed=1),
 *  this builds one or more Shopify cart line items (base product + optional
 *  add-on lines) and posts them to the host storefront via postMessage.
 *  It can also run a pre-export hook to generate per-angle images/URLs and
 *  attach them as line item properties.
 *
 * PROPS
 *  - variantId: string
 *      Shopify *variant* GID (e.g., "gid://shopify/ProductVariant/1234567890").
 *  - quantity?: number = 1
 *      Requested quantity for the base product line.
 *  - layers?: Array
 *      Flat list of text/image layers used to count add-ons when enabled.
 *  - addonTextVariantId?: string | null
 *      Shopify variant GID for the paid "Text" add-on product.
 *  - addonImageVariantId?: string | null
 *      Shopify variant GID for the paid "Image" add-on product.
 *  - onBeforeAdd?: () => Promise<{ designId?: string, urls?: string[] }> | void
 *      Optional hook invoked prior to cart add. Typically used to export
 *      angle images and return a designId + array of upload URLs.
 *  - useAddonPricing?: boolean = false
 *      When true, creates extra add-on cart lines based on layer counts.
 *
 * RUNTIME NOTES
 *  - Embedded detection: window.top !== window && URLSearchParams(embed=1).
 *  - Line item properties:
 *      "Design ID"     → stable identifier for this custom design
 *      "Design URL NN" → one property per exported URL (NN = 01..)
 *      "Design Images" → human-readable count summary
 *  - PostMessage contract (to parent):
 *      { source: "customiser", type: "ADD_TO_CART", items }
 *      { source: "customiser", type: "CLOSE" }
 *
 * UX
 *  - Shows a temporary "Added to cart!" popup on success.
 *  - Displays an error message on failure.
 *
 * EDGE CASES
 *  - If `onBeforeAdd` throws, we proceed without URLs (warn to console).
 *  - GID parsing fallback: if regex fails, use original string.
 */

import { useState } from "react";
import { countLayersGeneric } from "../utils/pricing"

export default function AddToCartButton({
  variantId,
  quantity = 1,
  layers = [],
  addonTextVariantId = null,
  addonImageVariantId = null,
  onBeforeAdd,
  useAddonPricing = false
}) {
  // Local UI state for feedback and guarding multiple submissions
  const [showPopup, setShowPopup] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Detect embedded mode safely (no SSR issues)
  const isEmbedded =
    typeof window !== "undefined" &&
    window.top !== window &&
    new URLSearchParams(window.location.search).get("embed") === "1";

  /**
   * Shopify AJAX cart expects numeric variant IDs, but Storefront/GQL returns GIDs.
   * This helper extracts the trailing numeric segment (or returns the input).
   */
  const gidToNumeric = (gid) => {
    const m = String(gid || "").match(/\/(\d+)$/);
    return m ? m[1] : String(gid || "");
  };

  /**
   * Main click handler
   * - Runs optional export hook
   * - Builds line item payload(s)
   * - Posts to parent window in embedded context
   * - (Leaves a placeholder for non-embedded fallback)
   */
  async function handleAdd() {
    try {
      setError("");
      if (submitting) return;
      setSubmitting(true);

      // Count text/image layers (used for add-on quantities)
      const { textCount, imageCount } = countLayersGeneric(layers);

      // Ensure a sane integer quantity
      const q = Math.max(1, parseInt(quantity, 10) || 1);

      // PRE-EXPORT STEP: generate a designId + list of per-angle image URLs
      let designId = `design-${Date.now()}`;
      let urls = [];
      if (typeof onBeforeAdd === "function") {
        try {
          const res = await onBeforeAdd();
          if (res?.designId) designId = res.designId;
          if (Array.isArray(res?.urls)) urls = res.urls;
        } catch (e) {
          // Export is best-effort: continue without URLs if it fails
          console.warn("onBeforeAdd failed; proceeding without URLs", e);
        }
      }

      // Construct compact, per-URL line item properties to avoid per-field limits
      const urlProps = urls.reduce((acc, u, i) => {
        const key = `Design URL ${String(i + 1).padStart(2, "0")}`;
        acc[key] = u;
        return acc;
      }, {});
      const summaryProp =
        urls.length > 0 ? { "Design Images": `${urls.length} image(s)` } : {};

      // EMBEDDED MODE: send payload to parent storefront for AJAX cart handling
      if (isEmbedded) {
        const items = [];

        // Base product line item
        items.push({
          id: gidToNumeric(variantId),
          quantity: q,
          properties: {
            "Design ID": designId,
            ...summaryProp,
            ...urlProps,
          },
        });

        // Optional per-layer add-on lines (priced add-ons)
        if (useAddonPricing && addonTextVariantId && textCount > 0) {
          items.push({
            id: gidToNumeric(addonTextVariantId),
            quantity: textCount * q, // charge per text layer × quantity
            properties: { "Addon Type": "Text", Count: String(textCount) },
          });
        }
        if (useAddonPricing && addonImageVariantId && imageCount > 0) {
          items.push({
            id: gidToNumeric(addonImageVariantId),
            quantity: imageCount * q, // charge per image layer × quantity
            properties: { "Addon Type": "Image", Count: String(imageCount) },
          });
        }

        // Notify host page to add lines to Shopify cart and to optionally close modal
        window.top.postMessage(
          { source: "customiser", type: "ADD_TO_CART", items },
          "*"
        );
        window.top.postMessage({ source: "customiser", type: "CLOSE" }, "*");

        // User feedback + reset
        setShowPopup(true);
        setTimeout(() => setShowPopup(false), 1000);
        setSubmitting(false);
        return;
      }

      // NON-EMBEDDED FALLBACK
      // -----------------------------------------------------------------------
      // Implement your Storefront API cart add here (ensureCart, addLines, etc.)
      // Show popup + reset on success; set error on failure.

    } catch (e) {
      console.error("Add to cart failed:", e);
      setError(e?.message || "Failed to add to cart");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative">
      {/* Primary CTA */}
      <button
        className="flex-1 flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-base h-12 px-4 bg-red-400 text-black hover:bg-red-500 font-semibold shadow-sm"
        onClick={handleAdd}
        disabled={submitting}
      >
         {submitting ? "Preparing..." : "Add to Cart"}
      </button>

      {/* Success toast */}
      {showPopup && (
        <div
          style={{ top: `-50px`, width: `250px` }}
          className="absolute bg-pink-100 border-2 border-pink-300 text-pink-700 px-8 py-4 rounded-2xl shadow-2xl z-50 text-xl font-semibold flex items-center gap-2"
        >
          <span role="img" aria-label="cart">🛒</span>
          Added to cart!
        </div>
      )}

      {/* Error feedback */}
      {error && <p className="text-red-600 mt-2">{error}</p>}
    </div>
  );
}
