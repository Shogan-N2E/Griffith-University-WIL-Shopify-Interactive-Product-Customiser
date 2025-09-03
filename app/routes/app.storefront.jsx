//Working example webpage which demonstrates the add to cart and checkout functionality
import { useEffect, useState } from "react";
import AddToCartButton from "../utils/AddCartButton";
import { AdminFetch } from "../utils/ShopifyFetch_Admin";
import CheckoutButton from "../utils/CheckoutButton";

// Query to fetches first product and its variant information
async function fetchFirstProduct() {
  const query = `
    {
      products(first: 1) {
        edges {
          node {
            id
            title
            description
            images(first: 1) {
              edges {
                node {
                  url
                  altText
                }
              }
            }
            variants(first: 10) {
              edges {
                node {
                  id
                  title
                }
              }
            }
          }
        }
      }
    }
  `;

  try {
    const data = await AdminFetch(query);

    if (!data?.data?.products?.edges?.length) {
      throw new Error("No products returned — check if your store has products published to the Storefront API.");
    }

    return data.data.products.edges[0].node;
  } catch (err) {
    console.error("Failed to fetch first product:", err);

    return null; // return null so frontend can show fallback UI
  }
}

//Main display function
export default function ProductTester() {
  //Hooks for handling cart information
  const [cartId, setCartId] = useState(null);
  const [checkOutUrl, setCheckoutUrl] = useState(null);

  //Hooks for handling the data that will be inputed to the cart
  const [product, setProduct] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [formData, setFormData] = useState({
    color: "",
    design: "",
    size: "",
    quantity: 1,
  });

  //Dynamic display loop. 
  useEffect(() => {
    //Fetch and store product data.
    (async () => {
      //This grabs first item, need to feed product into this
      const prod = await fetchFirstProduct();
      setProduct(prod);
      if (prod.variants.edges.length > 0) {
        setSelectedVariant(prod.variants.edges[0].node.id);
      }
    })();

    //Set cart data
    const existing = localStorage.getItem("shopify_cart_id");
    const hasCheckoutURL = localStorage.getItem("shopify_checkout_url");
    if (existing) setCartId(existing);
    if (hasCheckoutURL) setCheckoutUrl(hasCheckoutURL);
  }, []);

  function handleChange(e) {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  }

  //Fallback display if the script fails.
if (!product) {
  return (
    <div>
      <p>⚠️ Could not load product. Check console for error details.</p>
    </div>
  );
}

  return (
    <div>
      <h1>{product.title}</h1>
      <p>{product.description}</p>
      <div>
      {product.images.edges.length > 0 && (
        <img 
          src={product.images.edges[0].node.url} 
          alt={product.images.edges[0].node.altText || "Product image"}
          style={{ width: "300px", height: "300px", objectFit: "fit" }} 
      />
      )}
      </div>
      <div>
        <div>
          <label>
            Variant:
            <select
              name="variant"
              onChange={(e) => setSelectedVariant(e.target.value)}
              value={selectedVariant || ""}
            >
              {product.variants.edges.map((v) => (
                <option key={v.node.id} value={v.node.id}>
                  {v.node.title}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div>
          <label>
            Color:
            <input
              type="text"
              name="color"
              value={formData.color}
              onChange={handleChange}
            />
          </label>
        </div>
        <div>
          <label>
            Design:
            <input
              type="text"
              name="design"
              value={formData.design}
              onChange={handleChange}
            />
          </label>
        </div>
        <div>
          <label>
            Size:
            <input
              type="text"
              name="size"
              value={formData.size}
              onChange={handleChange}
            />
          </label>
        </div>
        <div>
          <label>
            Quantity:
            <input
              type="number"
              name="quantity"
              min="1"
              value={formData.quantity}
              onChange={handleChange}
            />
          </label>
        </div>
      </div>
      {/* Hook into your existing button */}
      <AddToCartButton
        variantId={selectedVariant}
        quantity={parseInt(formData.quantity, 10)}
        customAttributes={[
          { key: "Color", value: formData.color },
          { key: "Design", value: formData.design },
          { key: "Size", value: formData.size },
        ]}
      />
      <CheckoutButton />
    </div>
  );
}
