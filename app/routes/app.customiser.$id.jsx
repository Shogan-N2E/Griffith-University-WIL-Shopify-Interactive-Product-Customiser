import { useEffect, useState, useRef } from "react";

// Imports for data fetching, UI panels, and canvas components
import StorefrontFetch from "../utils/ShopifyFetch_Storefront";
import { getProductById } from "../utils/PrismaFetch";
import { useLoaderData } from "react-router-dom";
import AngleSelector from "../utils/AngleSelector";
import TextStyleSidebar from "../components/TextStyleSidebar";
import FlairBanner from "../components/Banner";
import Toolbar from "../components/Toolbar";
import InformationSidebar from "../components/InformationSidebar";
import LayerPanel from "../components/LayerPanel";
import CenterCanvas from "../components/CanvasDisplay";

// --- Cart & Checkout Logic ---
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
  if (!data) throw new Error("No response from Shopify");
  if (data.errors) throw new Error("Shopify GraphQL error");
  if (data.data?.cartCreate?.userErrors?.length) throw new Error("Shopify user error");
  if (!data.data?.cartCreate?.cart) throw new Error("Cart was not returned from Shopify");
  return data.data.cartCreate.cart;
}

async function addItemsToCart(cartId, lineItems) {
  const mutation = `
    mutation cartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) {
      cartLinesAdd(cartId: $cartId, lines: $lines) {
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
  const variables = { cartId, lines: lineItems };
  const data = await StorefrontFetch(mutation, variables);
  if (data.errors || data.data?.cartLinesAdd?.userErrors?.length) {
    throw new Error("Error adding items to cart");
  }
  return data.data.cartLinesAdd.cart;
}
// --- End Cart & Checkout Logic ---

export async function loader({params}) {
  const prismaData = await getProductById(Number(params.id));
  return { prismaData };
}

async function fetchProduct(productId) {
  const query = `
    query getProduct($id: ID!) {
      node(id: $id) {
        ... on Product {
          id
          title
          description
          handle
          images(first: 50) {
            edges {
              node {
                url
              }
            }
          }
          variants(first: 250) {
            edges {
              node {
                id
                title
                price {
                  amount
                  currencyCode
                }
                image {
                  url
                }
                selectedOptions {
                  name
                  value
                }
                availableForSale
              }
            }
          }
        }
      }
    }
  `;

  try {
    const response = await StorefrontFetch(query, { id: productId });
    if (!response) throw new Error("No response from StorefrontFetch");
    if (response.errors) throw new Error(response.errors.map(e => e.message).join(", "));
    const userErrors = response.data?.cartLinesAdd?.userErrors;
    if (userErrors && userErrors.length > 0) throw new Error(userErrors.map(e => e.message).join(", "));
    return response.data.node;
  } catch (error) {
    console.error("Fetch products failed:", error);
    throw error;
  }
}

export default function Customiser() {
  const { prismaData } = useLoaderData();

  //-----States-----
  const [showLayerPanel, setShowLayerPanel] = useState(false);
  const [selectedLayerId, setSelectedLayerId] = useState(null);
  const [imageDims, setImageDims] = useState({ width: 0, height: 0 });
  const [variant, setVariant] = useState("");
  const [views, setViews] = useState(["Front"]);
  const [angleImages, setAngleImages] = useState([]);
  const [canvasTexts, setCanvasTexts] = useState([]);
  const [canvasImages, setCanvasImages] = useState([]);
  const [product, setProduct] = useState({
    name: "Cant find product",
    basePrice: 0,
    image: "",
    minimumQuantity: "",
    availableForSale: false
  });

  // --- Cart State ---
  const [cartId, setCartId] = useState(null);
  const [checkoutUrl, setCheckoutUrl] = useState(null);
  // --- End Cart State ---

  // Refs
  const imgRef = useRef(null);
  const designAreaRef = useRef(null);

  // --- Image warning modal state ---
  const [showImageWarning, setShowImageWarning] = useState(false);
  const [pendingImageData, setPendingImageData] = useState(null);

  useEffect(() => {
    if (!prismaData?.shopifyId) return;
    const loadProduct = async () => {
      try {
        const prod = await fetchProduct(prismaData.shopifyId);
        const firstVariantId = prod.variants?.edges?.[0]?.node?.id;
        setVariant(firstVariantId || "");
        const variantNode = prod.variants?.edges?.find(
          edge => edge.node.id === (firstVariantId || "")
        )?.node;
        const fallbackImage = "/no-image-found.png";
        const variantImage = variantNode?.image?.url || null;
        const productImage = prod.images?.edges?.[0]?.node?.url || null;
        const prismaImage = prismaData?.imageUrl || null;
        const chosenImage = variantImage || productImage || prismaImage || fallbackImage;
        setProduct({
          name: prod.title,
          basePrice: variantNode?.price?.amount || prod.variants?.edges?.[0]?.node?.price?.amount || 0,
          image: chosenImage,
          minimumQuantity: prismaData?.minQuantity || 1,
          available: variantNode?.availableForSale || true,
          options: variantNode?.selectedOptions || "",
        });
        setAngleImages([chosenImage]);
      } catch (err) {
        console.error("Failed to fetch product:", err);
      }
    };
    loadProduct();
  }, [prismaData?.shopifyId]);

  useEffect(() => {
    async function initCart() {
      let id = localStorage.getItem("shopify_cart_id");
      let url = localStorage.getItem("shopify_checkout_url");
      if (!id || !url) {
        const cart = await createCart();
        id = cart.id;
        url = cart.checkoutUrl;
        localStorage.setItem("shopify_cart_id", id);
        localStorage.setItem("shopify_checkout_url", url);
      }
      setCartId(id);
      setCheckoutUrl(url);
    }
    initCart();
  }, []);

  useEffect(() => {
    const handleResize = () => {
      if (imgRef.current) {
        const rect = imgRef.current.getBoundingClientRect();
        setImageDims({ width: rect.width, height: rect.height });
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const displayLayers = (() => {
    const textLayers = canvasTexts.map(text => ({
      id: `text-${text.id}`,
      type: "text",
      name: text.text || "Text",
      visible: text.visible,
      locked: false,
      originalId: text.id
    }));
    const imageLayers = canvasImages.map(image => ({
      id: `image-${image.id}`,
      type: "image",
      name: "Image",
      src: image.src,
      visible: image.visible,
      locked: false,
      originalId: image.id
    }));
    const allLayers = [...textLayers, ...imageLayers];
    return allLayers.length > 0 ? allLayers : [];
  })();

  const toggleLayerVisible = (id) => {
    if (id.startsWith('text-')) {
      const originalId = parseInt(id.replace('text-', ''));
      if (designAreaRef.current?.toggleTextVisibility) {
        designAreaRef.current.toggleTextVisibility(originalId);
      }
    } else if (id.startsWith('image-')) {
      const originalId = parseInt(id.replace('image-', ''));
      if (designAreaRef.current?.toggleImageVisibility) {
        designAreaRef.current.toggleImageVisibility(originalId);
      }
    }
  };

  const handleSelectionChange = (selection) => {
    if (!selection) return setSelectedLayerId(null);
    if (selection.type === 'text') setSelectedLayerId(`text-${selection.id}`);
    if (selection.type === 'image') setSelectedLayerId(`image-${selection.id}`);
  };

  // Show modal and store image data
  const handleImageAdd = (imageData) => {
    setPendingImageData(imageData);
    setShowImageWarning(true);
  };

  // Handle modal OK: add image to canvas and clear states
  const handleImageWarningOk = () => {
    if (pendingImageData) {
      setCanvasImages(prev => [...prev, pendingImageData]);
      if (designAreaRef.current?.addImage) {
        designAreaRef.current.addImage(pendingImageData);
      }
    }
    setShowImageWarning(false);
    setPendingImageData(null);
  };

  // Checkout handler
  async function handleCheckout() {
    try {
      if (!cartId || !checkoutUrl || !variant) return;
      const mainLineItem = {
        merchandiseId: variant,
        quantity: 1,
        attributes: [
          { key: "Custom Designs", value: displayLayers.map(l => `${l.type} - ${l.name}`).join(", ") }
        ]
      };
      const textAddonLineItems = displayLayers.filter(l => l.type === "text").map(layer => ({
        merchandiseId: "gid://shopify/ProductVariant/47233234960639",
        quantity: 1,
        attributes: [{ key: "Addon Text", value: layer.name }]
      }));
      const imageAddonLineItems = displayLayers.filter(l => l.type === "image").map(layer => ({
        merchandiseId: "gid://shopify/ProductVariant/47240259207423",
        quantity: 1,
        attributes: [{ key: "Addon Image", value: layer.name }]
      }));
      const lineItems = [mainLineItem, ...textAddonLineItems, ...imageAddonLineItems];
      await addItemsToCart(cartId, lineItems);
      window.top.location.href = checkoutUrl;
    } catch (err) {
      console.error("Checkout error:", err);
    }
  }

  return (
    <>
      {/* Image type warning modal */}
      {showImageWarning && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-40 z-50">
          <div className="bg-white rounded shadow-lg p-6 max-w-sm w-full text-center">
            <div className="text-red-600 font-bold mb-4">
              Please only upload PNG, JPEG, or SVG images.
            </div>
            <button
              className="bg-yellow-500 text-white px-4 py-2 rounded font-bold"
              onClick={handleImageWarningOk}
            >
              OK
            </button>
          </div>
        </div>
      )}
      <div className="h-screen flex flex-col bg-white font-inter overflow-hidden">
        <FlairBanner />
        <div className="w-full flex gap-0 overflow-hidden flex-1 h-0">
          <div className="flex w-full h-full min-h-0 justify-between">
            <div className="flex flex-col flex-1 min-w-0">
              <Toolbar />
              <div className="flex flex-1 min-h-0 h-0">
                <LayerPanel
                  showLayerPanel={showLayerPanel}
                  setShowLayerPanel={setShowLayerPanel}
                  displayLayers={displayLayers}
                  selectedLayerId={selectedLayerId}
                  setSelectedLayerId={setSelectedLayerId}
                  toggleLayerVisible={toggleLayerVisible}
                  designAreaRef={designAreaRef}
                  handleImageAdd={handleImageAdd}
                />
                <CenterCanvas
                  prismaData={prismaData}
                  imgRef={imgRef}
                  imageDims={imageDims}
                  setImageDims={setImageDims}
                  designAreaRef={designAreaRef}
                  handleSelectionChange={handleSelectionChange}
                  setCanvasTexts={setCanvasTexts}
                  setCanvasImages={setCanvasImages}
                />
                <AngleSelector
                  views={views}
                  images={angleImages}
                />
              </div>
            </div>
            <div className="w-[30rem] bg-white border-l border-gray-200 overflow-y-auto h-full min-h-0 flex flex-col">
              {selectedLayerId && selectedLayerId.startsWith("text-") ? (
                <TextStyleSidebar
                  selectedText={canvasTexts.find(t => `text-${t.id}` === selectedLayerId)}
                  onChangeTextStyle={(style) => {
                    const selectedText = canvasTexts.find(t => `text-${t.id}` === selectedLayerId);
                    if (selectedText && designAreaRef.current?.updateTextStyle) {
                      designAreaRef.current.updateTextStyle(selectedText.id, style);
                    }
                  }}
                  onGoBack={() => {
                    setSelectedLayerId(null);
                    if (designAreaRef.current?.clearSelection) {
                      designAreaRef.current.clearSelection();
                    }
                  }}
                />
              ) : (
                <InformationSidebar
                  product={product}
                  variant={variant}
                  displayLayers={displayLayers}
                  onCheckout={handleCheckout}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
