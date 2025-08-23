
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
      }
    }
  `;

  return await StorefrontFetch(query, { cartId, lines });
    
}

//Main Display function
export default function AddToCartButton({ variantId, quantity = 1, customAttributes = [] }) {

  //Loads cart id from session storage and sends passed data to the query function
  async function handleAdd() {
    const id = localStorage.getItem("shopify_cart_id");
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
        <button onClick={handleAdd}>
          Add to Cart
        </button>
    </div>
  );
}
