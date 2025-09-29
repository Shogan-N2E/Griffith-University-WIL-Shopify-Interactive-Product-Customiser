import { useEffect, useState } from "react";
import { addToCart, fetchCartById } from "../utils/AddCartButton";
import CheckoutButton from "../utils/CheckoutButton";
import StorefrontFetch from "../utils/ShopifyFetch_Storefront";

// Addon variant IDs
const TEXT_ADDON_VARIANT_ID = "gid://shopify/ProductVariant/47233234960639";
const IMAGE_ADDON_VARIANT_ID = "gid://shopify/ProductVariant/47240259207423";

export default function StorefrontCartCheckout({ textLayers = [], imageLayers = [] }) {
  const [cartId, setCartId] = useState(null);
  const [cartItems, setCartItems] = useState([]);
  const [subtotal, setSubtotal] = useState(0);
  const [product, setProduct] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);

  // Fetch first product and set variant
  useEffect(() => {
    async function fetchProduct() {
      const query = `
        {
          products(first: 1) {
            edges {
              node {
                id
                title
                variants(first: 10) {
                  edges {
                    node {
                      id
                      title
                      price { amount }
                    }
                  }
                }
              }
            }
          }
        }
      `;
      const data = await StorefrontFetch(query);
      const prod = data?.data?.products?.edges?.[0]?.node;
      setProduct(prod);
      if (prod?.variants?.edges?.length) {
        setSelectedVariant(prod.variants.edges[0].node.id);
      }
    }
    fetchProduct();
    // Restore cart from localStorage
    const existing = localStorage.getItem("shopify_cart_id");
    if (existing) setCartId(existing);
  }, []);

  // Fetch cart info when cartId changes
  useEffect(() => {
    async function fetchCart() {
      if (!cartId) return;
      try {
        const cart = await fetchCartById(cartId);
        setCartItems(cart.lines.edges.map(edge => edge.node));
        setSubtotal(parseFloat(cart.cost.subtotalAmount.amount));
      } catch (err) {
        console.error("Failed to fetch cart:", err);
      }
    }
    fetchCart();
  }, [cartId]);

  // Add to cart handler: adds main product and addon products
  async function handleAddToCart() {
    if (!selectedVariant) return;
    const lineItems = [
      {
        merchandiseId: selectedVariant,
        quantity: parseInt(quantity, 10),
        attributes: [
          { key: "Text Layers", value: textLayers.map(l => l.name).join(", ") },
          { key: "Image Layers", value: imageLayers.map(l => l.name).join(", ") }
        ]
      }
    ];
    // Add text addon line item if there are text layers
    if (textLayers.length > 0) {
      lineItems.push({
        merchandiseId: TEXT_ADDON_VARIANT_ID,
        quantity: textLayers.length,
        attributes: [
          { key: "Addon Type", value: "Extra Text" }
        ]
      });
    }
    // Add image addon line item if there are image layers
    if (imageLayers.length > 0) {
      lineItems.push({
        merchandiseId: IMAGE_ADDON_VARIANT_ID,
        quantity: imageLayers.length,
        attributes: [
          { key: "Addon Type", value: "Extra Image" }
        ]
      });
    }
    try {
      await addToCart(cartId, lineItems);
    } catch (err) {
      console.error("Failed to add to cart:", err);
    }
  }

  if (!product) {
    return <div>Loading product...</div>;
  }

  // Calculate total price based on selected variant and quantity
  const selectedVariantObj = product.variants.edges.find(v => v.node.id === selectedVariant);
  const basePrice = selectedVariantObj ? parseFloat(selectedVariantObj.node.price.amount) : 0;
  const totalPrice = (basePrice * quantity).toFixed(2);

  return (
    <div>
      <h1>{product.title}</h1>
      <div>
        <label>
          Variant:
          <select
            value={selectedVariant || ""}
            onChange={e => setSelectedVariant(e.target.value)}
          >
            {product.variants.edges.map(v => (
              <option key={v.node.id} value={v.node.id}>
                {v.node.title}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div>
        <label>
          Quantity:
          <input
            type="number"
            min="1"
            value={quantity}
            onChange={e => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
          />
        </label>
      </div>
      <div>
        <button type="button" onClick={handleAddToCart}>
          Add to Cart
        </button>
        {cartId && <CheckoutButton cartId={cartId} />}
      </div>
      <div>
        <h2>Cart Summary</h2>
        <ul>
          {cartItems.map(item => (
            <li key={item.id}>
              {item.merchandise?.product?.title} — {item.quantity} × ${item.merchandise?.priceV2?.amount}
            </li>
          ))}
        </ul>
        <div>Subtotal: ${subtotal.toFixed(2)}</div>
        <div>Total Price: ${totalPrice}</div>
      </div>
    </div>
  );
}
