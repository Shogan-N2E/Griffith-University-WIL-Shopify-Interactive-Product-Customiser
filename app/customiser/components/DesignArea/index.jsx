/**
 * DesignArea/index.js
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Interactive SVG canvas that renders text and image items inside the current
 *  DesignArea bounds. It exposes a stable imperative API (via ref) used by the
 *  toolbar, layer panel, and export pipeline.
 *
 * RESPONSIBILITIES
 *  - Merge text/image items into a single draw list sorted by z-index.
 *  - Clip all rendered content to the design shape (rect/ellipse/star).
 *  - Manage selection bridging: clicks set local selection and notify parent
 *    via `onSelectionChange({ type, id })` (or `null` to clear).
 *  - Provide imperative helpers (bringToFront, sendToBack, replaceState, etc.).
 *
 * INPUT PROPS
 *  - coords:           { x, y, width, height } in *pixels* (local SVG units).
 *  - texts/images:     Arrays from parent (source of truth lives in parent).
 *  - onTextsChange/onImagesChange: push mutations back up to parent state.
 *  - onSelectionChange: notify parent of selection changes.
 *  - clipShape:        Normalized shape ({shape,...}) to clip content to.
 *  - showClipOutline:  Draw dashed outline (dev preview / debugging).
 *
 * IMPERATIVE API (ref)
 *  addText(), addImage(data)
 *  toggleTextVisibility(id), deleteText(id), updateTextStyle(id, style)
 *  updateImageSize(id, w, h, [x], [y]), updateImageRotation(id, deg)
 *  selectTextFromLayer(id), selectImageFromLayer(id)
 *  setSelectedTextId(id), setSelectedImageId(id)
 *  bringToFront(id, type), sendToBack(id, type)
 *  replaceState({ texts, images })
 *  clearSelection()
 *  getSVG(): SVGElement
 *
 * NOTES
 *  - Sorting by z-index falls back to stable insertion order if z is missing.
 *  - Clicks on the empty canvas clear selection and propagate `null` upstream.
 *  - All click handlers stop propagation so canvas-level handlers don't fire.
 */

import { forwardRef, useImperativeHandle, useId, useRef } from "react";
import TextItem from "../TextItem";
import ImageItem from "../ImageItem";
import ClipMask from "./parts/ClipMask";
import useDesignAreaState from "./useDesignAreaState";

/**
 * buildDrawList
 * Merge texts/images into a single render list sorted by z (ascending).
 * If an item has no `z`, we use its insertion index (stable fallback).
 */
function buildDrawList(texts, images) {
  const list = [
    ...texts.map((t, idx) => ({ type: "text", idx, data: t })),
    ...images.map((i, idx) => ({ type: "image", idx: texts.length + idx, data: i })),
  ];
  return list.sort((a, b) => {
    const za = a.data.z ?? a.idx;
    const zb = b.data.z ?? b.idx;
    return za - zb;
  });
}

