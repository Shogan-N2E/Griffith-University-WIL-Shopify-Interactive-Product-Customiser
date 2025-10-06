/**
 * CustomiserApp.jsx
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Composes the entire customiser experience: bootstraps product data, keeps
 *  angle-specific canvas state in sync, wires the toolbar + sidebars + canvas,
 *  and exposes an “export all angles” action used by the right sidebar.
 *
 * RESPONSIBILITIES
 *  - Mount-time bootstrap of product/angles from Prisma + Shopify (hook).
 *  - Keep per-angle design state (texts/images) in sync with the selected angle.
 *  - Provide layer management (visibility, z-order, duplication, deletion).
 *  - Maintain undo/redo history with debounced snapshots.
 *  - Track base image dimensions (window + element resize observers).
 *  - Orchestrate multi-angle export (server upload + filename conventions).
 *
 * INPUTS / OUTPUTS
 *  - Input: <CustomiserProvider prismaData> supplies Prisma IDs & angle meta.
 *  - Output: UI events and exported image URLs via InformationSidebar callbacks.
 *
 * DEPENDENCIES
 *  - Context: useCustomiserCtx() from CustomiserProvider.
 *  - Hooks: useBootstrapProduct, useAngles, useAngleDesignSync, useHistory,
 *           useLayerPanel, useImageDims, useAllItems, useExportAllAngles.
 *  - Canvas contract: designAreaRef must implement methods used below
 *    (see Technical Manual for the DesignArea interface contract).
 */
import { CustomiserProvider, useCustomiserCtx } from "./state/CustomiserProvider";

// Hooks
import useBootstrapProduct from "./hooks/useBootstrapProduct";
import useAngles from "./hooks/useAngles";
import useAngleDesignSync from "./hooks/useAngleDesignSync";
import useHistory from "./hooks/useHistory";
import useLayerPanel from "./hooks/useLayerPanel";
import useImageDims from "./hooks/useImageDims";
import useAllItems from "./hooks/useAllItems";
import useExportAllAngles from "./hooks/useExportAllAngles";

// UI
import FlairBanner from "./components/Banner";
import Toolbar from "./components/Toolbar";
import LayerPanel from "./components/LayerPanel";
import MainCanvas from "./components/MainCanvas";
import InformationSidebar from "./components/InformationSidebar";
import AngleSelector from "./components/AngleSelector";
import TextStyleSidebar from "./components/TextStyleSidebar";

// Toolbar action helpers
import { handleToolbarZoom } from "./utils/toolbarHelpers/ToolbarZoom";
import { handleToolbarDelete } from "./utils/toolbarHelpers/ToolbarDelete";
import { handleToolbarRevert } from "./utils/toolbarHelpers/ToolbarRevert";
import { handleToolbarCopy } from "./utils/toolbarHelpers/ToolbarCopy";
import { handleToolbarFlipHorizontal } from "./utils/toolbarHelpers/ToolbarFlipHorizontal";
import { handleToolbarFlipVertical } from "./utils/toolbarHelpers/ToolbarFlipVertical";

