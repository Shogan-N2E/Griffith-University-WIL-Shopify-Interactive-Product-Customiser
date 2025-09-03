//Component script for the checkout button.
import StorefrontFetch from "./ShopifyFetch_Storefront";
import { useEffect, useState } from "react";

//Creates a new cart in the shopify cart API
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

//Main display function
export default function CheckoutButton() {
  //Hooks for handling cart data
  const [cartId, setCartId] = useState(null);
  const [checkOutUrl, setCheckoutUrl] = useState(null);

  //Dynamic Display Loop
  useEffect(() => {
    //If cart not found, create one
    if(!cartId) InitCheckOut();

    //Handle cart data changes.
    const existing = localStorage.getItem("shopify_cart_id");
    const hasCheckoutURL = localStorage.getItem("shopify_checkout_url");
    if (existing) setCartId(existing);
    if (hasCheckoutURL) setCheckoutUrl(hasCheckoutURL);
  }, []);

  //Creates cart and saves the provided cart id and url to local session storage.
  async function InitCheckOut() {
    let id = cartId;
    let url = checkOutUrl;
    if (!id) {
      const cart = await createCart();
      id = cart.id;
      url = cart.checkoutUrl;
      localStorage.setItem("shopify_cart_id", id);
      localStorage.setItem("shopify_checkout_url", url);
    }
  }

  //Redirects webpage to the shopify built in checkout
  function handleCheckout() {
    if (checkOutUrl) {
      window.top.location.href = checkOutUrl;
    }
  }

  //Wipes cart information #NOTE: Find better way to do this
  function clearLocal(){
    localStorage.clear();
    setCartId(null);
    setCheckoutUrl(null);
    InitCheckOut();
  }

  return (
    <div>
      <div>
        <button
        onClick={handleCheckout}
        className="flex-1 flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-base ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-12 px-4 bg-red-400 text-black hover:bg-red-500 font-semibold shadow-sm"
>
            Checkout
         </button>
        </div>
      <div>
        <button
        onClick={clearLocal}
        className="flex-1 flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-base ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-12 px-4 bg-red-400 text-black hover:bg-red-500 font-semibold shadow-sm"
>
            clear cache
         </button>
        </div>
        <div>
          <p>{checkOutUrl}</p>
        </div>        
    </div>
  );
}