const DesignArea = forwardRef(function DesignArea(
  {
    coords,
    texts: externalTexts = [],
    images: externalImages = [],
    onTextsChange,
    onImagesChange,
    onSelectionChange,
    clipShape = null,
    showClipOutline = false,
  },
  ref
) {
  // Local SVG coordinate system dimensions (pixels).
  const { x, y, width, height } = coords;

  // Ref to the <svg> node; used by exporters (e.g., to rasterize).
  const svgRef = useRef(null);

  // Unique id for this instance’s clipPath (SSR-safe when React useId exists).
  const rid = useId?.() || `clip-${Math.random().toString(36).slice(2)}`;
  const clipId = `${rid}-mask`;

  // All stateful logic (selection, ops, mutators) is centralized in this hook.
  const {
    // state
    texts,
    images,
    selectedTextId,
    selectedImageId,

    // text ops
    addText,
    updateText,
    updateTextStyle,
    updateTextRotation,
    updateTextPosition,
    finishEditing,
    toggleTextVisibility,
    deleteText,

    // image ops
    addImage,
    updateImagePosition,
    updateImageSize,
    updateImageRotation,
    toggleImageVisibility,
    deleteImage,

    // selection + z
    setSelectedTextId,
    setSelectedImageId,
    selectTextFromLayer,
    selectImageFromLayer,
    clearSelection,
    bringToFront,
    sendToBack,

    // replace
    replaceState,
  } = useDesignAreaState({
    coords,
    externalTexts,
    externalImages,
    onTextsChange,
    onImagesChange,
    onSelectionChange,
  });

  /**
   * Imperative API exposed to parents (Toolbar / LayerPanel / Export).
   * Keep this surface backward-compatible; add new methods append-only.
   */
  useImperativeHandle(ref, () => ({
    // SVG node handle (exporters call this)
    getSVG: () => svgRef.current,

    // text
    addText,
    toggleTextVisibility,
    deleteText,
    updateTextStyle,
    texts,

    // image
    addImage,
    toggleImageVisibility,
    deleteImage,
    images,
    updateImageSize,
    updateImageRotation,

    // selection helpers (used by LayerPanel to establish selected object)
    setSelectedImageId,
    setSelectedTextId,
    selectTextFromLayer,
    selectImageFromLayer,
    clearSelection,

    // z-order
    bringToFront,
    sendToBack,

    // undo/redo integration
    replaceState,
  }));

  // Merge/sort items for rendering in z-order.
  const drawList = buildDrawList(texts, images);

  /**
   * Canvas-level click: anywhere not captured by an item clears selection.
   * We notify the parent so toolbars/sidebars can update accordingly.
   */
  const handleCanvasClick = () => {
    clearSelection();
    onSelectionChange && onSelectionChange(null);
  };

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      xmlnsXlink="http://www.w3.org/1999/xlink"
      ref={svgRef}
      id="design-svg"
      width={width}
      height={height}
      viewBox={`${x} ${y} ${width} ${height}`}
      onClick={handleCanvasClick}
    >
      {/* Define clipping geometry once and reuse via clipPath URL */}
      <ClipMask
        width={width}
        height={height}
        clipShape={clipShape}
        showClipOutline={showClipOutline}
        clipId={clipId}
      />

      {/* All renderables are clipped so display == export */}
      <g clipPath={clipShape ? `url(#${clipId})` : undefined}>
        {drawList.map(({ type, data }) => {
          if (!data.visible) return null;

          // --- TEXT ITEM -----------------------------------------------------
          if (type === "text") {
            const {
              id,
              x, // item-local X in SVG px
              y, // item-local Y in SVG px
              text,
              isEditing,
              fontSize = 18,
              font = "Comic Neue",
              isBold = false,
              isItalic = false,
              isUnderline = false,
              isStrikethrough = false,
              rotation = 0,
              textAlign = "left",
              color = "#000000",
              isCurved = false,
              curveType = "Arch Up",
              curveIntensity = 0,
              flipX = false,
              flipY = false,
              width: tw,
              height: th,
            } = data;

            // Flip around the item's visual center if flipX/flipY are set.
            const sx = flipX ? -1 : 1;
            const sy = flipY ? -1 : 1;
            const pivotX = tw != null ? x + tw / 2 : x;
            const pivotY = th != null ? y + th / 2 : y;
            const flipTransform =
              sx === 1 && sy === 1
                ? undefined
                : `translate(${pivotX},${pivotY}) scale(${sx},${sy}) translate(${-pivotX},${-pivotY})`;

            return (
              <g
                key={`text-${id}`}
                transform={flipTransform}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedTextId(id);
                  setSelectedImageId(null);
                  onSelectionChange && onSelectionChange({ type: "text", id });
                }}
              >
                <TextItem
                  svgRef={svgRef}
                  id={id}
                  x={x}
                  y={y}
                  initialText={text}
                  font={font}
                  fontSize={fontSize}
                  isBold={isBold}
                  isItalic={isItalic}
                  isUnderline={isUnderline}
                  isStrikethrough={isStrikethrough}
                  rotation={rotation}
                  textAlign={textAlign}
                  color={color}
                  isCurved={isCurved}
                  curveType={curveType}
                  curveIntensity={curveIntensity}
                  isSelected={selectedTextId === id}
                  isEditing={isEditing}
                  onChange={(newText) => updateText(id, newText)}
                  onEditComplete={() => finishEditing(id)}
                  onPositionChange={(pos) => updateTextPosition(id, pos)}
                  onRotationChange={(rot) => updateTextRotation(id, rot)}
                  onFontSizeChange={(fs) => updateTextStyle(id, { fontSize: fs })}
                  onSelect={(textId) => {
                    setSelectedTextId(textId);
                    setSelectedImageId(null);
                    onSelectionChange && onSelectionChange({ type: "text", id: textId });
                  }}
                />
              </g>
            );
          }

          // --- IMAGE ITEM ----------------------------------------------------
          const {
            id,
            x,
            y,
            src,
            width: iw,
            height: ih,
            rotation = 0,
            flipX = false,
            flipY = false,
          } = data;

          // Flip around image center if requested.
          const sx = flipX ? -1 : 1;
          const sy = flipY ? -1 : 1;
          const pivotX = x + (iw ?? 0) / 2;
          const pivotY = y + (ih ?? 0) / 2;
          const flipTransform =
            sx === 1 && sy === 1
              ? undefined
              : `translate(${pivotX},${pivotY}) scale(${sx},${sy}) translate(${-pivotX},${-pivotY})`;

          return (
            <g
              key={`image-${id}`}
              transform={flipTransform}
              onClick={(e) => {
                e.stopPropagation();
                setSelectedImageId(id);
                setSelectedTextId(null);
                onSelectionChange && onSelectionChange({ type: "image", id });
              }}
            >
              <ImageItem
                svgRef={svgRef}
                id={id}
                x={x}
                y={y}
                src={src}
                width={iw}
                height={ih}
                rotation={rotation}
                visible={true}
                isSelected={selectedImageId === id}
                onPositionChange={updateImagePosition}
                onSizeChange={updateImageSize}
                onRotationChange={updateImageRotation}
                onSelect={() => {
                  setSelectedImageId(id);
                  setSelectedTextId(null);
                  onSelectionChange && onSelectionChange({ type: "image", id });
                }}
              />
            </g>
          );
        })}
      </g>
    </svg>
  );
});

export default DesignArea;
