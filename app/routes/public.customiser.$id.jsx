import { useEffect, useState, useRef, useMemo } from "react";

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
import handleExport from "../utils/handleExport";

// Toolbar action helpers
import { handleToolbarZoom } from "../components/ToolbarActions/ToolbarZoom";
import { handleToolbarDelete } from "../components/ToolbarActions/ToolbarDelete";
import { handleToolbarRevert } from "../components/ToolbarActions/ToolbarRevert";
import { handleToolbarCopy } from "../components/ToolbarActions/ToolbarCopy";
import { handleToolbarFlipHorizontal } from "../components/ToolbarActions/ToolbarFlipHorizontal";
import { handleToolbarFlipVertical } from "../components/ToolbarActions/ToolbarFlipVertical";

export const headers = () => ({
  // Allow being iframed by the storefront
  "Content-Security-Policy":
    "frame-ancestors https://*.myshopify.com https://*.shopify.com 'self';",
});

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
    if (!response) throw new Error("No response from StorefrontFetch");
    if (response.errors) throw new Error(response.errors.map(e => e.message).join(", "));
    // Note: we ignore any cart* userErrors in this query (none expected for a query)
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
  const [canvasTexts, setCanvasTexts] = useState([]); // Text Objects
  const [canvasImages, setCanvasImages] = useState([]); //Image Objects

  //Angle/View States
  const [angles, setAngles] = useState(prismaData?.angles || []);
  const [views, setViews] = useState([]); // view labels (from prisma angle.viewName)
  const [angleImages, setAngleImages] = useState([]); // angle image urls
  const [selectedAngleIndex, setSelectedAngleIndex] = useState(0); // index of selected angle
  const [selectedAngle, setSelectedAngle] = useState(null); // currently selected angle payload
  const [angleDesigns, setAngleDesigns] = useState({});


  //Toolbar States
  const [zoom, setZoom] = useState(1);
  const [initialTexts, setInitialTexts] = useState([]);
  const [initialImages, setInitialImages] = useState([]);
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const isRestoringRef = useRef(false);
  const lastSnapshotRef = useRef(null);
 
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
  const debounceRef = useRef(null);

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



// helper to label views safely
const labelForView = (views, idx) => views?.[idx] ?? `View ${Number(idx) + 1}`;

// all texts across all angles
const allTextItems = useMemo(() => {
  const out = [];
  Object.entries(angleDesigns || {}).forEach(([angleIdx, pack]) => {
    const i = Number(angleIdx);
    (pack?.texts ?? []).forEach(t => {
      out.push({
        ...t,
        type: "text",
        angleIndex: i,
        view: labelForView(views, i),
        displayId: `angle-${i}-text-${t.id}`, // stable global id if you need it
        name: t.text || "Text",
      });
    });
  });
  return out;
}, [angleDesigns, views]);

// all images across all angles
const allImageItems = useMemo(() => {
  const out = [];
  Object.entries(angleDesigns || {}).forEach(([angleIdx, pack]) => {
    const i = Number(angleIdx);
    (pack?.images ?? []).forEach(img => {
      out.push({
        ...img,
        type: "image",
        angleIndex: i,
        view: labelForView(views, i),
        displayId: `angle-${i}-image-${img.id}`,
        name: "Image",
      });
    });
  });
  return out;
}, [angleDesigns, views]);

function raf() {
  return new Promise((r) => requestAnimationFrame(r));
}
async function waitForFrames(n = 2, extraMs = 0) {
  for (let i = 0; i < n; i++) await raf();
  if (extraMs) await new Promise((r) => setTimeout(r, extraMs));
}

/**
 * Switch angle by index and wait until DesignArea is ready for export.
 * We wait a couple of RAFs so the <img>, bounds, DesignArea and clipPath settle.
 */
async function switchAngleAndSettle(index) {
  // Persist current angle's work before switching
  setAngleDesigns((prev) => ({
    ...prev,
    [selectedAngleIndex]: {
      texts: [...canvasTexts],
      images: [...canvasImages],
    },
  }));

  setSelectedAngleIndex(index);

  // Let React effects run (views -> selectedAngle -> DesignArea mount)
  await waitForFrames(2, 50);

  // Optional: loop until SVG is present (hard stop guard)
  const t0 = performance.now();
  while (
    (!designAreaRef.current?.getSVG?.() ||
      !designAreaRef.current.getSVG()) &&
    performance.now() - t0 < 1500
  ) {
    await waitForFrames(1, 10);
  }
}

function hasNonZeroSize(svg) {
  const vb = svg.viewBox && svg.viewBox.baseVal;
  const w = (svg.width?.baseVal?.value) || (vb?.width) || svg.clientWidth || 0;
  const h = (svg.height?.baseVal?.value) || (vb?.height) || svg.clientHeight || 0;
  return w > 0 && h > 0;
}

async function ensureSVGReady(ref, timeoutMs = 1500) {
  const t0 = performance.now();
  while (true) {
    const svg = ref.current?.getSVG?.();
    if (svg && hasNonZeroSize(svg)) return;
    if (performance.now() - t0 > timeoutMs) return; // bail; handleExport now resilient
    await new Promise((r) => requestAnimationFrame(r));
  }
}

