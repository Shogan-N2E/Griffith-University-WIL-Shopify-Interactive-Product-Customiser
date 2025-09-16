import { useState } from "react";

import AddToCartButton from "../utils/AddCartButton";
import CheckoutButton from "../utils/CheckoutButton";

// Example price breakdown data
const priceBreakdown = [
  { label: 'Base Price', value: 10.5 },
  { label: 'Medium Size', value: 2.5 },
  { label: 'Layout Request', value: 3.19 },
];


export default function InformationSidebar({variant, product, displayLayers}){
  const [showPriceList, setShowPriceList] = useState(false); // Toggle for showing price breakdown
  const [quantity, setQuantity] = useState(1); // Current order quantity

  // Ensure base price is always stored as a string with 2 decimal places
  const basePrice = (parseFloat(product.basePrice)).toFixed(2);

  // Calculate total price based on base price × quantity
  const calculatePrice = (basePrice) => {
  return (basePrice * quantity).toFixed(2);
  };

  return(
    <div className="p-6 flex flex-col justify-between h-full">
      {/* Product Info */}
      <div className="mb-4 mt-8">
        <h2 className="text-3xl font-semibold text-gray-900 mb-2">{product.name}</h2>

         {/* Display product options (e.g., size, color) */}
        {product.options && Array.isArray(product.options) && product.options.map((opt, idx) => (
          <div key={idx} className="flex gap-2 text-lg">
          <span className="font-bold">{opt.name}:</span>
          <span>{opt.value}</span>
          </div>
        ))}

        {/* Base price display */}
        <div className="text-xl text-gray-800 font-semibold mt-2 mb-1">
          ${basePrice} 
          <span className="text-sm text-gray-800 font-normal"> EACH</span>
          
          </div>
      </div>

      {/* Quantity */}
      <div className="mb-4">
        <h3 className="font-extrabold text-gray-900 mb-4 text-lg">Quantity</h3>
        <div className="flex items-center gap-x-2 mb-2">
          {/* Quantity input with increment/decrement buttons */}
          <div className="flex items-center rounded-full border-2 border-black px-6 py-1 bg-white w-80 justify-between h-10">
            {/* Decrease quantity but not below minimum */}
            <button
              className="w-8 h-8 flex items-center justify-center rounded-full text-lg hover:bg-gray-100"
              onClick={() => setQuantity(Math.max(product.minimumQuantity, quantity - 1))}
            >
              -
            </button>
            {/* Editable number input for quantity */}
            <input
              type="number"
              value={quantity}
              min="1"
              className="w-16 text-center border-none focus:ring-0 focus:outline-none bg-transparent text-base appearance-none"
              style={{ MozAppearance: 'textfield' }}
              onChange={(e) => setQuantity(Math.max(product.minimumQuantity, parseInt(e.target.value) || 1))}
            />

            {/* Remove default browser arrows on number input */}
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
            {/* Increase quantity */}
            <button
              className="w-8 h-8 flex items-center justify-center rounded-full text-lg hover:bg-gray-100"
              onClick={() => setQuantity(quantity + 1)}
            >
              +
            </button>
          </div>

          {/* Bulk order button (non-functional placeholder) */}
          <button
            className="flex flex-col items-center justify-center rounded-full border-2 border-black bg-white px-4 py-1 text-xs font-normal w-32 h-10"
            type="button"
          >
            <span>Bulk Order</span>
            <span>Price Policy</span>
          </button>
        </div>
        {/* Display minimum order requirement */}
        <p className="text-xs text-gray-600">Minimum order quantity: {product.minimumQuantity}</p>
      </div>

      {/* Designer Request Input */}
      <div className="mb-4">
        <textarea
          placeholder="Please enter your request for the designer!"
          className="w-full focus:ring-purple-600 focus:border-purple-600 h-8 placeholder:text-gray-400/70 px-3 py-1 border border-gray-300 rounded-md"
          rows="5"
        />
      </div>
      {/* Addon Costs Section */}
      <div className="mb-4">
        <h3 className="font-extrabold text-gray-900 mb-4 text-lg">Addon Costs</h3>
      </div>

      {/* Price Summary + Cart/Checkout Actions */}
      <div className="border-t border-gray-200 pt-6 relative">
        <div className="flex justify-between items-center mb-4">
          <span className="text-sm text-gray-600">{quantity}EA</span>
          <span className="text-xl font-bold text-gray-900">${calculatePrice(basePrice)}</span>

          {/* Toggle button for price breakdown */}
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

        {/* Cart and Checkout buttons */}
        <div className="flex gap-4">
          <AddToCartButton
            variantId={variant}
            quantity={parseInt(quantity, 10)}
            customAttributes={[
              { key: "Custom Designs:", value: " " },
              ...displayLayers.map((layer, index) => ({
                  key: (index + 1).toString(),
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