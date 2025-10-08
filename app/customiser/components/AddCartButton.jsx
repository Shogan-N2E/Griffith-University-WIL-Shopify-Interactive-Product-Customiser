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
  const [showPopup, setShowPopup] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isEmbedded =
    typeof window !== "undefined" &&
    window.top !== window &&
    new URLSearchParams(window.location.search).get("embed") === "1";

  const gidToNumeric = (gid) => {
    const m = String(gid || "").match(/\/(\d+)$/);
    return m ? m[1] : String(gid || "");
  };

  async function handleAdd() {
    try {
      setError("");
      if (submitting) return;
      setSubmitting(true);

      const { textCount, imageCount } = countLayersGeneric(layers);
      const q = Math.max(1, parseInt(quantity, 10) || 1);

      // PREPARE EXPORTS (runs your multi-angle export and returns { designId, urls })
     let designId = `design-${Date.now()}`;
     let urls = [];
     if (typeof onBeforeAdd === "function") {
       try {
         const res = await onBeforeAdd();
         if (res?.designId) designId = res.designId;
         if (Array.isArray(res?.urls)) urls = res.urls;
       } catch (e) {
         // If export fails, decide whether to block add-to-cart or proceed without images:
         console.warn("onBeforeAdd failed; proceeding without URLs", e);
       }
     }

     // Build safe per-angle properties. Shopify limits per value (~255 chars),
     // so we store one property per URL: "Design URL 01", "Design URL 02", ...
     const urlProps = urls.reduce((acc, u, i) => {
       const key = `Design URL ${String(i + 1).padStart(2, "0")}`;
       acc[key] = u;
       return acc;
     }, {});
     // Optional: short summary too
     const summaryProp =
       urls.length > 0 ? { "Design Images": `${urls.length} image(s)` } : {};

      if (isEmbedded) {
        // Build AJAX-cart-compatible payload (numeric variant IDs  properties)
        const items = [];

        // Main product
        items.push({
          id: gidToNumeric(variantId),
          quantity: q,
          properties: {
            "Design ID": designId,
            ...summaryProp,
            ...urlProps,
          },
        });

        // Add-on lines ONLY when add-on pricing is enabled
        if (useAddonPricing && addonTextVariantId && textCount > 0) {
          items.push({
            id: gidToNumeric(addonTextVariantId),
            quantity: textCount * q,
            properties: { "Addon Type": "Text", Count: String(textCount) },
          });
        }
        if (useAddonPricing && addonImageVariantId && imageCount > 0) {
          items.push({
            id: gidToNumeric(addonImageVariantId),
            quantity: imageCount * q,
            properties: { "Addon Type": "Image", Count: String(imageCount) },
          });
        }

        // Ask the parent (storefront page) to add these to the Shopify theme cart
        window.top.postMessage(
          { source: "customiser", type: "ADD_TO_CART", items },
          "*"
        );

        // Optional: close the modal from here too
        window.top.postMessage({ source: "customiser", type: "CLOSE" }, "*");

        setShowPopup(true);
        setTimeout(() => setShowPopup(false), 1000);
        setSubmitting(false);
        return;
      }

      // ---- Non-embed fallback (your current Storefront API flow) ----
      // ... keep your addToCart(cartId, lines)  ensureCart() code here ...
      // setShowPopup(true); etc.
    } catch (e) {
      console.error("Add to cart failed:", e);
      setError(e?.message || "Failed to add to cart");
      } finally {
        setSubmitting(false);
    }
  }

  return (
    <div className="relative">
      <button
        className="flex-1 flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-base h-12 px-4 bg-red-400 text-black hover:bg-red-500 font-semibold shadow-sm"
        onClick={handleAdd}
        disabled={submitting}
      >
         {submitting ? "Preparing..." : "Add to Cart"}
      </button>

      {showPopup && (
        <div
          style={{ top: `-50px`, width: `250px` }}
          className="absolute bg-pink-100 border-2 border-pink-300 text-pink-700 px-8 py-4 rounded-2xl shadow-2xl z-50 text-xl font-semibold flex items-center gap-2"
        >
          <span role="img" aria-label="cart">🛒</span>
          Added to cart!
        </div>
      )}
      {error && <p className="text-red-600 mt-2">{error}</p>}
    </div>
  );
}
