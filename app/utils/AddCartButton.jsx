
//Component script for the add to cart button
import StorefrontFetch from "./ShopifyFetch_Storefront";

//Sends the data to be inserted into shopify's cart API
async function addToCart(cartId, lines) {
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
    const response = await StorefrontFetch(query, { cartId, lines });

    // Check if fetch failed or returned no data
    if (!response) {
      throw new Error("No response from StorefrontFetch");
    }

    // GraphQL might return an `errors` array
    if (response.errors) {
      console.error("GraphQL Errors:", response.errors);
      throw new Error(response.errors.map(e => e.message).join(", "));
    }

    // Check for userErrors from Shopify mutation
    const userErrors = response.data?.cartLinesAdd?.userErrors;
    if (userErrors && userErrors.length > 0) {
      console.error("Shopify User Errors:", userErrors);
      throw new Error(userErrors.map(e => e.message).join(", "));
    }

    // If everything is fine, return the cart
    return response.data?.cartLinesAdd?.cart;

  } catch (error) {
    console.error("addToCart failed:", error);
    throw error;
  }
}


//Main Display function
export default function AddToCartButton({ variantId, quantity = 1, customAttributes = []}) {

  //Loads cart id from session storage and sends passed data to the query function
  async function handleAdd() {
    const id = localStorage.getItem("shopify_cart_id");
    //setShowPopup(true);
    //setTimeout(() => setShowPopup(false), 1000);
    await addToCart(id, [
      {
        merchandiseId: variantId,
        quantity,
        attributes: customAttributes,
      },
    ]);
    alert("Added to cart!");
  }

  return (
    <div>
        <button 
        className="flex-1 flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-base ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-12 px-4 bg-red-400 text-black hover:bg-red-500 font-semibold shadow-sm"
        onClick={handleAdd}>
          Add to Cart
        </button>
    </div>
  );
}
