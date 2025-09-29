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

// Loader fetches product metadata from Prisma database by ID
export async function loader({params}) {
  const prismaData = await getProductById(Number(params.id));
  return { prismaData };
}

// Queries Shopify Storefront API for full product details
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

    // Return full product node from Shopify
    return response.data.node;

  } catch (error) {
    console.error("Fetch products failed:", error);
    throw error;
  }
}

const TempVariantID = "gid://shopify/ProductVariant/51406928806119";

// Main product customiser view
export default function Customiser() {
  const { prismaData } = useLoaderData();


  //-----States-----
  const [showLayerPanel, setShowLayerPanel] = useState(false); // Layer panel toggle.
  const [selectedLayerId, setSelectedLayerId] = useState(null); // Active layer.
  const [imageDims, setImageDims] = useState({ width: 0, height: 0 }); // Product image dimensions.
  const [variant, setVariant] = useState(prismaData?.variantId || TempVariantID); // Product variant ID.
  const [angles, setAngles] = useState(prismaData?.angles || []);
  const [views, setViews] = useState([]); // view labels (from prisma angle.viewName)
  const [angleImages, setAngleImages] = useState([]); // angle image urls
  const [selectedAngleIndex, setSelectedAngleIndex] = useState(0); // index of selected angle
  const [selectedAngle, setSelectedAngle] = useState(null); // currently selected angle payload
  const [angleDesigns, setAngleDesigns] = useState({});
  const [canvasTexts, setCanvasTexts] = useState([]); // Text Objects
  const [canvasImages, setCanvasImages] = useState([]); //Image Objects
 
  //Product data
  const [product, setProduct] = useState({
    name: "Cant find product",
    basePrice: 0,
    minimumQuantity: "",
    availableForSale: false
  });

  // Refs
  const imgRef = useRef(null); //reference of the image dimensions
  const designAreaRef = useRef(null); //reference for the designarea

  /*
  * Pulls data of the product and stores it 
  * Updates on prisma database or variant id changes
  */ 
  useEffect(() => {
    if (!prismaData?.productId || !variant) return;

    const loadProduct = async () => {
      try {
        const prod = await fetchProduct(prismaData.productId);
        // Find selected variant in Shopify response
        const variantNode = prod.variants?.edges?.find(
          edge => edge.node.id === variant
        )?.node;

        // Build product object with Shopify + Prisma data
        setProduct({
          name: prod.title,
          basePrice: variantNode?.price?.amount || prod.variants?.edges?.[0]?.node?.price?.amount || 0,
          minimumQuantity: prismaData?.minQuantity || 1,
          available: variantNode?.availableForSale || true,
          options: variantNode?.selectedOptions || "",
        });

      } catch (err) {
        console.error("Failed to fetch product:", err);
      }
    };

    loadProduct();
  }, [prismaData?.productId, variant]);

// Initialize angles / views / images and default selection when prismaData arrives
useEffect(() => {
  if (!prismaData || !Array.isArray(prismaData.angles)) return;

  // store raw angle objects too (so we can look up designAreas etc)
  setAngles(prismaData.angles);

  // images
  const urls = prismaData.angles.map(a => a.imageUrl || null);
  setAngleImages(urls);

  // views (use viewName from prisma if available)
  const viewLabels = prismaData.angles.map((a, i) => (a.viewName ? a.viewName : `View ${i + 1}`));
  setViews(viewLabels);

  // default to first angle if present
  if (prismaData.angles.length > 0) {
    const first = prismaData.angles[0];
    setSelectedAngleIndex(0);
    setSelectedAngle({
      view: viewLabels[0],
      image: first.imageUrl,
      designArea: first.designAreas?.[0],
    });
  } else {
    setSelectedAngleIndex(-1);
    setSelectedAngle(null);
  }
}, [prismaData]);

// Keep selectedAngle in sync if selectedAngleIndex changes
useEffect(() => {
  if (!angles || angles.length === 0) return;
  const idx = Math.max(0, Math.min(selectedAngleIndex, angles.length - 1));
  const angle = angles[idx];
  if (!angle) return;
  setSelectedAngle({
    view: views[idx] ?? (angle.viewName || `View ${idx + 1}`),
    image: angle.imageUrl,
    designArea: angle.designAreas?.[0] || null,
  });
}, [selectedAngleIndex, angles, views]);

useEffect(() => {
  // Load stored designs if available
  const saved = angleDesigns[selectedAngleIndex];
  if (saved) {
    setCanvasTexts(saved.texts || []);
    setCanvasImages(saved.images || []);
  } else {
    setCanvasTexts([]);
    setCanvasImages([]);
  }
}, [selectedAngleIndex]);

useEffect(() => {
  if (selectedAngleIndex == null) return;
  setAngleDesigns(prev => ({
    ...prev,
    [selectedAngleIndex]: {
      texts: [...canvasTexts],
      images: [...canvasImages],
    }
  }));
}, [canvasTexts, canvasImages, selectedAngleIndex]);


// Update canvas dimensions on window resize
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


  // Build a list of layers for LayerPanel from canvas state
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

 // Toggle layer visibility in the canvas.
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

  // Sync object selection to UI.
  const handleSelectionChange = (selection) => {
    if (!selection) return setSelectedLayerId(null);
    if (selection.type === 'text') setSelectedLayerId(`text-${selection.id}`);
    if (selection.type === 'image') setSelectedLayerId(`image-${selection.id}`);
  };

  // Add image to canvas and local state
  const handleImageAdd = (imageData) => {
    setCanvasImages(prev => [...prev, imageData]);
    if (designAreaRef.current?.addImage) {
      designAreaRef.current.addImage(imageData);
    }
  };

function handleSelectAngle(index) {
  if (!angles || !angles[index]) return;

  // Save current designs for current angle
  setAngleDesigns(prev => ({
    ...prev,
    [selectedAngleIndex]: {
      texts: [...canvasTexts],
      images: [...canvasImages],
    }
  }));

  // Switch to new angle
  setSelectedAngleIndex(index);
}

  return (
    <>
      <div className="h-screen flex flex-col bg-white font-inter overflow-hidden">
        {/* Top banner */}
        <FlairBanner />

        {/* Main layout split into left, center, right sections */}
        <div className="w-full flex gap-0 overflow-hidden flex-1 h-0">
          <div className="flex w-full h-full min-h-0 justify-between">
            {/* Left + Center + Toolbar cluster */}
            <div className="flex flex-col flex-1 min-w-0">
              {/* Toolbar */}
              <Toolbar /> 
              <div className="flex flex-1 min-h-0 h-0">
                {/* Left Panel: Layer management */}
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

                {/* Center: main design canvas */}
                <CenterCanvas
                  prismaData={prismaData}
                  imgRef={imgRef}
                  imageDims={imageDims}
                  setImageDims={setImageDims}
                  designAreaRef={designAreaRef}
                  handleSelectionChange={handleSelectionChange}
                  setCanvasTexts={setCanvasTexts}
                  setCanvasImages={setCanvasImages}
                  selectedAngle={selectedAngle}
                  canvasTexts={canvasTexts}
                  canvasImages={canvasImages}
                />

                {/* Right of canvas: angle selector */}
                <AngleSelector
                  views={views}
                  images={angleImages}
                  selectedIndex={selectedAngleIndex}
                  onSelect={handleSelectAngle}
                />
 
              </div>
            </div>
            
            {/* Right Sidebar: Design tools if object is selected, otherwise product information.*/}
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
                product={product}
                variant={variant}
                displayLayers={displayLayers}
                />
              )}
            </div>
          </div>
        </div>
        
      </div>
    </>
  );
}