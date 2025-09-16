//Component script for the checkout button.
import StorefrontFetch from "./ShopifyFetch_Storefront";
import { useEffect, useState } from "react";


/*
-----Creates a new cart in Shopify using the Storefront API-----
 * Returns cart ID + checkout URL.
 */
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

  if (!data) {
    throw new Error("No response from Shopify");
  }

  if (data.errors) {
    console.error("GraphQL errors:", data.errors);
    throw new Error("Shopify GraphQL error (check console)");
  }

  if (data.data?.cartCreate?.userErrors?.length) {
    console.error("Shopify user errors:", data.data.cartCreate.userErrors);
    throw new Error("Shopify user error (check console)");
  }

  if (!data.data?.cartCreate?.cart) {
    console.error("Unexpected Shopify response:", data);
    throw new Error("Cart was not returned from Shopify");
  }

  return data.data.cartCreate.cart;
}

/*
 * Retrieves the total cart quantity by ID from Shopify.
 */
async function fetchCartQuantity(cartId) {
  const query = `
    query getCart($cartId: ID!) {
      cart(id: $cartId) {
        id
        totalQuantity
      }
    }
  `;

  const data = await StorefrontFetch(query, {cartId});
  //console.log(data);
  if (!data) {
    throw new Error("No response from Shopify");
  }

  if (data.errors) {
    console.error("GraphQL errors:", data.errors);
    throw new Error("Shopify GraphQL error (check console)");
  }

  if (data.data?.cart?.userErrors?.length) {
    console.error("Shopify user errors:", data.data.cartCreate.userErrors);
    throw new Error("Shopify user error (check console)");
  }

  if (!data.data?.cart) {
    console.log("Unexpected Shopify response:", data);
    throw new Error("Cart quantity was not returned from Shopify");
  }
  return data?.data?.cart?.totalQuantity ?? 0;
}



export default function CheckoutButton() {
  // Track Shopify cart state
  const [cartId, setCartId] = useState(null);
  const [checkOutUrl, setCheckoutUrl] = useState(null);
  const [cartCount, setCartCount] = useState(0);

  
  // On mount: load existing cart from localStorage or create new one
  useEffect(() => {
    const existing = localStorage.getItem("shopify_cart_id");
    const hasCheckoutURL = localStorage.getItem("shopify_checkout_url");

    if (existing) {
      setCartId(existing);
      updateCartQuantity(existing);
    } else {
      InitCart();
    }

    if (hasCheckoutURL) {
      setCheckoutUrl(hasCheckoutURL);
    }
    //console.log("cartcount", {cartCount})
  }, []);

// Watch for custom "cartUpdated" events and refresh quantity
useEffect(() => {
  async function handleCartUpdate() {
    if (cartId) {
      await updateCartQuantity(cartId);
    }
  }

  window.addEventListener("cartUpdated", handleCartUpdate);
  return () => window.removeEventListener("cartUpdated", handleCartUpdate);
}, [cartId]);

  // Creates a new cart and saves ID + checkout URL to localStorage
async function InitCart() {
  if (!cartId) {
    const cart = await createCart();
    const id = cart.id;
    const url = cart.checkoutUrl;

    // Persist in localStorage
    localStorage.setItem("shopify_cart_id", id);
    localStorage.setItem("shopify_checkout_url", url);

    setCartId(id);
    setCheckoutUrl(url);
    updateCartQuantity(id);
  }
}
  // Updates cart count by fetching latest totalQuantity
  async function updateCartQuantity(id) {
    const quantity = await fetchCartQuantity(id);
    setCartCount(quantity);
  }

  // Redirects user to Shopify checkout page.
  function handleCheckout() {
    if (checkOutUrl) {
      window.top.location.href = checkOutUrl;
    }
  }

  // Clears local cart info and creates a fresh empty cart.
  async function clearLocal() {
    localStorage.removeItem("shopify_cart_id");
    localStorage.removeItem("shopify_checkout_url");

    const cart = await createCart();
    const id = cart.id;
    const url = cart.checkoutUrl;

    localStorage.setItem("shopify_cart_id", id);
    localStorage.setItem("shopify_checkout_url", url);

    setCartId(id);
    setCheckoutUrl(url);
    updateCartQuantity(id);
  }

  return (
    <div>
      <div className="flex gap-4 items-center">
        <div className="relative">
          {/* Checkout button with cart badge */}
          <button
            onClick={handleCheckout}
            className="flex-1 flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-base ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-12 px-4 bg-red-400 text-black hover:bg-red-500 font-semibold shadow-sm"
          >
            Checkout
          </button>

          {/* Badge showing cart count */}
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
      {/*<p>{checkOutUrl}</p>*/}
    </div>
  );
}