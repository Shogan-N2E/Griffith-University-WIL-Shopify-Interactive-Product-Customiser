import { useState} from "react";
// Helper for sending GraphQL queries to Shopify Storefront API
import StorefrontFetch from "./ShopifyFetch_Storefront";




/* 
-----Renders a button that adds a product to the Shopify cart-----
*Arguments:
*variantId: ID of product variant in shopify
*quantity: Number of items to be added(default is 1)
*customAtrributes: Extra details to be listed in checkout window with product 
*/
export default function AddToCartButton({ variantId, quantity = 1, customAttributes = []}) {
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");


  /*
  *Sends the data to be inserted into shopify's cart API
  *Props:
  *cartId - identifies the sessions cart
  *lines - Adds the product data to the cart 
  */
  async function addToCart(cartId, lines) {
      setError("");
      setSuccess("");
      
    const query = `
      mutation addToCart($cartId: ID!, $lines: [CartLineInput!]!) {
        cartLinesAdd(cartId: $cartId, lines: $lines) {
          cart {
            id
            lines(first: 10) {
              edges {
                node {
                  id
                  quantity
                  attributes {
                    key
                    value
                  }
                }
              }
            }
          }
          userErrors {
            field
            message
          }
        }
      }
    `;

    try {
      // Execute mutation request using Shopify Storefront API
      const response = await StorefrontFetch(query, { cartId, lines });

      // Ensure response was received
      if (!response) {
        throw new Error("No response from StorefrontFetch");
      }

      // Handle top-level GraphQL errors
      if (response.errors) {
        console.error("GraphQL Errors:", response.errors);
        throw new Error(response.errors.map(e => e.message).join(", "));
      }

      // Handle Shopify-specific user errors
      if (response.data?.cartLinesAdd?.userErrors?.length > 0) {
        // Show first error (usually about exceeding stock)
        setError(response.data?.cartLinesAdd?.userErrors[0].message);
      } else {
        // Dispatch event to notify other components that the cart has been updated
        window.dispatchEvent(new Event("cartUpdated"));

        // Show temporary popup notification
        setShowPopup(true);
        setTimeout(() => setShowPopup(false), 1000);;
      }

      return;

    } catch (error) {
      console.error("addToCart failed:", error);
      throw error;
    }
  }

  const [showPopup, setShowPopup] = useState(false);

  // Handles button click: retrieves cart ID, adds product, and shows confirmation popup
  async function handleAdd() {
    const id = localStorage.getItem("shopify_cart_id"); //Pulls cart id from local storage.
    if(quantity < 1) quantity = 1; //Ensures the quantity is within range.

    // Call helper function to perform mutation
    await addToCart(id, [
      {
        merchandiseId: variantId,
        quantity,
        attributes: customAttributes,
      },
    ]);
  }

  return (
    <div>
      {/* "Add to Cart" button */}
        <button 
        className="flex-1 flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-base ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-12 px-4 bg-red-400 text-black hover:bg-red-500 font-semibold shadow-sm"
        onClick={handleAdd}>
          Add to Cart
        </button>
        
        {/* Confirmation popup shown briefly after adding to cart */}
        <div className="relative">
          {showPopup && (
          <div style={{ top: `-50px`, width: `250px`}} className="absolute bg-pink-100 border-2 border-pink-300 text-pink-700 px-8 py-4 rounded-2xl shadow-2xl z-50 text-xl font-semibold items-center gap-2 animate-fadein drop-shadow-lg">
            <span role="img" aria-label="cart">🛒</span>
            Added to cart!
          </div>
        )}
        </div>
        {error && <p className="text-red-600 mt-2">{error}</p>}
    </div>
  );
}
