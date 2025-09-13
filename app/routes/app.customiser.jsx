import { useEffect, useState, useRef } from "react";
// Importing various icons from lucide-react for UI buttons and controls
import {
  Layers,
  Check,
  Image,
  Type,
} from "lucide-react";


// Import team member's canvas components
import DesignArea from "../utils/DesignArea";
import { useImageUpload } from "../utils/Image";
import StorefrontFetch from "../utils/ShopifyFetch_Storefront";
import { useLoaderData } from "react-router-dom";
import AngleSelector from "../utils/AngleSelector";
import TextStyleSidebar from "../components/TextStyleSidebar";
import FlairBanner from "../components/Banner";
import Toolbar from "../components/Toolbar";
import InformationSidebar from "../components/InformationSidebar";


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
    return response.data.node;

  } catch (error) {
    console.error("Fetch products failed:", error);
    throw error;
  }
}

// Tools available for customizing product design
const designTools = [
  { icon: Image, label: "Image" },
  { icon: Type, label: "Text" },
];

// CSS keyframes for "shaking" heart animation
const shakeKeyframes = `
@keyframes shake {
  0% { transform: rotate(0deg); }
  20% { transform: rotate(-15deg); }
  40% { transform: rotate(10deg); }
  60% { transform: rotate(-10deg); }
  80% { transform: rotate(5deg); }
  100% { transform: rotate(0deg); }
}
`;

// Component to inject shake animation CSS into the page
function HeartShakeStyle() {
  return <style>{`.animate-shake { animation: shake 0.4s; }\n${shakeKeyframes}`}</style>;
}



// Example product data (would normally be fetched from Shopify API)
const mockProduct = {
  name: "Custom T-Shirt",
  basePrice: "15.99",
  image: "no image",
  reviewCount: 245,
  minOrderQuantity: 1,
  availableColors: [
    { name: "White", hex: "#FFFFFF" },
    { name: "Black", hex: "#000000" },
    { name: "Red", hex: "#FF0000" },
    { name: "Blue", hex: "#0000FF" },
    { name: "Green", hex: "#00FF00" },
    { name: "Yellow", hex: "#FFFF00" },
    { name: "Purple", hex: "#800080" },
    { name: "Orange", hex: "#FFA500" },
    { name: "Pink", hex: "#FFC0CB" },
    { name: "Gray", hex: "#808080" },
  ],
  availableSizes: ["S", "M", "L", "XL"]
};

/*
const samplecustomisableProduct = {
  variantId: ,
  angles: , // this is an array only using one for now
}

const sampleAngle = {
  imageUrl: ,
  designAreas , // this is an array only using one for now
}

const sampleDesignArea = {
  x,
  y,
  w,
  h,
}
*/

