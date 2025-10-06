import { Button, Modal, Icon, TextField } from "@shopify/polaris";
import { XIcon } from "@shopify/polaris-icons";
import { PlusIcon } from "@shopify/polaris-icons";
import { useState, useEffect } from "react";
import { AdminFetch } from "./utils/ShopifyFetch_Admin";

/**
 * ProductSelector
 *
 * Lets a user pick a Shopify product via the App Bridge resource picker.
 * Displays the selected product details and returns selection to parent.
 *
 * Props:
 * - onSelect: callback function to send selected product data to parent
 */

// Queries Shopify Storefront API for all product images
async function fetchImages(productId) {
  const query = `
query getProductImages($id: ID!) {
  product(id: $id) {
    images(first: 250) {
      edges {
        node {
          id
          originalSrc
          altText
        }
      }
    }
  }
}
  `;

  try {
    const response = await AdminFetch(query, { id: productId });

    // Check if fetch failed or returned no data
    if (!response) {
      throw new Error("No response from AdminFetch");
    }

    // GraphQL might return an `errors` array
    if (response.errors) {
      console.error("GraphQL Errors:", response.errors);
      throw new Error(response.errors.map(e => e.message).join(", "));
    }

    // Return list of images from Shopify

    const allImages = response.data?.product?.images.edges.map(edge => ({
      originalSrc: edge.node.originalSrc,
      altText: edge.node.altText,
    }));

    return allImages;

  } catch (error) {
    console.error("Fetch products failed:", error);
    throw error;
  }
}

export default function ProductSelector({ onSelect, initial }) {
  const [product, setProduct] = useState(null);
  const [images, setImages] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [tempSelection, setTempSelection] = useState([]);

  useEffect(() => {
    let isMounted = true;
    async function hydrate() {
      if (!initial) return;
      // Set product basics
      const base = {
        id: initial.id,
        title: initial.title || "Selected product",
        handle: initial.handle || "",
        variantId: initial.variantId || null,
        imageUrl: initial.imageUrl || initial.images?.[0]?.url || null,
        imageList: [], // will fetch below
      };
      if (!isMounted) return;
      setProduct(base);
      setImages(initial.images || []);

      // Fetch all images from Shopify for the modal (so admin can add more angles)
      try {
        const all = await fetchImages(initial.id);
        if (!isMounted) return;
        // Store the full list; the modal UI will let the user pick which to add
        setProduct((prev) => ({ ...(prev || base), imageList: all }));
      } catch (e) {
        console.error("Failed to fetch images for initial product", e);
      }

      // Notify parent that we have a selection ready
      if (onSelect) {
        onSelect({
          ...base,
          images: initial.images || [],
          imageList: undefined, // parent doesn’t need this right now
        });
      }
    }
    hydrate();
    return () => { isMounted = false; };
  }, [initial]);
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

      let allImages = [];
      try {
        allImages = await fetchImages(id); // <-- await here
      } catch (err) {
        console.error("Failed to fetch all images", err);
      }

      // Normalize product data for local use and parent callback
      const productData = {
        id,
        title,
        handle,
        variantId: selectedVariant?.id || null,
        imageUrl,
        imageList: allImages,
      };

      setProduct(productData);

      // Exclude the selected variant image from the "additional images" list
      const additionalImages = allImages.filter(img => img.originalSrc !== imageUrl);

      // Base image = selected variant image
      const initialImages = [{ url: imageUrl, name: "View 1" }];

      // Set images and product state
      setImages(initialImages);
      setTempSelection([]);

      // Pass up to parent
      if (onSelect) {
        onSelect({
          ...productData,
          images: initialImages,
          imageList: additionalImages, // pass only the extras for modal selection
        });
      }
    }
  };

  // Update parent whenever images or product change
  useEffect(() => {
    if (product && onSelect) {
      onSelect({
        ...product,
        images,
      });
    }
  }, [images]);

  // Open modal
  const openModal = () => {
    const currentUrls = images.slice(1).map((img) => img.url); // exclude base
    setTempSelection(currentUrls);
    setShowModal(true);
  };

  // Toggle temp selection in modal
  const toggleTempImage = (url) => {
    setTempSelection((prev) =>
      prev.includes(url) ? prev.filter((u) => u !== url) : [...prev, url]
    );
  };

  // Confirm selected images
  const confirmSelection = () => {
    // Start with base image
    const updated = [images[0]];

    // Append selected additional images with default or preserved names
    let index = 2;
    tempSelection.forEach((url) => {
      const existing = images.find((img) => img.url === url);
      updated.push({
        url,
        name: existing?.name || `View ${index++}`,
      });
    });

    setImages(updated);
    setShowModal(false);
  };

  // Cancel without saving
  const cancelSelection = () => setShowModal(false);

  // Rename view
  const handleRename = (index, newName) => {
    setImages((prev) => {
      const updated = [...prev];
      updated[index].name = newName;
      return updated;
    });
  };

  const handleDelete = (index) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div>
      <Button onClick={selectProduct}>
        {product ? `Selected: ${product.title}` : "Select a Product"}
      </Button>

      {product && (
        <div style={{ marginTop: "20px" }}>
          <p><strong>{product.title}</strong></p>

          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            {/* Display all selected images including base */}
            {images.map((img, index) => (
              <div
                key={index}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  width: "150px",
                }}
              >
                <img
                  src={img.url}
                  alt={`view-${index}`}
                  style={{
                    width: "150px",
                    height: "150px",
                    objectFit: "cover",
                    borderRadius: "6px",
                    border: "1px solid #ccc",
                    marginBottom: "5px"
                  }}
                />
                <div style={{ display: "flex", alignItems: "center", gap: "4px", width: "100%" }}>
                  <TextField
                    labelHidden
                    label={`Name for ${img.url}`}
                    value={img.name}
                    onChange={(val) => handleRename(index, val)}
                    autoComplete="off"
                  />
                  {index > 0 && (
                    <Button
                      icon={XIcon}
                      tone="critical"
                      variant="tertiary"
                      onClick={() => handleDelete(index)}
                      accessibilityLabel="Delete view"
                    />
                  )}
                </div>
              </div>
            ))}

            {/* Add Button */}
            <div
              onClick={openModal}
              style={{
                width: "150px",
                height: "150px",
                border: "2px dashed #ccc",
                borderRadius: "6px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                backgroundColor: "#f9f9f9",
              }}
            >
              <Icon source={PlusIcon} tone="base" />
            </div>
          </div>

          {/* Modal for selecting extra images */}
          <Modal
            open={showModal}
            onClose={cancelSelection}
            title="Select Additional Images"
            primaryAction={{
              content: "Confirm",
              onAction: confirmSelection,
            }}
            secondaryActions={[
              {
                content: "Cancel",
                onAction: cancelSelection,
              },
            ]}
          >
            <div style={{ padding: "16px" }}>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "10px",
                  justifyContent: "center",
                }}
              >
                {product.imageList?.map((img, idx) => (
                  <div
                    key={idx}
                    onClick={() => toggleTempImage(img.originalSrc)}
                    style={{
                      border: tempSelection.includes(img.originalSrc)
                        ? "3px solid #0070f3"
                        : "1px solid #ddd",
                      borderRadius: "6px",
                      cursor: "pointer",
                      padding: "2px",
                    }}
                  >
                    <img
                      src={img.originalSrc}
                      alt={`option-${idx}`}
                      style={{
                        width: "100px",
                        height: "100px",
                        objectFit: "cover",
                        borderRadius: "4px",
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </Modal>
        </div>
      )}
    </div>
  );
}

