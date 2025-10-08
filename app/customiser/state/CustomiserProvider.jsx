/**
 * CustomiserProvider.jsx
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Centralised state container for the customiser. Exposes product/variant,
 *  angles, per-angle design state, canvas items, history stacks, and refs to
 *  imperative canvas APIs.
 *
 * RESPONSIBILITIES
 *  - Provide a single source of truth via React Context.
 *  - House undo/redo stacks and initial snapshots for revert.
 *  - Expose refs used for DOM/canvas imperative commands.
 *
 * INPUTS / OUTPUTS
 *  - Input: prismaData (server-provided product + angle metadata).
 *  - Output: context value consumed by hooks/components.
 *
 */
import { createContext, useContext, useMemo, useRef, useState } from "react";

const CustomiserCtx = createContext(null);

export function CustomiserProvider({ prismaData, children }) {
  // ------------------------------ Product / Variant ------------------------
  const [product, setProduct] = useState({
    name: "Cant find product",
    basePrice: 0,
    minimumQuantity: 1,
    availableForSale: false,
    options: [],
  });
  const [variant, setVariant] = useState(
    prismaData?.variantId || ""
  );

  // ------------------------------ Angles / Views ---------------------------
  const [angles, setAngles] = useState(prismaData?.angles || []);
  const [views, setViews] = useState([]);
  const [angleImages, setAngleImages] = useState([]);
  const [selectedAngleIndex, setSelectedAngleIndex] = useState(0);
  const [selectedAngle, setSelectedAngle] = useState(null);
  // Stores per-angle design payloads: { [angleIndex]: { texts: [], images: [] } }
  const [angleDesigns, setAngleDesigns] = useState({});

  // ------------------------------ Canvas -----------------------------------
  const [canvasTexts, setCanvasTexts] = useState([]);
  const [canvasImages, setCanvasImages] = useState([]);
  const [imageDims, setImageDims] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(1);
  const [selection, setSelection] = useState(null);
  const [selectedLayerId, setSelectedLayerId] = useState(null);

  // ------------------------------ Undo/Redo --------------------------------
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [initialTexts, setInitialTexts] = useState([]);
  const [initialImages, setInitialImages] = useState([]);

  // ------------------------------ Refs -------------------------------------
  const imgRef = useRef(null);          // <img> element for the base product image
  const designAreaRef = useRef(null);   // Imperative API exposed by DesignArea
  const isRestoringRef = useRef(false); // Suppresses snapshotting during undo/redo
  const lastSnapshotRef = useRef(null); // Stringified last snapshot to dedupe

  // ------------------------------ Value ------------------------------------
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