async function exportAllAngles({
  uploadToServer = true,
  scale = 4,
  designId = `design-${Date.now()}`,
} = {}) {
  if (!angles || angles.length === 0) return [];

  const originalIndex = selectedAngleIndex ?? 0;
  const urls = [];

  // Start from angle 0 (as requested)
  for (let i = 0; i < angles.length; i++) {
    await switchAngleAndSettle(i);

    // Compose a stable filename: <designId>-angle-<i+1>.png
    const filename = `${designId}-angle-${String(i + 1).padStart(2, "0")}.png`;

    // Ensure the SVG is there
    const svg = designAreaRef.current?.getSVG?.();
    if (!svg) {
      console.warn("SVG not ready for angle", i);
      continue;
    }
    await ensureSVGReady(designAreaRef);
    try {
      const { url } =
        (await handleExport(designAreaRef, { uploadToServer: true, scale: 4, filename })) || {};
      if (uploadToServer && url) urls.push(url);
    } catch (e) {
      console.error("Export failed for angle", i, e);
    }

    // Give the browser a breather between heavy renders
    await waitForFrames(1, 10);
  }

  // Restore the previously selected angle for the user
  if (originalIndex !== selectedAngleIndex) {
    await switchAngleAndSettle(originalIndex);
  }

  return urls;
}


  // Update canvas dimensions on window resize
  useEffect(() => {
    const handleResize = () => {
      const img = imgRef.current;
      if (!img) return;
      const width = img.clientWidth;
      const height = img.clientHeight;
      if (width && height) setImageDims({ width, height });
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Debounced snapshot on any canvas change (skips while restoring)
  useEffect(() => {
    if (isRestoringRef.current) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      pushSnapshot({ texts: canvasTexts, images: canvasImages });
    }, 250); // adjust as needed
    return () => clearTimeout(debounceRef.current);
  }, [canvasTexts, canvasImages]);

  // Snapshot - helpers
  const pushSnapshot = (snapshot) => {
    try {
      const normalized = {
        texts: Array.isArray(snapshot.texts)
          ? snapshot.texts.map(t => ({ ...t }))
          : [],
        images: Array.isArray(snapshot.images)
          ? snapshot.images.map(i => ({ ...i }))
          : [],
      };
      const s = JSON.stringify(normalized);
      if (lastSnapshotRef.current === s) return;
      lastSnapshotRef.current = s;

      setUndoStack(prev => {
        const next = [...prev, normalized];
        if (next.length > 50) next.shift();
        return next;
      });
      setRedoStack([]);
    } catch (e) {
      console.error("Failed to push snapshot", e);
    }
  };

  // first-time initial snapshot (when the user actually has content)
  useEffect(() => {
    if (
      (canvasTexts.length > 0 || canvasImages.length > 0) &&
      initialTexts.length === 0 &&
      initialImages.length === 0 &&
      undoStack.length === 0
    ) {
      const textsCopy = canvasTexts.map(t => ({ ...t }));
      const imagesCopy = canvasImages.map(i => ({ ...i }));
      setInitialTexts(textsCopy);
      setInitialImages(imagesCopy);
      setUndoStack([{ texts: textsCopy, images: imagesCopy }]);
      lastSnapshotRef.current = JSON.stringify({
        texts: textsCopy,
        images: imagesCopy,
      });
    }
  }, [canvasTexts, canvasImages, initialTexts.length, initialImages.length, undoStack.length]);

  // wrappers to ensure toolbar actions push snapshots
  const setCanvasTextsWithComplete = (updater) => {
    setCanvasTexts(prev => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      if (initialTexts.length === 0 && next.length > 0) {
        setInitialTexts(next.map(t => ({ ...t })));
      }
      if (!isRestoringRef.current) {
        setTimeout(() => pushSnapshot({ texts: next, images: canvasImages }), 0);
      }
      return next;
    });
  };

  const setCanvasImagesWithComplete = (updater) => {
    setCanvasImages(prev => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      if (initialImages.length === 0 && next.length > 0) {
        setInitialImages(next.map(i => ({ ...i })));
      }
      if (!isRestoringRef.current) {
        setTimeout(() => pushSnapshot({ texts: canvasTexts, images: next }), 0);
      }
      return next;
    });
  };

  // Capture first-seen initial states for texts
useEffect(() => {
  if (canvasTexts.length === 0) return;
  setInitialTexts(prev => {
    const have = new Set(prev.map(t => String(t.id)));
    const additions = canvasTexts
      .filter(t => !have.has(String(t.id)))
      .map(t => ({ ...t }));
    return additions.length ? [...prev, ...additions] : prev;
  });
}, [canvasTexts]);

// Capture first-seen initial states for images
useEffect(() => {
  if (canvasImages.length === 0) return;
  setInitialImages(prev => {
    const have = new Set(prev.map(i => String(i.id)));
    const additions = canvasImages
      .filter(i => !have.has(String(i.id)))
      .map(i => ({ ...i }));
    return additions.length ? [...prev, ...additions] : prev;
  });
}, [canvasImages]);


