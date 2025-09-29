import StorefrontFetch from "./ShopifyFetch_Storefront";
import { useEffect, useState } from "react";

// Creates a new cart in the Shopify cart API
async function createCart() {
  const query = `
    mutation {
      cartCreate {
        cart {
          id
          checkoutUrl
        }
        userErrors {
          field
          message
        }
      }
    }
  `;
  const data = await StorefrontFetch(query);
  if (!data) throw new Error("No response from Shopify");
  if (data.errors) throw new Error("Shopify GraphQL error (check console)");
  if (data.data?.cartCreate?.userErrors?.length) throw new Error("Shopify user error (check console)");
  if (!data.data?.cartCreate?.cart) throw new Error("Cart was not returned from Shopify");
  return data.data.cartCreate.cart;
}

// Get cart quantity in the Shopify cart API
async function fetchCartQuantity(cartId) {
  const query = `
    query getCart($cartId: ID!) {
      cart(id: $cartId) {
        id
        totalQuantity
      }
    }
  `;
  const data = await StorefrontFetch(query, { cartId });
  if (!data) throw new Error("No response from Shopify");
  if (data.errors) throw new Error("Shopify GraphQL error (check console)");
  if (data.data?.cart?.userErrors?.length) throw new Error("Shopify user error (check console)");
  if (!data.data?.cart) throw new Error("Cart quantity was not returned from Shopify");
  return data?.data?.cart?.totalQuantity ?? 0;
}

// Add multiple items to cart
async function addItemsToCart(cartId, lineItems) {
  const mutation = `
    mutation cartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) {
      cartLinesAdd(cartId: $cartId, lines: $lines) {
        cart {
          id
          checkoutUrl
        }
        userErrors {
          field
          message
        }
      }
    }
  `;
  const variables = { cartId, lines: lineItems };
  const data = await StorefrontFetch(mutation, variables);
  if (data.errors || data.data?.cartLinesAdd?.userErrors?.length) {
    throw new Error("Error adding items to cart");
  }
  return data.data.cartLinesAdd.cart;
}

export default function CheckoutButton({ cartItems }) {
  const [cartId, setCartId] = useState(null);
  const [checkOutUrl, setCheckoutUrl] = useState(null);
  const [cartCount, setCartCount] = useState(0);

  useEffect(() => {
    async function init() {
      try {
        const existing = localStorage.getItem("shopify_cart_id");
        const hasCheckoutURL = localStorage.getItem("shopify_checkout_url");

        if (existing) {
          setCartId(existing);
          await updateCartQuantity(existing);
        } else {
          const cart = await createCart();
          const id = cart.id;
          const url = cart.checkoutUrl;
          localStorage.setItem("shopify_cart_id", id);
          localStorage.setItem("shopify_checkout_url", url);
          setCartId(id);
          setCheckoutUrl(url);
          await updateCartQuantity(id);
        }

        if (hasCheckoutURL) {
          setCheckoutUrl(hasCheckoutURL);
        }
      } catch (err) {
        console.error("Init error:", err);
      }
    }
    init();
  }, []);

  useEffect(() => {
    if (cartId) {
      updateCartQuantity(cartId);
    }
  }, [cartId]);

  useEffect(() => {
    function handleCartUpdate() {
      if (cartId) {
        updateCartQuantity(cartId);
      }
    }
    window.addEventListener("cartUpdated", handleCartUpdate);
    return () => window.removeEventListener("cartUpdated", handleCartUpdate);
  }, [cartId]);

  async function updateCartQuantity(id) {
    try {
      const quantity = await fetchCartQuantity(id);
      setCartCount(quantity);
    } catch (err) {
      console.error("Update cart quantity error:", err);
    }
  }

  async function handleCheckout() {
    try {
      if (cartId && cartItems && cartItems.length) {
        await addItemsToCart(cartId, cartItems);
        await updateCartQuantity(cartId);
        window.top.location.href = checkOutUrl;
      } else if (checkOutUrl) {
        window.top.location.href = checkOutUrl;
      }
    } catch (err) {
      console.error("Checkout error:", err);
    }
  }

  async function clearLocal() {
    try {
      localStorage.removeItem("shopify_cart_id");
      localStorage.removeItem("shopify_checkout_url");
      const cart = await createCart();
      const id = cart.id;
      const url = cart.checkoutUrl;
      localStorage.setItem("shopify_cart_id", id);
      localStorage.setItem("shopify_checkout_url", url);
      setCartId(id);
      setCheckoutUrl(url);
      await updateCartQuantity(id);
    } catch (err) {
      console.error("Clear local error:", err);
    }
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
            onClick={clearLocal}
            className="flex-1 flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-base ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-12 px-4 bg-red-400 text-black hover:bg-red-500 font-semibold shadow-sm"
          >
            Empty Cart
          </button>
        </div>
      </div>
    </div>
  );
}
