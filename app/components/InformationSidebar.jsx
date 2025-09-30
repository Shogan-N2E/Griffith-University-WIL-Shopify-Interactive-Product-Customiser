import { useEffect, useMemo, useState } from "react";
import AddToCartButton from "../utils/AddCartButton";
import CheckoutButton from "../utils/CheckoutButton";
import { fetchAddons } from "../utils/ShopifyFetch_Storefront";

export default function InformationSidebar({ 
  variant,
  product,
  displayLayers,
  allTextItems = [],
  allImageItems = [],
 }) {

  const [quantity, setQuantity] = useState(1);
  const [addons, setAddons] = useState({ text: null, image: null });
  const [loadingAddons, setLoadingAddons] = useState(false);

  // fetch add-ons by title
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoadingAddons(true);
        const res = await fetchAddons();
        if (mounted) setAddons(res);
      } finally {
        if (mounted) setLoadingAddons(false);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const basePrice = useMemo(() => {
    const n = parseFloat(product?.basePrice ?? 0);
    return Number.isFinite(n) ? n : 0;
  }, [product?.basePrice]);

  const textLayers = allTextItems.length
    ? allTextItems
    : (displayLayers || []).filter(l => l.type === "text");

  const imageLayers = allImageItems.length
    ? allImageItems
    : (displayLayers || []).filter(l => l.type === "image");

  const textCount = textLayers.length;
  const imageCount = imageLayers.length;

  const addonTextPrice = addons.text?.price ?? 0;
  const addonImagePrice = addons.image?.price ?? 0;

  // per-unit subtotal for a single item (base + add-ons for this design)
  const perUnitSubtotal = basePrice
    + (textCount * addonTextPrice)
    + (imageCount * addonImagePrice);

  const orderSubtotal = (perUnitSubtotal * quantity).toFixed(2);

  // breakdown rows
  const priceBreakdown = [
    { label: "Base Price", value: basePrice },
    ...(textCount > 0 && addons.text
      ? [{ label: `Text Add-ons (${textCount}×$${addonTextPrice.toFixed(2)})`, value: textCount * addonTextPrice }]
      : []),
    ...(imageCount > 0 && addons.image
      ? [{ label: `Image Add-ons (${imageCount}×$${addonImagePrice.toFixed(2)})`, value: imageCount * addonImagePrice }]
      : []),
  ];


  const cartLayers = useMemo(() => {
    const items = (allTextItems.length || allImageItems.length)
      ? [...allTextItems, ...allImageItems]
      : (displayLayers || []);


    return items.map(l => ({
      ...l,
      // ensure name exists; include view tag if available
      name: l.name || (l.text ? l.text : l.type === 'text' ? 'Text' : 'Image'),
      _label: `${l.view ? `[${l.view}] ` : ''}${l.type} - ${l.name || l.text || ''}`.trim(),
    }));
  }, [allTextItems, allImageItems, displayLayers]);



  return (
    <div className="p-6 flex flex-col justify-between h-full">
      {/* Product Info */}
      <div className="mb-4 mt-8">
        <h2 className="text-3xl font-semibold text-gray-900 mb-2">{product.name}</h2>

        {product.options && Array.isArray(product.options) && product.options.map((opt, idx) => (
          <div key={idx} className="flex gap-2 text-lg">
            <span className="font-bold">{opt.name}:</span>
            <span>{opt.value}</span>
          </div>
        ))}

        <div className="text-xl text-gray-800 font-semibold mt-2 mb-1">
          ${basePrice.toFixed(2)}
          <span className="text-sm text-gray-800 font-normal"> EACH</span>
        </div>
      </div>

      {/* Quantity */}
      <div className="mb-4">
        <h3 className="font-extrabold text-gray-900 mb-4 text-lg">Quantity</h3>
        <div className="flex items-center gap-x-2 mb-2">
          <div className="flex items-center rounded-full border-2 border-black px-6 py-1 bg-white w-80 justify-between h-10">
            <button
              className="w-8 h-8 flex items-center justify-center rounded-full text-lg hover:bg-gray-100"
              onClick={() => setQuantity(q => Math.max(product.minimumQuantity ?? 1, q - 1))}
            >
              -
            </button>
            <input
              type="number"
              value={quantity}
              min={product.minimumQuantity ?? 1}
              className="w-16 text-center border-none focus:ring-0 focus:outline-none bg-transparent text-base appearance-none"
              style={{ MozAppearance: 'textfield' }}
              onChange={(e) => {
                const next = Math.max(product.minimumQuantity ?? 1, parseInt(e.target.value) || 1);
                setQuantity(next);
              }}
            />
            <style>{`
              input[type=number]::-webkit-inner-spin-button,
              input[type=number]::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
              input[type=number] { -moz-appearance: textfield; }
            `}</style>
            <button
              className="w-8 h-8 flex items-center justify-center rounded-full text-lg hover:bg-gray-100"
              onClick={() => setQuantity(q => q + 1)}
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
        <p className="text-xs text-gray-600">Minimum order quantity: {product.minimumQuantity}</p>
      </div>

      {/* Designer Request */}
      <div className="mb-4">
        <textarea
          placeholder="Please enter your request for the designer!"
          className="w-full focus:ring-purple-600 focus:border-purple-600 h-8 placeholder:text-gray-400/70 px-3 py-1 border border-gray-300 rounded-md"
          rows="5"
        />
      </div>

      {/* Addon Costs */}
      <div className="mb-4">
        <h3 className="font-extrabold text-gray-900 mb-2 text-lg">Addon Costs</h3>
        {loadingAddons && <div className="text-sm text-gray-500">Loading add-on prices…</div>}
        {!loadingAddons && (
          <>
            {textCount > 0 && addons.text && (
              <div className="text-sm text-purple-700 mb-2">
                +${addonTextPrice.toFixed(2)} per text × {textCount} = <b>${(textCount * addonTextPrice).toFixed(2)}</b>
              </div>
            )}
            {imageCount > 0 && addons.image && (
              <div className="text-sm text-blue-700 mb-2">
                +${addonImagePrice.toFixed(2)} per image × {imageCount} = <b>${(imageCount * addonImagePrice).toFixed(2)}</b>
              </div>
            )}
            {(textCount === 0 && imageCount === 0) && (
              <div className="text-sm text-gray-600">No add-ons detected.</div>
            )}
          </>
        )}
      </div>

      {/* Price Summary + Actions */}
      <div className="border-t border-gray-200 pt-6 relative">
        <div className="flex justify-around items-center mb-4">
          <span className="text-sm text-gray-600">{quantity}EA</span>
          <span className="text-xl font-bold text-gray-900">${orderSubtotal}</span>
        </div>

        {/* Buttons */}
        <div className="flex gap-4">
          <AddToCartButton
            variantId={variant}
            quantity={parseInt(quantity, 10)}
            layers={cartLayers}
            addonTextVariantId={addons.text?.variantId || null}
            addonImageVariantId={addons.image?.variantId || null}
          />
          <CheckoutButton />
        </div>
      </div>
    </div>
  );
}
