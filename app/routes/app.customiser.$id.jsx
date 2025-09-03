import { useEffect, useState, useRef } from "react";
// Importing various icons from lucide-react for UI buttons and controls
import {
  Star, 
  Share, 
  Heart, 
  Undo2, 
  Redo2, 
  RotateCcw, 
  ZoomIn, 
  ZoomOut, 
  Trash, 
  BringToFront, 
  SendToBack, 
  Group, 
  Ungroup, 
  FlipHorizontal, 
  FlipVertical, 
  Grip, 
  Copy, 
  Crop, 
  AlignStartVertical, 
  AlignHorizontalJustifyCenter, 
  AlignEndVertical, 
  AlignStartHorizontal, 
  AlignCenterHorizontal, 
  AlignEndHorizontal, 
  Layers, 
  Check,
  ArrowRightLeft,
  Image,
  Type,
  PenTool,
  Maximize,
  Folder,
  ShoppingCart,
  CreditCard,
} from "lucide-react";


// Import team member's canvas components
import DesignArea from "../utils/DesignArea";
import ProductSelector from "../utils/ProductSelector";
import { useImageUpload } from "../utils/Image";
import AddToCartButton from "../utils/AddCartButton";
import CheckoutButton from "../utils/CheckoutButton";
import StorefrontFetch from "../utils/ShopifyFetch_Storefront";
import { getProductById } from "../utils/PrismaFetch";
import { useLoaderData } from "react-router-dom";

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
          images(first: 5) {
            edges {
              node {
                src
                altText
              }
            }
          }
          variants(first: 10) {
            edges {
              node {
                id
                title
                price {
                  amount
                  currencyCode
                }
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
    console.error("addToCart failed:", error);
    throw error;
  }
}

// Product category tabs
const categories = [
  "All Products", "Apparel", "Accessories", "Fabric", "Goods", 
  "Living", "Pet", "Phone ACC", "Stationary", "Sticker", 
  "Sports", "Kids", "Tech& Digital"
];

// Available design preview angles
const views = ["Front"];

// Tools available for customizing product design
const designTools = [
  { icon: ArrowRightLeft, label: "Change" },
  { icon: Image, label: "Image" },
  { icon: Type, label: "Text" },
  { icon: PenTool, label: "Design" },
  { icon: Maximize, label: "Layout Request" },
  { icon: Folder, label: "Library" }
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

// Example price breakdown data
const priceBreakdown = [
  { label: 'Base Price', value: 10.5 },
  { label: 'Medium Size', value: 2.5 },
  { label: 'Layout Request', value: 3.19 },
];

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

export default function Customiser() {
// State for product selections and UI
  const [selectedCategory, setSelectedCategory] = useState("Apparel");
  const [selectedColor, setSelectedColor] = useState("White");
  const [selectedSize, setSelectedSize] = useState("M");
  const [quantity, setQuantity] = useState(1);
  const [selectedView, setSelectedView] = useState("Front");
  const [showPopup, setShowPopup] = useState(false);
  const [showLayerPanel, setShowLayerPanel] = useState(false);
  const [liked, setLiked] = useState(false);
  const [showPriceList, setShowPriceList] = useState(false);
  const [selectedLayerId, setSelectedLayerId] = useState(null);
  const [product, setProduct] = useState(mockProduct);
  const [selectedVariant, setSelectedVariant] = useState("gid://shopify/ProductVariant/51345181180135");
  const { prismaData } = useLoaderData();

  
  //Hooks for handling cart information
  const [cartId, setCartId] = useState(null);
  const [checkOutUrl, setCheckoutUrl] = useState(null);

  useEffect(() => {
    //Fetch and store product data.
    (async () => {
      //This grabs first item, need to feed product into this
      const prod = await fetchProduct(prismaData.shopifyId);
      setProduct( {
        name: prod.title,
        basePrice: prod.variants.edges[0].node.price.amount,
        image: prismaData.imageUrl,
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
    });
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

  // Ref for design area to access team member's canvas functions
  const designAreaRef = useRef(null);
  
  // Product selection state
  const [selectedProduct, setSelectedProduct] = useState(null);
  const productSelectorRef = useRef(null);

  // Canvas texts state (synced with DesignArea)
  const [canvasTexts, setCanvasTexts] = useState([]);

  // Canvas images state
  const [canvasImages, setCanvasImages] = useState([]);

  // Image upload hook
  const { triggerImageUpload, createFileInput } = useImageUpload();

  // Example layer data for design editing
  const [layers, setLayers] = useState([]);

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

  // Price calculation function
  const calculatePrice = () => {
    const basePrice = parseFloat(product.basePrice);
    return (basePrice * quantity).toFixed(2);
  };

  return (
    <>
      <HeartShakeStyle />
      {/* Hidden file input for image upload */}
      {createFileInput(handleImageAdd)}
      <div className="h-screen flex flex-col bg-white font-inter overflow-hidden">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 shadow-sm flex-shrink-0">
          <div className="flex items-center py-0.5 pr-4" style={{ minHeight: 48 }}>
            <div className="w-40 flex flex-col items-center justify-center h-14">
              <div className="flex-1 flex items-center justify-center">
                <div className="bg-purple-500 rounded-2xl px-4 py-1.5 shadow-lg hover:scale-105 transition-transform duration-200 cursor-pointer">
                  <div className="flex items-center justify-center space-x-2">
                    <div className="text-white font-black text-xl tracking-wide">
                      FLAIR
                    </div>
                    <div className="text-white text-lg">✨</div>
                  </div>
                </div>
              </div>
            </div>
            <nav className="flex-1 flex justify-between">
              {categories.map((category) => (
                <div
                  key={category}
                  className={`w-28 h-10 flex items-center justify-center rounded-full bg-white transition-all duration-150 ${
                    selectedCategory === category
                      ? "border-4 border-pink-400 shadow-pink-active" 
                      : "border-2 border-pink-300 shadow-pink-default"
                  }`}
                >
                  <button
                    className={`w-full h-full flex items-center justify-center text-sm md:text-base font-semibold transition-colors rounded-full focus:outline-none truncate ${
                      selectedCategory === category
                        ? "bg-pink-400 text-white"
                        : "text-black bg-white hover:bg-pink-50"
                    }`}
                    onClick={() => setSelectedCategory(category)}
                    title={category}
                  >
                    {category}
                  </button>
                </div>
              ))}
            </nav>
          </div>
        </header>

        {/* Main Layout */}
        <div className="w-full flex gap-0 overflow-hidden flex-1 h-0">
          <div className="flex w-full h-full min-h-0 justify-between">
            {/* Toolbar + Left + Center + View Controls */}
            <div className="flex flex-col flex-1 min-w-0">
              {/* Toolbar */}
              <div className="z-10 bg-white border-b border-gray-200 px-4 py-0.5 flex items-center min-h-0 w-full" style={{height: 40}}>
                <div className="flex w-full items-center justify-between gap-4">
                  <div className="w-3 flex-shrink-0" />
                  
                  {/* Toolbar Icons Groups */}
                  <div className="flex flex-col items-center gap-0">
                    <div className="flex items-center gap-4">
                      <div className="relative flex flex-col items-center group">
                        <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                          <RotateCcw className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                        </div>
                        <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Revert</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="h-6 w-px bg-gray-300 mx-2" />
                  
                  <div className="flex items-center gap-4">
                    <div className="relative flex flex-col items-center group">
                      <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                        <Undo2 className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                      </div>
                      <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Undo</span>
                    </div>
                    <div className="relative flex flex-col items-center group">
                      <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                        <Redo2 className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                      </div>
                      <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Redo</span>
                    </div>
                  </div>
                  
                  <div className="h-6 w-px bg-gray-300 mx-2" />
                  
                  <div className="flex items-center gap-4">
                    <div className="relative flex flex-col items-center group">
                      <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                        <ZoomIn className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                      </div>
                      <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Zoom In</span>
                    </div>
                    <div className="relative flex flex-col items-center group">
                      <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                        <ZoomOut className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                      </div>
                      <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Zoom Out</span>
                    </div>
                  </div>
                  
                  <div className="h-6 w-px bg-gray-300 mx-2" />
                  
                  <div className="flex items-center gap-4">
                    <div className="relative flex flex-col items-center group">
                      <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                        <Trash className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                      </div>
                      <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Delete</span>
                    </div>
                  </div>
                  
                  <div className="h-6 w-px bg-gray-300 mx-2" />
                  
                  <div className="flex items-center gap-4">
                    <div className="relative flex flex-col items-center group">
                      <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                        <BringToFront className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                      </div>
                      <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Forward</span>
                    </div>
                    <div className="relative flex flex-col items-center group">
                      <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                        <SendToBack className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                      </div>
                      <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Backward</span>
                    </div>
                  </div>
                  
                  <div className="h-6 w-px bg-gray-300 mx-2" />
                  
                  <div className="flex items-center gap-4">
                    <div className="relative flex flex-col items-center group">
                      <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                        <Group className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                      </div>
                      <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Group</span>
                    </div>
                    <div className="relative flex flex-col items-center group">
                      <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                        <Ungroup className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                      </div>
                      <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Ungroup</span>
                    </div>
                  </div>
                  
                  <div className="h-6 w-px bg-gray-300 mx-2" />
                  
                  <div className="flex items-center gap-4">
                    <div className="relative flex flex-col items-center group">
                      <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                        <FlipHorizontal className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                      </div>
                      <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Horizontal Flip</span>
                    </div>
                    <div className="relative flex flex-col items-center group">
                      <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                        <FlipVertical className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                      </div>
                      <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Vertical Flip</span>
                    </div>
                    <div className="relative flex flex-col items-center group">
                      <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                        <Grip className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                      </div>
                      <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Pattern</span>
                    </div>
                    <div className="relative flex flex-col items-center group">
                      <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                        <Copy className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                      </div>
                      <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Duplicate</span>
                    </div>
                    <div className="relative flex flex-col items-center group">
                      <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                        <Crop className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                      </div>
                      <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Crop</span>
                    </div>
                  </div>
                  
                  <div className="h-6 w-px bg-gray-300 mx-2" />
                  
                  <div className="flex items-center gap-4">
                    <div className="relative flex flex-col items-center group">
                      <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                        <AlignStartVertical className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                      </div>
                      <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Left</span>
                    </div>
                    <div className="relative flex flex-col items-center group">
                      <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                        <AlignHorizontalJustifyCenter className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                      </div>
                      <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Center</span>
                    </div>
                    <div className="relative flex flex-col items-center group">
                      <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                        <AlignEndVertical className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                      </div>
                      <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Right</span>
                    </div>
                    <div className="relative flex flex-col items-center group">
                      <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                        <AlignStartHorizontal className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                      </div>
                      <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Top</span>
                    </div>
                    <div className="relative flex flex-col items-center group">
                      <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                        <AlignCenterHorizontal className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                      </div>
                      <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Middle</span>
                    </div>
                    <div className="relative flex flex-col items-center group">
                      <div className="flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105">
                        <AlignEndHorizontal className="w-7 h-7 text-gray-700 hover:text-purple-600 cursor-pointer" />
                      </div>
                      <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">Bottom</span>
                    </div>
                  </div>
                  
                  <div className="w-3 flex-shrink-0" />
                </div>
              </div>
              
              {/* Left+Center+View Controls Row */}
              <div className="flex flex-1 min-h-0 h-0">
                {/* Left Side Panel */}
                <div className="w-48 bg-[#ECDBEF] flex flex-col items-center justify-start relative h-full min-h-0">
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
                                // 디자인 영역에서도 해당 요소 선택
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
                      src={prismaData.imageUrl}
                      style={{ width: 600, height: "auto", display: "block" }}
                      className="z-10"
                      />
                  
                  <div style={{ width: `${prismaData.designAreaW}px`, height: `${prismaData.designAreaH}px`, top: `${prismaData.designAreaY}px`, left: `${prismaData.designAreaX}px`, boxSizing: "border-box",}} className="absolute bg-gray-50 rounded-lg border-2 flex justify-center items-center overflow-hidden p-0 m-0">
                    <DesignArea
                      ref={designAreaRef}
                      coords={{ x: 0, y: 0, width: prismaData.designAreaW, height: prismaData.designAreaH }}
                      className="w-full h-full m-0 p-0"
                      onTextsChange={setCanvasTexts}
                      onImagesChange={setCanvasImages}
                      onSelectionChange={handleSelectionChange}
                    />
                  </div>
                  </div>
                </div>
                
                {/* View Controls */}
                <div className="w-48 bg-[#ECDBEF] flex flex-col items-center justify-center relative h-full min-h-0">
                  <div className="flex flex-col items-center w-full h-full justify-center">
                    <div className="flex flex-col items-center w-full h-full justify-between gap-0 py-8">
                      {views.map((view) => {
                        let pillClass = 'border-2 border-black text-black bg-white';
                        if (selectedView === view) {
                          pillClass = 'border-2 border-[#f87171] text-[#f87171] bg-white';
                        }

                        let borderColor = '#000';
                        if (selectedView === view) {
                          borderColor = '#f87171';
                        }

                        const borderWidth = 2.5;
                        const overlap = borderWidth;

                        return (
                          <div key={view} className="flex flex-col items-center gap-0 relative" style={{ width: 140 }}>
                            <div
                              className="w-[140px] h-[180px]"
                              style={{
                                background: 'white',
                                borderRadius: '1.5rem',
                                border: `${borderWidth}px solid ${borderColor}`,
                                cursor: 'pointer',
                                zIndex: 2,
                                display: 'flex',
                                flexDirection: 'column',
                              }}
                              onClick={() => setSelectedView(view)}
                            ></div>
                            <button
                              className={`min-w-[90px] px-3 py-0.5 rounded-full font-bold text-base transition-colors duration-150 ${pillClass}`}
                              style={{
                                marginTop: `-${overlap}px`,
                                zIndex: 3,
                                position: 'relative',
                                lineHeight: 1.05,
                              }}
                              onClick={() => setSelectedView(view)}
                            >
                              {view}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Right Sidebar */}
            <div className="w-[30rem] bg-white border-l border-gray-200 p-6 overflow-y-auto h-full min-h-0 flex flex-col justify-between">
              {/* Brand Name header */}
              <div className="flex items-center justify-between mb-1">
                <div className="text-sm text-gray-600 font-semibold">Brand Name</div>
                <div className="flex items-center space-x-3">
                  <Share className="w-7 h-7 text-gray-600" />
                  <button
                    aria-label="좋아요"
                    onClick={() => setLiked((prev) => !prev)}
                    className="focus:outline-none bg-transparent border-none p-0 m-0"
                    style={{ lineHeight: 0 }}
                  >
                    <Heart
                      className={`w-7 h-7 transition-all duration-200 ${liked ? 'fill-red-500 text-red-500 animate-shake' : 'text-gray-600'}`}
                    />
                  </button>
                </div>
              </div>

              {/* Product Info */}
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-2">{product.name}</h2>
                <div className="text-sm text-gray-600 mb-1">1EA or more ${product.basePrice}</div>
                <div className="flex items-center">
                  <div className="flex text-yellow-400">
                    {[...Array(4)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <defs>
                        <linearGradient id="halfStar" x1="0" y1="0" x2="24" y2="0" gradientUnits="userSpaceOnUse">
                          <stop offset="50%" stopColor="#facc15" />
                          <stop offset="50%" stopColor="white" />
                        </linearGradient>
                      </defs>
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" fill="url(#halfStar)" stroke="#facc15" />
                    </svg>
                  </div>
                  <span className="text-sm text-gray-600 ml-2 underline cursor-pointer">Reviews {product.reviewCount.toLocaleString()}</span>
                </div>
              </div>

              {/* Color Selection */}
              <div className="mb-6">
                <h3 className="font-extrabold text-gray-900 mb-4 text-lg">Color • {selectedColor}</h3>
                <div className="grid grid-cols-10 gap-1 mb-3">
                  {product.availableColors.slice(0, 10).map((color, index) => (
                    <button
                      key={index}
                      className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${
                        selectedColor === color.name ? "border-gray-800" : "border-gray-300"
                      }`}
                      style={{ backgroundColor: color.hex }}
                      onClick={() => setSelectedColor(color.name)}
                    />
                  ))}
                </div>
              </div>

              {/* Size Selection */}
              <div className="mb-6">
                <h3 className="font-extrabold text-gray-900 mb-4 text-lg">Size</h3>
                <div className="flex justify-between gap-4">
                  {product.availableSizes.map((size) => (
                    <button
                      key={size}
                      className={`w-24 h-8 rounded-full text-base font-normal px-0 text-center border-2 transition-colors duration-150 ${
                        selectedSize === size ? "border-red-400 text-red-500 bg-white" : "border-black text-black bg-white hover:border-red-400"
                      }`}
                      onClick={() => setSelectedSize(size)}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quantity */}
              <div className="mb-6">
                <h3 className="font-extrabold text-gray-900 mb-4 text-lg">Quantity</h3>
                <div className="flex items-center gap-x-2 mb-2">
                  <div className="flex items-center rounded-full border-2 border-black px-6 py-1 bg-white w-80 justify-between h-10">
                    <button
                      className="w-8 h-8 flex items-center justify-center rounded-full text-lg hover:bg-gray-100"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    >
                      -
                    </button>
                    <input
                      type="number"
                      value={quantity}
                      min="1"
                      className="w-16 text-center border-none focus:ring-0 focus:outline-none bg-transparent text-base appearance-none"
                      style={{ MozAppearance: 'textfield' }}
                      onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                    />
                    <style>{`
                      input[type=number]::-webkit-inner-spin-button, 
                      input[type=number]::-webkit-outer-spin-button {
                        -webkit-appearance: none;
                        margin: 0;
                      }
                      input[type=number] {
                        -moz-appearance: textfield;
                      }
                    `}</style>
                    <button
                      className="w-8 h-8 flex items-center justify-center rounded-full text-lg hover:bg-gray-100"
                      onClick={() => setQuantity(quantity + 1)}
                    >
                      +
                    </button>
                  </div>
                  <button
                    className="flex flex-col items-center justify-center rounded-full border-2 border-black bg-white px-4 py-1 text-xs font-normal w-32 h-10"
                    type="button"
                  >
                    <span>Bulk Order</span>
                    <span>Price Policy</span>
                  </button>
                </div>
                <p className="text-xs text-gray-600">{product.minOrderQuantity} set minimum order</p>
              </div>

              {/* Design Tools */}
              <div className="mb-6">
                <div className="grid grid-cols-3 gap-3">
                  {designTools.map((tool, index) => (
                    <button
                      key={index}
                      className="flex flex-col items-center p-3 bg-purple-100 rounded-lg transition-colors group hover:bg-purple-200 hover:shadow-md hover:scale-105 focus:outline-none focus:ring-2 focus:ring-purple-400"
                      tabIndex={0}
                      onClick={async () => {
                        if (tool.label === "Text" && designAreaRef.current?.addText) {
                          designAreaRef.current.addText();
                        } else if (tool.label === "Image") {
                          // 이미지 업로드 트리거
                          triggerImageUpload();
                        } else if (tool.label === "Change") {
                          // Shopify product selection
                          if (window.shopify) {
                            try {
                              const selected = await window.shopify.resourcePicker({
                                type: "product",
                                action: "select",
                              });
                              
                              if (selected && selected.length > 0) {
                                const { id, title, variants, images, handle } = selected[0];
                                setSelectedProduct({
                                  id,
                                  title,
                                  handle,
                                  variantId: variants?.[0]?.id,
                                  image: images?.[0]?.originalSrc,
                                });
                                console.log("Selected product:", title);
                              }
                            } catch (error) {
                              console.error("Product selection failed:", error);
                            }
                          } else {
                            console.error("Shopify App Bridge not available");
                          }
                        }
                      }}
                    >
                      <tool.icon className="w-5 h-5 text-purple-600 mb-1 group-hover:text-purple-800 transition-colors" />
                      <span className="text-xs font-medium text-gray-700 group-hover:text-purple-800 transition-colors">{tool.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Search Input */}
              <div className="mb-6">
                <input
                  type="text"
                  placeholder="Please enter your request for the designer!"
                  className="w-full focus:ring-purple-600 focus:border-purple-600 h-8 placeholder:text-gray-400/70 px-3 py-1 border border-gray-300 rounded-md"
                />
              </div>

              {/* Price and Actions */}
              <div className="border-t border-gray-200 pt-6 relative">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-sm text-gray-600">{quantity}EA</span>
                  <span className="text-xl font-bold text-gray-900">${calculatePrice()}</span>
                  <button
                    aria-label="가격 상세 보기"
                    onClick={() => setShowPriceList((prev) => !prev)}
                    className="focus:outline-none bg-transparent border-none p-0 m-0 flex items-center"
                    style={{ lineHeight: 0 }}
                  >
                    <span style={{ color: '#f87171', fontSize: '1.25rem', lineHeight: 1, display: 'inline-block', fontWeight: 700, transition: 'transform 0.2s' }}>
                      {showPriceList ? '▼' : '▲'}
                    </span>
                  </button>
                </div>
                
                {/* Price List Slide */}
                <div
                  className="absolute left-0 w-full z-10"
                  style={{
                    bottom: showPriceList ? '100%' : '0',
                    opacity: showPriceList ? 1 : 0,
                    pointerEvents: showPriceList ? 'auto' : 'none',
                    transition: 'bottom 0.35s cubic-bezier(0.4,0,0.2,1), opacity 0.25s',
                  }}
                >
                  <div className="rounded-2xl border border-gray-300 bg-white shadow-lg px-6 py-4 mb-2 mx-0">
                    <ul className="mb-0 px-2">
                      {priceBreakdown.map((item) => (
                        <li key={item.label} className="flex justify-between items-center py-1 text-base font-semibold">
                          <span className="flex items-center gap-2">
                            <span className="inline-block w-2 h-2 rounded-full bg-red-400 mr-2"></span>
                            {item.label}
                          </span>
                          <span className="text-gray-900 font-bold">${item.value.toFixed(2)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                
                <div className="flex gap-4">
                  <AddToCartButton
                    variantId={selectedVariant}
                    quantity={parseInt(quantity, 10)}
                    customAttributes={[
                      { key: "Color", value: selectedColor },
                      { key: "Design", value: displayLayers.map(layer => layer.name).join(", ") },
                      { key: "Size", value: selectedSize },
                    ]}
                    
                  />
                  <CheckoutButton />
                </div>
              </div>
            </div>
          </div>
        </div>
        
        {/* Popup */}
        {showPopup && (
          <div className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-pink-100 border-2 border-pink-300 text-pink-700 px-8 py-4 rounded-2xl shadow-2xl z-50 text-xl font-semibold flex items-center gap-2 animate-fadein drop-shadow-lg">
            <span role="img" aria-label="cart">🛒</span>
            Added to cart!
          </div>
        )}
      </div>
    </>
  );
}