// undo / redo — restore by updating parent arrays (DesignArea syncs from props)
  const undo = () => {
    if (undoStack.length === 0 || !designAreaRef.current?.replaceState) return;
    const prevSnapshot = undoStack[undoStack.length - 1];
    setUndoStack(prev => prev.slice(0, -1));

    const current = {
      texts: canvasTexts.map(t => ({ ...t })),
      images: canvasImages.map(i => ({ ...i })),
    };
    setRedoStack(prev => [...prev, current]);

    isRestoringRef.current = true;
    designAreaRef.current.replaceState(prevSnapshot);
    setCanvasTexts(prevSnapshot.texts || []);
    setCanvasImages(prevSnapshot.images || []);
    lastSnapshotRef.current = JSON.stringify(prevSnapshot);
    setTimeout(() => {
      isRestoringRef.current = false;
    }, 0);
  };

  const redo = () => {
    if (redoStack.length === 0 || !designAreaRef.current?.replaceState) return;
    const nextSnapshot = redoStack[redoStack.length - 1];
    setRedoStack(prev => prev.slice(0, -1));

    const current = {
      texts: canvasTexts.map(t => ({ ...t })),
      images: canvasImages.map(i => ({ ...i })),
    };
    setUndoStack(prev => [...prev, current]);

    isRestoringRef.current = true;
    designAreaRef.current.replaceState(nextSnapshot);
    setCanvasTexts(nextSnapshot.texts || []);
    setCanvasImages(nextSnapshot.images || []);
    lastSnapshotRef.current = JSON.stringify(nextSnapshot);
    setTimeout(() => {
      isRestoringRef.current = false;
    }, 0);
  };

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

  // Toolbar Handlers
  const onRevert = () =>
    handleToolbarRevert({
      selectedLayerId,
      designAreaRef,
      setCanvasTexts: setCanvasTextsWithComplete,
      setCanvasImages: setCanvasImagesWithComplete,
      initialTexts,
      initialImages,
    });

  const onUndo = () => undo();
  const onRedo = () => redo();

  const onZoomIn = () =>
    handleToolbarZoom({ designAreaRef, zoom, setZoom, delta: 1 });
  const onZoomOut = () =>
    handleToolbarZoom({ designAreaRef, zoom, setZoom, delta: -1 });

  const onDelete = () =>
    handleToolbarDelete({
      selectedLayerId,
      designAreaRef,
      setCanvasTexts: setCanvasTextsWithComplete,
      setCanvasImages: setCanvasImagesWithComplete,
      setSelectedLayerId,
      canvasTexts,
      canvasImages,
    });

  const onBringForward = () => {
    if (!selectedLayerId) return;
    const [type, idPart] = selectedLayerId.split("-");
    const originalId = parseInt(idPart, 10);
    if (designAreaRef.current?.bringToFront) {
      designAreaRef.current.bringToFront(originalId, type);
    }
  };

  const onSendBackward = () => {
    if (!selectedLayerId) return;
    const [type, idPart] = selectedLayerId.split("-");
    const originalId = parseInt(idPart, 10);
    if (designAreaRef.current?.sendToBack) {
      designAreaRef.current.sendToBack(originalId, type);
    }
  };

  const onFlipHorizontal = () =>
    handleToolbarFlipHorizontal({
      selectedLayerId,
      designAreaRef,
      setCanvasTexts: setCanvasTextsWithComplete,
      setCanvasImages: setCanvasImagesWithComplete,
    });

  const onFlipVertical = () =>
    handleToolbarFlipVertical({
      selectedLayerId,
      designAreaRef,
      setCanvasTexts: setCanvasTextsWithComplete,
      setCanvasImages: setCanvasImagesWithComplete,
    });

  const onDuplicate = () =>
    handleToolbarCopy({
      selectedLayerId,
      designAreaRef,
      setCanvasTexts: setCanvasTextsWithComplete,
      setCanvasImages: setCanvasImagesWithComplete,
      setSelectedLayerId,
      canvasTexts,
      canvasImages,
    });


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
              
              {/* Toolbar with props */}
              <Toolbar
                onRevert={onRevert}
                onUndo={onUndo}
                onRedo={onRedo}
                onZoomIn={onZoomIn}
                onZoomOut={onZoomOut}
                onDelete={onDelete}
                onBringForward={onBringForward}
                onSendBackward={onSendBackward}
                onFlipHorizontal={onFlipHorizontal}
                onFlipVertical={onFlipVertical}
                onDuplicate={onDuplicate}
                disableUndo={undoStack.length === 0}
                disableRedo={redoStack.length === 0}
                disableLayerActions={!selectedLayerId}
              /> 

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
                  zoom={zoom}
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
                allTextItems={allTextItems}
                allImageItems={allImageItems}
                prepareExports={async () => {
                  const designId = `design-${Date.now()}`;
                  const urls = await exportAllAngles({
                    uploadToServer: true,
                    scale: 4,
                    designId,
                    });
                  return { designId, urls };
                }}
                />
              )}
            </div>
          </div>
        </div>
        
      </div>
    </>
  );
}