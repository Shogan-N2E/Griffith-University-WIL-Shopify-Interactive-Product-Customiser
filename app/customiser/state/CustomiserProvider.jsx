import { createContext, useContext, useMemo, useRef, useState } from "react";

const CustomiserCtx = createContext(null);

export function CustomiserProvider({ prismaData, children }) {
  // Product / Variant
  const [product, setProduct] = useState({
    name: "Cant find product",
    basePrice: 0,
    minimumQuantity: 1,
    availableForSale: false,
    options: [],
  });
  const [variant, setVariant] = useState(
    prismaData?.variantId || "gid://shopify/ProductVariant/51406928806119"
  );

  // Angles / Views
  const [angles, setAngles] = useState(prismaData?.angles || []);
  const [views, setViews] = useState([]);
  const [angleImages, setAngleImages] = useState([]);
  const [selectedAngleIndex, setSelectedAngleIndex] = useState(0);
  const [selectedAngle, setSelectedAngle] = useState(null);
  const [angleDesigns, setAngleDesigns] = useState({}); // { [idx]: {texts, images} }

  // Canvas
  const [canvasTexts, setCanvasTexts] = useState([]);
  const [canvasImages, setCanvasImages] = useState([]);
  const [imageDims, setImageDims] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(1);
  const [selectedLayerId, setSelectedLayerId] = useState(null);

  // Undo/Redo
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [initialTexts, setInitialTexts] = useState([]);
  const [initialImages, setInitialImages] = useState([]);

  // Refs
  const imgRef = useRef(null);
  const designAreaRef = useRef(null);
  const isRestoringRef = useRef(false);
  const lastSnapshotRef = useRef(null);

  const value = useMemo(() => ({
    prismaData,

    product, setProduct,
    variant, setVariant,

    angles, setAngles,
    views, setViews,
    angleImages, setAngleImages,
    selectedAngleIndex, setSelectedAngleIndex,
    selectedAngle, setSelectedAngle,
    angleDesigns, setAngleDesigns,

    canvasTexts, setCanvasTexts,
    canvasImages, setCanvasImages,
    imageDims, setImageDims,
    zoom, setZoom,
    selectedLayerId, setSelectedLayerId,

    undoStack, setUndoStack,
    redoStack, setRedoStack,
    initialTexts, setInitialTexts,
    initialImages, setInitialImages,

    imgRef, designAreaRef,
    isRestoringRef, lastSnapshotRef,
  }), [
    prismaData,
    product, variant,
    angles, views, angleImages,
    selectedAngleIndex, selectedAngle, angleDesigns,
    canvasTexts, canvasImages, imageDims, zoom, selectedLayerId,
    undoStack, redoStack, initialTexts, initialImages,
  ]);

  return <CustomiserCtx.Provider value={value}>{children}</CustomiserCtx.Provider>;
}

export function useCustomiserCtx() {
  const ctx = useContext(CustomiserCtx);
  if (!ctx) throw new Error("useCustomiserCtx must be used within CustomiserProvider");
  return ctx;
}