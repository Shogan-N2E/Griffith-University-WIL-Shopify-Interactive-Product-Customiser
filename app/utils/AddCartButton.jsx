import { useState } from "react";
import StorefrontFetch from "./ShopifyFetch_Storefront";

// shared GQL helper
export async function addToCart(cartId, lines) {
  const query = `
    mutation addToCart($cartId: ID!, $lines: [CartLineInput!]!) {
      cartLinesAdd(cartId: $cartId, lines: $lines) {
        cart { id }
        userErrors { field message }
      }
    }
  `;

  const response = await StorefrontFetch(query, { cartId, lines });
  if (!response) throw new Error("No response from StorefrontFetch");
  if (response.errors?.length) throw new Error(response.errors.map(e => e.message).join(", "));
  const errs = response.data?.cartLinesAdd?.userErrors;
  if (errs?.length) throw new Error(errs.map(e => e.message).join(", "));
  window.dispatchEvent(new Event("cartUpdated"));
  return response.data?.cartLinesAdd?.cart ?? null;
}

export default function AddToCartButton({
  variantId,
  quantity = 1,
  layers = [],
  addonTextVariantId = null,
  addonImageVariantId = null,
}) {
  const [showPopup, setShowPopup] = useState(false);
  const [error, setError] = useState("");

  async function ensureCart() {
    let cartId = localStorage.getItem("shopify_cart_id");
    if (cartId) return cartId;

    const createCartQuery = `
      mutation {
        cartCreate {
          cart { id checkoutUrl }
          userErrors { field message }
        }
      }
    `;
    const data = await StorefrontFetch(createCartQuery);
    const cart = data?.data?.cartCreate?.cart;
    if (!cart) throw new Error("Failed to create cart");
    localStorage.setItem("shopify_cart_id", cart.id);
    localStorage.setItem("shopify_checkout_url", cart.checkoutUrl);
    return cart.id;
  }

  async function handleAdd() {
    try {
      setError("");
      const cartId = await ensureCart();

      const textLayers = layers.filter(l => l.type === "text");
      const imageLayers = layers.filter(l => l.type === "image");
      const textCount = textLayers.length;
      const imageCount = imageLayers.length;

      // Build lines
      const lines = [
        {
          merchandiseId: variantId,
          quantity: Math.max(1, parseInt(quantity, 10) || 1),
          attributes: [
            { key: "Custom Designs", value: layers.map(l => `${l.type} - ${l.name}`).join(", ") }
          ],
        },
      ];

      // Aggregate add-ons (cleaner cart)
      if (addonTextVariantId && textCount > 0) {
        lines.push({
          merchandiseId: addonTextVariantId,
          quantity: textCount * Math.max(1, parseInt(quantity, 10) || 1),
          attributes: [
            { key: "Addon Type", value: "Text" },
            { key: "Count", value: String(textCount) },
          ],
        });
      }
      if (addonImageVariantId && imageCount > 0) {
        lines.push({
          merchandiseId: addonImageVariantId,
          quantity: imageCount * Math.max(1, parseInt(quantity, 10) || 1),
          attributes: [
            { key: "Addon Type", value: "Image" },
            { key: "Count", value: String(imageCount) },
          ],
        });
      }

      await addToCart(cartId, lines);

      setShowPopup(true);
      setTimeout(() => setShowPopup(false), 1000);
    } catch (e) {
      console.error("Add to cart failed:", e);
      setError(e?.message || "Failed to add to cart");
    }
  }

  return (
    <div className="relative">
      <button
        className="flex-1 flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-base ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-12 px-4 bg-red-400 text-black hover:bg-red-500 font-semibold shadow-sm"
        onClick={handleAdd}
      >
        Add to Cart
      </button>

      {showPopup && (
        <div
          style={{ top: `-50px`, width: `250px` }}
          className="absolute bg-pink-100 border-2 border-pink-300 text-pink-700 px-8 py-4 rounded-2xl shadow-2xl z-50 text-xl font-semibold flex items-center gap-2 animate-fadein drop-shadow-lg"
        >
          <span role="img" aria-label="cart">🛒</span>
          Added to cart!
        </div>
      )}
      {error && <p className="text-red-600 mt-2">{error}</p>}
    </div>
  );
}
