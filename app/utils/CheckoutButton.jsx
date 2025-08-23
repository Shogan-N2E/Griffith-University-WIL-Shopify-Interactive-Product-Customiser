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
        <button onClick={handleCheckout}>
            Checkout
         </button>
      </div>
      <button onClick={clearLocal}>
          Clear storage
        </button>
      <div>
        {cartId ?
        (<h1>Cart ID: {cartId}</h1>) :
        (<h1>No cart id</h1>
          )}
      </div>
      <div>
        {checkOutUrl ?
        (<h1>Checkout URL: {checkOutUrl}</h1>) :
        (<h1>No checkout url found</h1>
          )}
      </div>
    </div>
  );
}