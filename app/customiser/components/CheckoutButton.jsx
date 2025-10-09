/**
 * CheckoutButton.jsx
 * -----------------------------------------------------------------------------
 * PURPOSE
 *  Manage a lightweight Shopify cart lifecycle on the client and present
 *  a Checkout CTA with a live cart quantity badge. Also provides an "Empty Cart"
 *  utility that resets the local cart to a fresh one.
 *
 * WHAT THIS COMPONENT DOES
 *  1) On first mount:
 *     - Reads `shopify_cart_id` and `shopify_checkout_url` from localStorage.
 *     - If missing, creates a new cart via Storefront GraphQL `cartCreate`.
 *     - Fetches and displays the cart total quantity badge.
 *  2) Subscribes to a custom `cartUpdated` window event so other parts of the
 *     app can notify it to refresh the quantity badge.
 *  3) Clicking "Checkout" navigates the *top* window to the saved checkout URL.
 *  4) "Empty Cart" clears local storage and immediately provisions a new cart.
 *
 * PROPS
 *  - None (the component owns its own cart state using localStorage + Shopify).
 *
 * DEPENDENCIES
 *  - StorefrontFetch: thin wrapper for Shopify Storefront GraphQL calls.
 *
 * STORAGE KEYS
 *  - "shopify_cart_id"       → the current cart GID.
 *  - "shopify_checkout_url"  → the checkout URL for redirect.
 *
 * EVENTS
 *  - Listens for `window` "cartUpdated" (no payload). When fired, the component
 *    re-queries the cart quantity with the current `cartId`.
 *
 * UX NOTES
 *  - Shows a small rounded badge with the total cart quantity when > 0.
 *  - Buttons have consistent rounded styling with hover/focus states.
 *
 * ERROR HANDLING
 *  - Throws on hard Storefront API failures in helper functions.
 *  - In effects and handlers, errors are not shown in the UI by design;
 *    integrate a toast/logger upstream if you need user-facing feedback.
 */

import StorefrontFetch from "../utils/ShopifyFetch_Storefront";
import { useEffect, useState } from "react";

/** Create a new cart (id + checkoutUrl) via Storefront GraphQL. */
async function createCart() {
  const query = `
    mutation {
      cartCreate {
        cart { id checkoutUrl }
        userErrors { field message }
      }
    }
  `;
  const data = await StorefrontFetch(query);
  if (!data) throw new Error("No response from Shopify");
  if (data.errors?.length) throw new Error("Shopify GraphQL error");
  const errs = data.data?.cartCreate?.userErrors;
  if (errs?.length) throw new Error(errs.map(e => e.message).join(", "));
  const cart = data.data?.cartCreate?.cart;
  if (!cart) throw new Error("Cart was not returned from Shopify");
  return cart;
}

/** Fetch the current totalQuantity for a cart id. */
async function fetchCartQuantity(cartId) {
  const query = `
    query getCart($cartId: ID!) {
      cart(id: $cartId) { id totalQuantity }
    }
  `;
  const data = await StorefrontFetch(query, { cartId });
  if (!data) throw new Error("No response from Shopify");
  if (data.errors?.length) throw new Error("Shopify GraphQL error");
  return data?.data?.cart?.totalQuantity ?? 0;
}

export default function CheckoutButton() {
  // Persistent identifiers (mirrored from localStorage on mount)
  const [cartId, setCartId] = useState(null);
  const [checkoutUrl, setCheckoutUrl] = useState(null);

  // Live badge count (derived from Storefront `totalQuantity`)
  const [cartCount, setCartCount] = useState(0);

  /**
   * BOOTSTRAP
   * - Try to load existing cart id/URL from localStorage.
   * - If missing, create a fresh cart and persist its id & checkout URL.
   * - In both cases, query `totalQuantity` to show the badge.
   */
  useEffect(() => {
    (async () => {
      const existingId = localStorage.getItem("shopify_cart_id");
      const existingUrl = localStorage.getItem("shopify_checkout_url");

      if (existingId) {
        setCartId(existingId);
        setCartCount(await fetchCartQuantity(existingId));
      } else {
        const cart = await createCart();
        localStorage.setItem("shopify_cart_id", cart.id);
        localStorage.setItem("shopify_checkout_url", cart.checkoutUrl);
        setCartId(cart.id);
        setCheckoutUrl(cart.checkoutUrl);
        setCartCount(await fetchCartQuantity(cart.id));
      }

      if (existingUrl) setCheckoutUrl(existingUrl);
    })();
  }, []);

  /**
   * EXTERNAL CART UPDATES
   * - Other components can dispatch `window.dispatchEvent(new Event("cartUpdated"))`
   *   after mutating the cart; we refresh the quantity when we hear it.
   */
  useEffect(() => {
    async function onUpdate() {
      if (cartId) setCartCount(await fetchCartQuantity(cartId));
    }
    window.addEventListener("cartUpdated", onUpdate);
    return () => window.removeEventListener("cartUpdated", onUpdate);
  }, [cartId]);

  /** Navigate to the persisted checkout URL (top window for iframes). */
  function handleCheckout() {
    if (checkoutUrl) {
      window.top.location.href = checkoutUrl;
    }
  }

  /**
   * EMPTY CART (LOCAL RESET)
   * - Clears stored ids, provisions a new cart, persists new ids,
   *   and refreshes the badge count immediately.
   */
  async function emptyCartLocal() {
    localStorage.removeItem("shopify_cart_id");
    localStorage.removeItem("shopify_checkout_url");
    const cart = await createCart();
    localStorage.setItem("shopify_cart_id", cart.id);
    localStorage.setItem("shopify_checkout_url", cart.checkoutUrl);
    setCartId(cart.id);
    setCheckoutUrl(cart.checkoutUrl);
    setCartCount(await fetchCartQuantity(cart.id));
  }

  return (
    <div>
      <div className="flex gap-4 items-center">
        {/* Checkout CTA + quantity badge */}
        <div className="relative">
          <button
            onClick={handleCheckout}
            className="flex-1 flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-base ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-12 px-4 bg-red-400 text-black hover:bg-red-500 font-semibold shadow-sm"
          >
            Checkout
          </button>
          {cartCount > 0 && (
            <span className="absolute -top-2 -right-2 bg-sky-400 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold">
              {cartCount}
            </span>
          )}
        </div>

        {/* Local “empty cart” reset */}
        <div>
          <button
            onClick={emptyCartLocal}
            className="flex-1 flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-base ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-12 px-4 bg-red-400 text-black hover:bg-red-500 font-semibold shadow-sm"
          >
            Empty Cart
          </button>
        </div>
      </div>
    </div>
  );
}
