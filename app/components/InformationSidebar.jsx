import { useEffect, useState, useRef } from "react";
// Importing various icons from lucide-react for UI buttons and controls
import {
  Star, 
  Heart, 
} from "lucide-react";
import AddToCartButton from "../utils/AddCartButton";
import CheckoutButton from "../utils/CheckoutButton";

// Example price breakdown data
const priceBreakdown = [
  { label: 'Base Price', value: 10.5 },
  { label: 'Medium Size', value: 2.5 },
  { label: 'Layout Request', value: 3.19 },
];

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

export default function InformationSidebar({pullProduct, variantId, layerInfo}){
    const [quantity, setQuantity] = useState(1);
    const [liked, setLiked] = useState(false);
    const [showPriceList, setShowPriceList] = useState(false);
    const [product, setProduct] = useState(mockProduct);
    const [selectedVariant, setSelectedVariant] = useState("gid://shopify/ProductVariant/51345181180135");
    const [layers, setLayers] = useState([
    { id: 1, type: "image", name: "Logo", visible: true, locked: false },
    { id: 2, type: "text", name: "Text", visible: true, locked: false },
    { id: 3, type: "image", name: "Decoration", visible: true, locked: false },
    { id: 4, type: "text", name: "Slogan", visible: true, locked: false }
  ]);

    useEffect(() => {
        console.log({layerInfo});
        setProduct(pullProduct);
        setSelectedVariant(variantId);
        setLayers(layerInfo);
    }, [pullProduct, variantId]);


    // Price calculation function
    const calculatePrice = () => {
    const basePrice = parseFloat(product.basePrice);
    return (basePrice * quantity).toFixed(2);
  };
    return(
                <div className="p-6 flex flex-col justify-between h-full">

              {/* Product Info */}
              <div className="mb-4 mt-8">
                <h2 className="text-xl font-semibold text-gray-900 mb-2">{product.name}</h2>

                <div className="text-sm text-gray-600 mb-1">${product.basePrice} EACH</div>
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
                  <span className="text-sm text-gray-600 ml-2 underline cursor-pointer">Reviews {mockProduct.reviewCount.toLocaleString()}</span>
                </div>
                    <div className="flex items-center py-4">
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

              {/* Quantity */}
              <div className="mb-4">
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
                <p className="text-xs text-gray-600">{mockProduct.minOrderQuantity} set minimum order</p>
              </div>

              {/* Search Input */}
              <div className="mb-4">
                <textarea
                  placeholder="Please enter your request for the designer!"
                  className="w-full focus:ring-purple-600 focus:border-purple-600 h-8 placeholder:text-gray-400/70 px-3 py-1 border border-gray-300 rounded-md"
                  rows="5"
                />
              </div>

              <div className="mb-4">
                <h3 className="font-extrabold text-gray-900 mb-4 text-lg">Addon Costs</h3>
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
                    { key: "Custom Designs:", value: " " },
                    ...layers.map((layer, index) => ({
                        key: (index + 1).toString(), // 1, 2, 3, 4...
                        value: `${layer.type} - ${layer.name}`
                    }))
                    ]}
                    
                  />
                  
                  <CheckoutButton />
                  </div>
            </div>
    </div>
    )
}