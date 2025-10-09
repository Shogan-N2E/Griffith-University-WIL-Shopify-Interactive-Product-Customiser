import { useState, useEffect } from "react";
import { Button, Modal, Icon, TextField } from "@shopify/polaris";
import { XIcon } from "@shopify/polaris-icons";
import { PlusIcon } from "@shopify/polaris-icons";

import { AdminFetch } from "./utils/ShopifyFetch_Admin"


/**
 * ProductSelector
 *
 * Lets a user pick a Shopify product via the App Bridge resource picker.
 * Displays the selected product details and returns selection to parent.
 *
 * Props:
 * - onSelect: callback function to send selected product data to parent
 */


// Fetch all images for a Shopify product by ID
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

    if (!response) throw new Error("No response from AdminFetch");
    if (response.errors) throw new Error(response.errors.map(e => e.message).join(", "));

    return response.data.product.images.edges.map(edge => ({
      originalSrc: edge.node.originalSrc,
      altText: edge.node.altText,
    }));
  } catch (error) {
    console.error("Failed to fetch product images: ", error);
    return [];  // return empty array instead of throwing further
  }
}

// MAIN COMPONENT
export default function ProductSelector({ onSelect, initial }) {
  const [product, setProduct] = useState(null);
  const [images, setImages] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [tempSelection, setTempSelection] = useState([]);

  useEffect(() => {
    let isMounted = true;

    async function hydrate() {
      if (!initial) return;

      const baseProduct = {
        id: initial.id,
        title: initial.title || "Selected product",
        handle: initial.handle || "",
        variantId: initial.variantId || null,
        imageUrl: initial.imageUrl || (initial.images?.[0]?.url ?? null),
        imageList: [],
      };

      if (!isMounted) return;
      setProduct(baseProduct);
      setImages(initial.images || []);

      try {
        const allImages = await fetchImages(initial.id);
        if (!isMounted) return;
        setProduct((prev) => ({ ...(prev || base), imageList: allImages }));
      } catch (err) {
        console.error("Failed to fetch images for initial product:", err);
      }

      if (onSelect) {
        onSelect({ ...baseProduct, images: initial.images || [], imageList: undefined });
      }
    }

    hydrate();
    return () => { isMounted = false; };
  }, [initial]);

  /*
  Opens Shopify resource picker and handles product selection
   */
  const selectProduct = async () => {
    if (!window.shopify) return console.error("Shopify App Bridge is not available.");

    // Open product picker dialog
    const selected = await window.shopify.resourcePicker({
      type: "product",
      action: "select",
    });
    if (!selected || selected.length === 0) return;

    const { id, title, variants, images, handle } = selected[0];
    const selectedVariant = variants?.[0];
    const imageUrl = selectedVariant?.image?.originalSrc || images?.[0]?.originalSrc || null;

    let allImages = [];
    try {
      allImages = await fetchImages(id);
    } catch (err) {
      console.error("Failed to fetch all images:", err);
    }

    const productData = {
      id,
      title,
      handle,
      variantId: selectedVariant?.id || null,
      imageUrl,
      imageList: allImages,
    };
    setProduct(productData);
    const initialImage = [{ url: imageUrl, name: "View 1" }];
    setImages(initialImage);
    setTempSelection([]);

    if (onSelect) {
      onSelect({
        ...productData,
        images: initialImage,
        imageList: allImages.filter(img => img.originalSrc !== imageUrl), // pass only the extras for modal selection
      });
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

  const openModal = () => {
    // include the base image + any additional images
    const currentUrls = images.map((img) => img.url);
    setTempSelection(currentUrls);
    setShowModal(true);
  };

  const toggleTempImage = (url) => {
    setTempSelection((prev) =>
      prev.includes(url) ? prev.filter((u) => u !== url) : [...prev, url]
    );
  };

  const confirmSelection = () => {
    // Only include images that are in tempSelection
    const updated = tempSelection.map((url, index) => {
      const existing = images.find((img) => img.url === url);
      return {
        url,
        name: existing?.name || `View ${index + 1}`,  // default name if missing
      };
    });

    setImages(updated);
    setShowModal(false);
  };

  // Cancel without saving
  const cancelSelection = () => setShowModal(false);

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
                  <Button
                    icon={XIcon}
                    tone="critical"
                    variant="tertiary"
                    onClick={() => handleDelete(index)}
                    accessibilityLabel="Delete view"
                  />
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