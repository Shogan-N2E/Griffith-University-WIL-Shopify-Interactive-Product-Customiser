import StorefrontFetch from "../utils/ShopifyFetch_Storefront";
import { useEffect, useState } from "react";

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
  const [cartId, setCartId] = useState(null);
  const [checkoutUrl, setCheckoutUrl] = useState(null);
  const [cartCount, setCartCount] = useState(0);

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

  useEffect(() => {
    async function onUpdate() {
      if (cartId) setCartCount(await fetchCartQuantity(cartId));
    }
    window.addEventListener("cartUpdated", onUpdate);
    return () => window.removeEventListener("cartUpdated", onUpdate);
  }, [cartId]);

  function handleCheckout() {
    if (checkoutUrl) {
      window.top.location.href = checkoutUrl;
    }
  }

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
