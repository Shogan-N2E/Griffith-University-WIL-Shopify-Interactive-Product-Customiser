/**
 * CustomiserApp.jsx — Restored + Modular
 * ---------------------------------------------------------------------------
 * Wires together:
 *  - Provider state
 *  - Bootstrap (Shopify/Prisma + angles)
 *  - Angle ↔ canvas sync
 *  - History & debounced snapshots
 *  - Image dims observer (window/img)
 *  - Toolbar actions (revert/delete/bring/send/flip/duplicate/zoom/undo/redo)
 *  - Export all angles (server upload + filenames)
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
import { handleToolbarZoom } from "./utils/toolbarHelpers/ToolbarZoom"
import { handleToolbarDelete } from "./utils/toolbarHelpers/ToolbarDelete";
import { handleToolbarRevert } from "./utils/toolbarHelpers/ToolbarRevert";
import { handleToolbarCopy } from "./utils/toolbarHelpers/ToolbarCopy";
import { handleToolbarFlipHorizontal } from "./utils/toolbarHelpers/ToolbarFlipHorizontal";
import { handleToolbarFlipVertical } from "./utils/toolbarHelpers/ToolbarFlipVertical";

function Inner() {
  // Bootstrap product + angles on mount
  useBootstrapProduct();

  // Core state/context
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

  // Behavior hooks
  const { handleSelectAngle } = useAngles();
  useAngleDesignSync();
  const { setCanvasTextsWithComplete, setCanvasImagesWithComplete, undo, redo, initialTexts, initialImages } = useHistory();
  const { showLayerPanel, setShowLayerPanel, toggleLayerVisible } = useLayerPanel();
  useImageDims(); 
  const { allTextItems, allImageItems } = useAllItems();
  const { exportAllAngles } = useExportAllAngles();

  // Flatten current canvas items into LayerPanel’s list
  const displayLayers = [
    ...canvasTexts.map(text => ({
      id: `text-${text.id}`,
      type: "text",
      name: text.text || "Text",
      visible: text.visible,
      locked: false,
      originalId: text.id,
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

  // ----- Toolbar actions -----
  const onRevert = () => handleToolbarRevert({
    selectedLayerId,
    designAreaRef,
    setCanvasTexts: setCanvasTextsWithComplete,
    setCanvasImages: setCanvasImagesWithComplete,
    initialTexts,
    initialImages,
  });

  const onZoomIn = () => handleToolbarZoom({ designAreaRef, zoom, setZoom, delta: 1 });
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
    if (!selectedLayerId) return;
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
                handleImageAdd={(img) => {
                  setCanvasImagesWithComplete(prev => [...prev, img]);
                  designAreaRef.current?.addImage?.(img);
                }}
              />

              {/* Main canvas */}
              <MainCanvas
                prismaData={prismaData}
                imgRef={imgRef}
                imageDims={imageDims}
                setImageDims={setImageDims}
                designAreaRef={designAreaRef}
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

              {/* Angle selector */}
              <AngleSelector
                views={views}
                images={angleImages}
                selectedIndex={selectedAngleIndex}
                onSelect={handleSelectAngle}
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
                prepareExports={async () => {
                  const designId = `design-${Date.now()}`;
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