export default function Customiser({ customisableProduct }) {
  // Logic states
  const [selectedVariant, setSelectedVariant] = useState(customisableProduct.variantId);

  // State for product selections and UI
  const [showLayerPanel, setShowLayerPanel] = useState(false);
  const [selectedLayerId, setSelectedLayerId] = useState(null);

  //product data
  const [product, setProduct] = useState(mockProduct);

  //angleSelector
  const [views, setViews] = useState(["Front"]);
  const [angleImages, setAngleImages] = useState([]);

    // Ref for design area to access team member's canvas functions
  const designAreaRef = useRef(null);

  // Canvas texts state (synced with DesignArea)
  const [canvasTexts, setCanvasTexts] = useState([]);

  // Canvas images state
  const [canvasImages, setCanvasImages] = useState([]);

  // Image upload hook
  const { triggerImageUpload, createFileInput } = useImageUpload();

   // Example layer data for design editing
  const [layers, setLayers] = useState([
    { id: 1, type: "image", name: "Logo", visible: true, locked: false },
    { id: 2, type: "text", name: "Text", visible: true, locked: false },
    { id: 3, type: "image", name: "Decoration", visible: true, locked: false },
    { id: 4, type: "text", name: "Slogan", visible: true, locked: false }
  ]);

  // Convert design area coordinates to pixels from percentages
  const [pixelDesignArea, setPixelDesignArea] = useState(null);
  const imageRef = useRef(null);
  useEffect(() => {
    if (!customisableProduct || !imageRef.current) return;
    const img = imageRef.current;

    const handleLoad = () => {
      setPixelDesignArea({
        x: customisableProduct.designAreaX * img.width,
        y: customisableProduct.designAreaY * img.height,
        w: customisableProduct.designAreaW * img.width,
        h: customisableProduct.designAreaH * img.height,
      });
    };

    if (img.complete) handleLoad();
    else img.addEventListener("load", handleLoad);

    return () => img.removeEventListener("load", handleLoad);
  }, [customisableProduct]);


  //Hooks for handling cart information
useEffect(() => {
  if (!customisableProduct?.variantId) return;

  const loadProduct = async () => {
    try {
      const prod = await fetchProduct(customisableProduct.variantId);

      setProduct({
        name: prod.title,
        basePrice: prod.variants?.edges?.[0]?.node?.price?.amount || 0,
        image: customisableProduct.imageUrl, // fallback from Prisma DB
        reviewCount: 245, // maybe replace with real reviews later
        minOrderQuantity: 1,
        availableColors: [
          { name: "White", hex: "#FFFFFF" },
          { name: "Black", hex: "#000000" },
          { name: "Red", hex: "#FF0000" },
          { name: "Blue", hex: "#0000FF" },
          { name: "Green", hex: "#00FF00" },
          { name: "Yellow", hex: "#FFFF00" },
          { name: "Purple", hex: "#800080" },
          { name: "Orange", hex: "#FFA500" },
          { name: "Pink", hex: "#FFC0CB" },
          { name: "Gray", hex: "#808080" },
        ],
        availableSizes: ["S", "M", "L", "XL"],
      });

      if (prod.variants?.edges?.length > 0) {
        setSelectedVariant(prod.variants.edges[0].node.id);
      }

      // Extract image URLs from Shopify response
      if (prod.images?.edges?.length) {
        const imageUrls = prod.images.edges.map(edge => edge.node.url);
        setAngleImages(imageUrls);
        console.log(imageUrls);
      } else {
        setAngleImages([]); // no images available
        console.log("fetch broke");
      }
    } catch (err) {
      console.error("Failed to fetch product:", err);
    }
  };

  loadProduct();
}, [customisableProduct?.variantId]);





  // Use canvas texts and images as layers instead of fake data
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
  src: image.src, // Add image source
      visible: image.visible,
      locked: false,
      originalId: image.id
    }));

    const allLayers = [...textLayers, ...imageLayers];
    return allLayers.length > 0 ? allLayers : layers;
  })();

  // Layer visibility toggle function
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
    } else {
      // Fallback for fake layers
      setLayers((prev) => prev.map(layer =>
        layer.id === id ? { ...layer, visible: !layer.visible } : layer
      ));
    }
  };

  // Handle selection change from design area
  const handleSelectionChange = (selection) => {
    if (selection) {
      if (selection.type === 'text') {
        setSelectedLayerId(`text-${selection.id}`);
      } else if (selection.type === 'image') {
        setSelectedLayerId(`image-${selection.id}`);
      }
    } else {
      setSelectedLayerId(null);
    }
  };

  // Handle image addition
  const handleImageAdd = (imageData) => {
    setCanvasImages(prev => [...prev, imageData]);
    if (designAreaRef.current?.addImage) {
      designAreaRef.current.addImage(imageData);
    }
  };



  return (
    <>
      <HeartShakeStyle />
      {/* Hidden file input for image upload */}
      {createFileInput(handleImageAdd)}
      <div className="h-screen flex flex-col bg-white font-inter overflow-hidden">
        {/* Header */}
        <FlairBanner />

        {/* Main Layout */}
        <div className="w-full flex gap-0 overflow-hidden flex-1 h-0">
          <div className="flex w-full h-full min-h-0 justify-between">
            {/* Toolbar + Left + Center + View Controls */}
            <div className="flex flex-col flex-1 min-w-0">
              {/* Toolbar */}
              <Toolbar />

              {/* Left+Center+View Controls Row */}
              <div className="flex flex-1 min-h-0 h-0">
                {/* Left Side Panel */}
                <div className="w-48 bg-[#ECDBEF] flex flex-col items-center justify-start relative h-full min-h-0">
                  {/* Design Tools */}
                  <div className="flex flex-col items-center mt-2">
                    <h3 className="font-extrabold text-gray-900 mb-4 text-lg">Add Designs</h3>
                    <div className="grid grid-cols-2 gap-3">
                      {designTools.map((tool, index) => (
                        <button
                          key={index}
                          className="flex flex-col items-center p-3 bg-white border-2 border-black hover:border-purple-600 rounded-lg transition-colors hover:shadow-md hover:scale-105 focus:outline-none focus:ring-2 focus:ring-purple-400"
                          tabIndex={0}
                          onClick={async () => {
                            if (tool.label === "Text" && designAreaRef.current?.addText) {
                              designAreaRef.current.addText();
                            } else if (tool.label === "Image") {
                              triggerImageUpload();
                            }
                          }}
                        >
                      <tool.icon className="w-5 h-5  mb-1 group-hover:text-purple-800 transition-colors" />
                      <span className="text-xs font-medium text-gray-700 group-hover:text-purple-800 transition-colors">{tool.label}</span>
                    </button>
                  ))}
                </div>
              </div>
                  <div className="flex flex-col space-y-3 mt-8 w-full items-center">
                    <button className="w-36 h-12 bg-white border-2 border-black hover:border-purple-600 flex flex-row items-center justify-start rounded-full shadow-none px-4 text-lg font-extrabold gap-2">
                      <Check className="w-6 h-6 mr-2" />
                      <span className="font-extrabold text-black text-lg">Check</span>
                    </button>
                    <button
                      className={`w-36 h-12 bg-white border-2 ${showLayerPanel ? 'border-purple-600' : 'border-black'} hover:border-purple-600 flex flex-row items-center justify-start rounded-full shadow-none px-4 text-lg font-extrabold gap-2`}
                      onClick={() => setShowLayerPanel((prev) => !prev)}
                    >
                      <Layers className={`w-6 h-6 mr-2 ${showLayerPanel ? 'text-purple-600' : 'text-black'}`} />
                      <span className={`font-extrabold text-lg ${showLayerPanel ? 'text-purple-600' : 'text-black'}`}>Layer</span>
                      <span className={`text-base ml-2 ${showLayerPanel ? 'text-purple-600' : 'text-black'}`}>{showLayerPanel ? '▲' : '▼'}</span>
                    </button>

                    {/* Layer Panel */}
                    {showLayerPanel && (
                      <div className="w-44 min-h-[110px] bg-transparent rounded-2xl mt-3 flex flex-col gap-2 p-2 border-2 border-purple-600 shadow-lg">
                        {displayLayers.map((layer) => {
                          const isSelected = selectedLayerId === layer.id;
                          return (
                            <div
                              key={layer.id}
                              className={`flex items-center justify-between pr-2 py-1 rounded-full border-2 bg-white cursor-pointer transition-all min-h-[44px] h-[52px] relative
                                ${isSelected ? 'border-pink-400 bg-pink-50' : 'border-black'}`}
                              onClick={() => {
                                setSelectedLayerId(layer.id);
                                // Select the corresponding element also in the design area
                                if (layer.type === "text" && designAreaRef.current?.selectTextFromLayer) {
                                  designAreaRef.current.selectTextFromLayer(layer.originalId);
                                } else if (layer.type === "image" && designAreaRef.current?.selectImageFromLayer) {
                                  designAreaRef.current.selectImageFromLayer(layer.originalId);
                                }
                              }}
                              style={{ boxShadow: '0 1px 2px 0 rgba(0,0,0,0.04)' }}
                            >
                              <span className="h-10 flex items-center justify-center bg-gray-100 rounded-full border border-gray-300 flex-1 ml-2 mr-2 px-2 min-w-0">
                                {layer.type === "image" && layer.src ? (
                                  <img
                                    src={layer.src}
                                    alt="layer preview"
                                    className="w-full h-full object-cover rounded-full"
                                  />
                                ) : (
                                  <span className="text-xs truncate text-center">{layer.name}</span>
                                )}
                              </span>
                              <button
                                type="button"
                                className="focus:outline-none flex-shrink-0"
                                onClick={e => {
                                  e.stopPropagation();
                                  toggleLayerVisible(layer.id);
                                }}
                              >
                                {layer.visible ? (
                                  <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" className="inline-block align-middle text-black">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                                  </svg>
                                ) : (
                                  <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" className="inline-block align-middle text-black">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.94 17.94A10.05 10.05 0 0 1 12 19c-4.477 0-8.268-2.943-9.542-7a9.956 9.956 0 0 1 4.422-5.568M6.1 6.1A9.956 9.956 0 0 1 12 5c4.478 0 8.268 2.943 9.542 7a9.97 9.97 0 0 1-4.293 5.428" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.53 9.53A3 3 0 0 0 12 15a3 3 0 0 0 2.47-5.47" />
                                    <line x1="3" y1="3" x2="21" y2="21" strokeWidth="2" stroke="#000" />
                                  </svg>
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Center Canvas */}
                <div className="flex-1 flex justify-center items-center relative bg-white">
                  <div className="relative">
                    <img
                      ref={imageRef}
                      src={customisableProduct.imageUrl}
                      style={{ width: 600, height: "auto", display: "block" }}
                      className="z-10"
                      />

                  {pixelDesignArea && (
                  <div style={{
                    width: pixelDesignArea?.w || 0,
                    height: pixelDesignArea?.h || 0,
                    top: pixelDesignArea?.y || 0,
                    left: pixelDesignArea?.x || 0,
                    boxSizing: "border-box",}} className="absolute bg-gray-50 rounded-lg border-2 flex justify-center items-center overflow-hidden p-0 m-0">
                    <DesignArea
                      ref={designAreaRef}
                      coords={pixelDesignArea}
                      className="w-full h-full m-0 p-0"
                      onTextsChange={setCanvasTexts}
                      onImagesChange={setCanvasImages}
                      onSelectionChange={handleSelectionChange}
                    />
                  </div>
                  )}
                  </div>
                </div>

                {/* View Controls */}
              <AngleSelector
                views={views}
                images= {angleImages}
                />

              </div>
            </div>

            {/* Right Sidebar */}
              <div className="w-[30rem] bg-white border-l border-gray-200 overflow-y-auto h-full min-h-0 flex flex-col">
              {selectedLayerId && selectedLayerId.startsWith("text-") ? (
                <TextStyleSidebar
                  selectedText={canvasTexts.find(t => `text-${t.id}` === selectedLayerId)}
                  onChangeTextStyle={(style) => {
                    const selectedText = canvasTexts.find(t => `text-${t.id}` === selectedLayerId);
                    if (selectedText && designAreaRef.current?.updateTextStyle) {
                      console.log('Updating text style:', style, 'for text:', selectedText.id);
                      designAreaRef.current.updateTextStyle(selectedText.id, style);
                    }
                  }}
                  onGoBack={() => {
                    // Clear text selection and return to previous toolbar
                    setSelectedLayerId(null);
                    if (designAreaRef.current?.clearSelection) {
                      designAreaRef.current.clearSelection();
                    }
                  }}
                />
              ) : (
                <InformationSidebar
                pullProduct={product}
                variantId={selectedVariant}
                layerInfo={displayLayers}
                />
              )}
            </div>
          </div>
        </div>

      </div>
    </>
  );
}
