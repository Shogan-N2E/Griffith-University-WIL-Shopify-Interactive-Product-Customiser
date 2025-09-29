import { useState } from "react";
import StorefrontFetch from "./ShopifyFetch_Storefront";

// Add items to cart by cart ID
export async function addToCart(cartId, lines) {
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
                merchandise {
                  product {
                    title
                  }
                  priceV2 {
                    amount
                  }
                }
                attributes {
                  key
                  value
                }
              }
            }
          }
          cost {
            subtotalAmount {
              amount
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

    if (!response) throw new Error("No response from StorefrontFetch");

    if (response.errors) {
      console.error("GraphQL Errors:", response.errors);
      throw new Error(response.errors.map(e => e.message).join(", "));
    }

    const userErrors = response.data?.cartLinesAdd?.userErrors;
    if (userErrors && userErrors.length > 0) {
      console.error("Shopify User Errors:", userErrors);
      throw new Error(userErrors.map(e => e.message).join(", "));
    }

    window.dispatchEvent(new Event("cartUpdated"));

    return response.data?.cartLinesAdd?.cart;
  } catch (error) {
    console.error("addToCart failed:", error);
    throw error;
  }
}

// Fetch cart details by ID
export async function fetchCartById(cartId) {
  const query = `
    query getCart($id: ID!) {
      cart(id: $id) {
        id
        lines(first: 20) {
          edges {
            node {
              id
              quantity
              merchandise {
                product {
                  title
                }
                priceV2 {
                  amount
                }
              }
              attributes {
                key
                value
              }
            }
          }
        }
        cost {
          subtotalAmount {
            amount
          }
        }
      }
    }
  `;
  try {
    const response = await StorefrontFetch(query, { id: cartId });
    return response?.data?.cart || null;
  } catch (error) {
    console.error("fetchCartById failed:", error);
    return null;
  }
}

// Main AddToCartButton component
export default function AddToCartButton({
  variantId,
  quantity = 1,
  layers = [],
}) {
  const [showPopup, setShowPopup] = useState(false);
  const [cartInfo, setCartInfo] = useState(null);

  // Variant IDs for addons
  const textAddonVariantId = "gid://shopify/ProductVariant/47233234960639";
  const imageAddonVariantId = "gid://shopify/ProductVariant/47240259207423";

  async function handleAdd() {
    try {
      let cartId = localStorage.getItem("shopify_cart_id");

      // Create cart if needed
      if (!cartId) {
        const createCartQuery = `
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
        const data = await StorefrontFetch(createCartQuery);
        cartId = data.data.cartCreate.cart.id;
        localStorage.setItem("shopify_cart_id", cartId);
        localStorage.setItem("shopify_checkout_url", data.data.cartCreate.cart.checkoutUrl);
      }

      setShowPopup(true);
      setTimeout(() => setShowPopup(false), 1000);

      // Prepare line items
      const lineItems = [
        {
          merchandiseId: variantId,
          quantity,
          attributes: [
            { key: "Custom Designs", value: layers.map(l => `${l.type} - ${l.name}`).join(", ") }
          ]
        }
      ];

      // Add a line item for each text layer
      const textLayers = layers.filter(l => l.type === "text");
      textLayers.forEach(layer => {
        lineItems.push({
          merchandiseId: textAddonVariantId,
          quantity,
          attributes: [{ key: "Addon Text", value: layer.name }]
        });
      });

      // Add a line item for each image layer
      const imageLayers = layers.filter(l => l.type === "image");
      imageLayers.forEach(layer => {
        lineItems.push({
          merchandiseId: imageAddonVariantId,
          quantity,
          attributes: [{ key: "Addon Image", value: layer.name }]
        });
      });

      await addToCart(cartId, lineItems);

      const updatedCart = await fetchCartById(cartId);
      setCartInfo(updatedCart);

    } catch (err) {
      console.error("Add to cart error:", err);
    }
  }

  return (
    <div>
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

      {cartInfo && cartInfo.cost && (
        <div className="mt-2 text-sm text-gray-700">
          Subtotal: ${parseFloat(cartInfo.cost.subtotalAmount.amount).toFixed(2)}
        </div>
      )}
    </div>
  );
}
