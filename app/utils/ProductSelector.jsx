import { Button } from "@shopify/polaris";
import { useState } from "react";

/**
 * ProductSelector
 *
 * Lets a user pick a Shopify product via the App Bridge resource picker.
 * Displays the selected product details and returns selection to parent.
 *
 * Props:
 * - onSelect: callback function to send selected product data to parent
 */

export default function ProductSelector({ onSelect }) {
  const [product, setProduct] = useState(null);

  /*
  -----Opens Shopify resource picker and handles product selection-----
   */
  const selectProduct = async () => {
    // Ensure Shopify App Bridge is available
    if (!window.shopify) {
      console.error("Shopify App Bridge is not available.");
      return;
    }
    // Open product picker dialog
    const selected = await window.shopify.resourcePicker({
      type: "product",
      action: "select",
    });
    
    // If user selected at least one product
    if (selected && selected.length > 0) {
      const { id, title, variants, images, handle } = selected[0];

      const selectedVariant = variants?.[0];

      const imageUrl = selectedVariant?.image?.originalSrc || images?.[0]?.originalSrc || null;
      
      // Normalize product data for local use and parent callback
      const productData = {
        id,
        title,
        handle,
        variantId: selectedVariant?.id || null,
        imageUrl,
      };
      setProduct(productData);

      // Pass selected product up to parent
      if (onSelect) {
        onSelect(productData);
      }
    }
  };

  //-----Render-----
  return (
    <div>
      <Button onClick={selectProduct}>
        {product ? `Selected: ${product.title}` : "Select a Product"}
      </Button>

      {/* Display product preview if one is selected */}
      {product && (
        <div>
          <img
            src={product.imageUrl}
            alt={product.title}
            style={{ maxWidth: "100px" }}
          />
          <p>{product.title}</p>
          <p>Product ID: {product.id}</p>
          <p>Variant ID: {product.variantId}</p>
          <p>Image url: {product.imageUrl}</p>
        </div>
      )}
    </div>
  );
}