function Inner() {
  // One-time bootstrap for Prisma + Shopify product/angles.
  useBootstrapProduct();

  // Pull shared state and refs from context.
  const {
    prismaData,
    product, variant,
    imgRef, designAreaRef,
    imageDims, setImageDims,
    canvasTexts, canvasImages,
    selectedLayerId, setSelectedLayerId,
    zoom, setZoom,
    undoStack, redoStack,
    views, angleImages, selectedAngleIndex, selectedAngle,
  } = useCustomiserCtx();

  // Behavioural hooks wire up domain logic.
  const { handleSelectAngle } = useAngles(); // angle switching and settling
  useAngleDesignSync();                      // keeps angleDesigns <-> canvas in sync
  const {
    setCanvasTextsWithComplete,
    setCanvasImagesWithComplete,
    undo,
    redo,
    initialTexts,
    initialImages,
  } = useHistory();
  const { showLayerPanel, setShowLayerPanel, toggleLayerVisible } = useLayerPanel();
  useImageDims(); // track rendered image size (window + observer)
  const { allTextItems, allImageItems } = useAllItems();
  const { exportAllAngles } = useExportAllAngles();

  // Flatten current canvas items for the LayerPanel’s list with stable labels
  // and IDs that mirror the DesignArea’s internal ids.
  const displayLayers = [
    ...canvasTexts.map(text => ({
      id: `text-${text.id}`,
      type: "text",
      name: text.text || "Text",
      visible: text.visible,
      locked: false,           // reserved for future edit-lock feature
      originalId: text.id,     // DesignArea expects numeric IDs
    })),
    ...canvasImages.map(image => ({
      id: `image-${image.id}`,
      type: "image",
      name: "Image",
      src: image.src,
      visible: image.visible,
      locked: false,
      originalId: image.id,
    })),
  ];

  // ------------------------- Toolbar actions -------------------------------
  // Note: All actions below delegate to helper utilities and/or DesignArea’s
  // imperative API. Guards ensure no-ops when nothing is selected.

  const onRevert = () => handleToolbarRevert({
    selectedLayerId,
    designAreaRef,
    setCanvasTexts: setCanvasTextsWithComplete,
    setCanvasImages: setCanvasImagesWithComplete,
    initialTexts,
    initialImages,
  });

  const onZoomIn  = () => handleToolbarZoom({ designAreaRef, zoom, setZoom, delta: 1 });
  const onZoomOut = () => handleToolbarZoom({ designAreaRef, zoom, setZoom, delta: -1 });

  const onDelete = () => handleToolbarDelete({
    selectedLayerId,
    designAreaRef,
    setCanvasTexts: setCanvasTextsWithComplete,
    setCanvasImages: setCanvasImagesWithComplete,
    setSelectedLayerId,
    canvasTexts,
    canvasImages,
  });

  const onBringForward = () => {
    if (!selectedLayerId) return; // z-order requires selection
    const [type, idPart] = selectedLayerId.split("-");
    const originalId = parseInt(idPart, 10);
    designAreaRef.current?.bringToFront?.(originalId, type);
  };

  const onSendBackward = () => {
    if (!selectedLayerId) return;
    const [type, idPart] = selectedLayerId.split("-");
    const originalId = parseInt(idPart, 10);
    designAreaRef.current?.sendToBack?.(originalId, type);
  };

  const onFlipHorizontal = () => handleToolbarFlipHorizontal({
    selectedLayerId,
    designAreaRef,
    setCanvasTexts: setCanvasTextsWithComplete,
    setCanvasImages: setCanvasImagesWithComplete,
  });

  const onFlipVertical = () => handleToolbarFlipVertical({
    selectedLayerId,
    designAreaRef,
    setCanvasTexts: setCanvasTextsWithComplete,
    setCanvasImages: setCanvasImagesWithComplete,
  });

  const onDuplicate = () => handleToolbarCopy({
    selectedLayerId,
    designAreaRef,
    setCanvasTexts: setCanvasTextsWithComplete,
    setCanvasImages: setCanvasImagesWithComplete,
    setSelectedLayerId,
    canvasTexts,
    canvasImages,
  });

  // 5) Layout
  return (
    <div className="h-screen flex flex-col bg-white font-inter overflow-hidden">
      <FlairBanner />

      <div className="w-full flex gap-0 overflow-hidden flex-1 h-0">
        <div className="flex w-full h-full min-h-0 justify-between">
          {/* Left + Center group */}
          <div className="flex flex-col flex-1 min-w-0">
            {/* Toolbar */}
            <Toolbar
              onRevert={onRevert}
              onUndo={undo}
              onRedo={redo}
              onZoomIn={onZoomIn}
              onZoomOut={onZoomOut}
              onDelete={onDelete}
              onBringForward={onBringForward}
              onSendBackward={onSendBackward}
              onFlipHorizontal={onFlipHorizontal}
              onFlipVertical={onFlipVertical}
              onDuplicate={onDuplicate}
              disableUndo={!undoStack.length}
              disableRedo={!redoStack.length}
              disableLayerActions={!selectedLayerId}
            />

            <div className="flex flex-1 min-h-0 h-0">
              {/* Layers sidebar */}
              <LayerPanel
                showLayerPanel={showLayerPanel}
                setShowLayerPanel={setShowLayerPanel}
                displayLayers={displayLayers}
                selectedLayerId={selectedLayerId}
                setSelectedLayerId={setSelectedLayerId}
                toggleLayerVisible={toggleLayerVisible}
                designAreaRef={designAreaRef}
                // New images are appended to state, then added to DesignArea
                handleImageAdd={(img) => {
                  setCanvasImagesWithComplete(prev => [...prev, img]);
                  designAreaRef.current?.addImage?.(img);
                }}
              />

              {/* Main canvas (renders base image + design area + items) */}
              <MainCanvas
                prismaData={prismaData}
                imgRef={imgRef}
                imageDims={imageDims}
                setImageDims={setImageDims}
                designAreaRef={designAreaRef}
                // Propagates selection from DesignArea to context
                handleSelectionChange={(selection) => {
                  if (!selection) return setSelectedLayerId(null);
                  if (selection.type === "text") setSelectedLayerId(`text-${selection.id}`);
                  if (selection.type === "image") setSelectedLayerId(`image-${selection.id}`);
                }}
                setCanvasTexts={setCanvasTextsWithComplete}
                setCanvasImages={setCanvasImagesWithComplete}
                selectedAngle={selectedAngle}
                canvasTexts={canvasTexts}
                canvasImages={canvasImages}
                zoom={zoom}
              />

              {/* Angle picker (thumbnails/labels) */}
              <AngleSelector
                views={views}
                images={angleImages}
                selectedIndex={selectedAngleIndex}
                onSelect={handleSelectAngle}
              />
            </div>
          </div>

          {/* Right Sidebar (Text styles OR Order/Export info) */}
          <div className="w-[30rem] bg-white border-l border-gray-200 overflow-y-auto h-full min-h-0 flex flex-col">
            {selectedLayerId && selectedLayerId.startsWith("text-") ? (
              <TextStyleSidebar
                selectedText={canvasTexts.find(t => `text-${t.id}` === selectedLayerId)}
                onChangeTextStyle={(style) => {
                  const selectedText = canvasTexts.find(t => `text-${t.id}` === selectedLayerId);
                  if (selectedText && designAreaRef.current?.updateTextStyle) {
                    // Delegate to DesignArea to update and re-render
                    designAreaRef.current.updateTextStyle(selectedText.id, style);
                  }
                }}
                onGoBack={() => {
                  setSelectedLayerId(null);
                  designAreaRef.current?.clearSelection?.();
                }}
              />
            ) : (
              <InformationSidebar
                product={product}
                variant={variant}
                displayLayers={displayLayers}
                allTextItems={allTextItems}
                allImageItems={allImageItems}
                // Export all angles and return URLs + a unique design id
                prepareExports={async () => {
                  const designId = `design-${Date.now()}`; // millisecond-based uniqueness
                  const urls = await exportAllAngles({ uploadToServer: true, scale: 4, designId });
                  return { designId, urls };
                }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CustomiserApp({ prismaData }) {
  return (
    <CustomiserProvider prismaData={prismaData}>
      <Inner />
    </CustomiserProvider>
  );
}