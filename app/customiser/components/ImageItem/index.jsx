// ImageItem/index.js
/**
 * ImageItem
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Render a draggable, resizable, and rotatable <image> inside the DesignArea.
 *  When selected, shows a transform UI (dashed bounds + resize and rotate
 *  handles). All mutations are pushed upward via the provided callbacks.
 *
 * PROPS
 *  - svgRef:             Ref to the root SVG (used to convert client → SVG coords).
 *  - id:                 Unique numeric ID for this image item.
 *  - x, y:               Top-left position in DesignArea SVG px.
 *  - src:                Image URL.
 *  - width, height:      Dimensions in SVG px (default 120x120).
 *  - rotation:           Degrees about the image center (default 0).
 *  - visible:            If false, the item is not rendered.
 *  - onPositionChange:   (id, newX, newY) => void
 *  - onSizeChange:       (id, newW, newH, [newX], [newY]) => void
 *  - onRotationChange:   (id, newRotationDeg) => void
 *  - onDelete:           (reserved) external deletion handler.
 *  - onSelect:           () => void; notify parent this item is selected.
 *  - isSelected:         Whether selection UI should be rendered.
 *
 * USER INTERACTIONS
 *  - Drag:    mousedown on the image → move with cursor (client deltas).
 *  - Resize:  mousedown on a corner handle (nw/ne/sw/se) → size + optional
 *             position adjustments depending on handle quadrant.
 *  - Rotate:  mousedown on top handle → rotate around image center using
 *             angles derived from pointer ↔ center vector.
 *
 * IMPLEMENTATION NOTES
 *  - Pointer tracking uses a global listener hook (useGlobalPointerListeners)
 *    so interactions continue even if the pointer leaves the item.
 *  - Rotation uses SVG-space coordinates for precision; dragging/resizing rely
 *    on client deltas (sufficient because we’re not zoom-transforming per item).
 */

import { useState } from "react";
import useGlobalPointerListeners from "../../hooks/useGlobalPointerListeners";
import { normalizeAngle, svgClientPoint } from "../../utils/geometry";

export default function ImageItem({
  svgRef,
  id,
  x = 0,
  y = 0,
  src,
  width = 120,
  height = 120,
  rotation = 0,
  visible = true,
  onPositionChange,
  onSizeChange,
  onRotationChange,
  onDelete,             // reserved for future
  onSelect,             // <-- same contract as TextItem
  isSelected = false,
}) {
  // Interaction mode flags
  const [isDragging, setIsDragging]   = useState(false);
  const [isResizing, setIsResizing]   = useState(false);
  const [isRotating, setIsRotating]   = useState(false);

  // Snapshots captured on pointer-down to compute deltas during move/resize/rotate
  const [dragStart, setDragStart]     = useState({ x: 0, y: 0 }); // client or svg coords
  const [startPos, setStartPos]       = useState({ x: 0, y: 0 });
  const [startSize, setStartSize]     = useState({ width: 0, height: 0 });
  const [startRotation, setStartRotation] = useState(0);
  const [resizeHandle, setResizeHandle]   = useState(null);

  // Any active interaction?
  const active = isDragging || isResizing || isRotating;

  // ---------------------------------------------------------------------------
  // Pointer-down handlers: enter the appropriate interaction mode and snapshot
  // ---------------------------------------------------------------------------

  const handleMouseDown = (e) => {
    e.stopPropagation();       // prevent canvas-level deselect
    onSelect?.();              // bubble selection to parent
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
    setStartPos({ x, y });     // remember starting position
  };

  const handleResizeMouseDown = (e, handle) => {
    e.stopPropagation();
    onSelect?.();
    setIsResizing(true);
    setResizeHandle(handle);
    setDragStart({ x: e.clientX, y: e.clientY });
    setStartPos({ x, y });
    setStartSize({ width, height }); // remember starting size
  };

  const handleRotateMouseDown = (e) => {
    e.stopPropagation();
    onSelect?.();

    // Rotation uses SVG coords to avoid layout transforms affecting angles
    setIsRotating(true);
    const svgEl = svgRef?.current ?? e.currentTarget.ownerSVGElement;
    const p = svgClientPoint(svgEl, e.clientX, e.clientY);
    setDragStart({ x: p.x, y: p.y });
    setStartRotation(rotation);
  };

  // ---------------------------------------------------------------------------
  // Global move/up handlers (registered via useGlobalPointerListeners)
  // ---------------------------------------------------------------------------

  const onMove = (e) => {
    // Dragging (translate by client delta)
    if (isDragging && !isResizing && !isRotating) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      onPositionChange?.(id, startPos.x + dx, startPos.y + dy);
      return;
    }

    // Resizing (adjust width/height and, for NW/SW/NE, compensate x/y)
    if (isResizing) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;

      let newWidth  = startSize.width;
      let newHeight = startSize.height;
      let newX = startPos.x;
      let newY = startPos.y;

      // Handle-specific updates:
      //  - se: grow width+height to the right/bottom
      //  - sw: grow leftwards → move x to keep right edge fixed
      //  - ne: grow upwards   → move y to keep bottom edge fixed
      //  - nw: grow up/left   → move x & y accordingly
      switch (resizeHandle) {
        case "se":
          newWidth  = Math.max(20, startSize.width  + dx);
          newHeight = Math.max(20, startSize.height + dy);
          break;
        case "sw":
          newWidth  = Math.max(20, startSize.width  - dx);
          newHeight = Math.max(20, startSize.height + dy);
          newX = startPos.x + (startSize.width - newWidth);
          break;
        case "ne":
          newWidth  = Math.max(20, startSize.width  + dx);
          newHeight = Math.max(20, startSize.height - dy);
          newY = startPos.y + (startSize.height - newHeight);
          break;
        case "nw":
          newWidth  = Math.max(20, startSize.width  - dx);
          newHeight = Math.max(20, startSize.height - dy);
          newX = startPos.x + (startSize.width - newWidth);
          newY = startPos.y + (startSize.height - newHeight);
          break;
        default:
          break;
      }
      onSizeChange?.(id, newWidth, newHeight, newX, newY);
      return;
    }

    // Rotating (angle between initial and current pointer vectors about center)
    if (isRotating) {
      const cx = x + width / 2;
      const cy = y + height / 2;

      // Use the real SVG root if available (fallback to a known id)
      const svgEl = svgRef?.current ?? document.getElementById("design-svg");
      if (!svgEl) return;
      const p = svgClientPoint(svgEl, e.clientX, e.clientY);

      // Calculate angles in degrees, normalize, apply delta to starting rotation
      const currentAngle = Math.atan2(p.y - cy, p.x - cx) * (180 / Math.PI);
      const startAngle   = Math.atan2(dragStart.y - cy, dragStart.x - cx) * (180 / Math.PI);

      const angleDiff = normalizeAngle(currentAngle - startAngle);
      const newRotation = startRotation + angleDiff;
      onRotationChange?.(id, newRotation);
    }
  };

  const onUp = () => {
    // End any active interaction mode
    setIsDragging(false);
    setIsResizing(false);
    setIsRotating(false);
    setResizeHandle(null);
  };

  // Register/deregister global pointer listeners while interacting.
  // `deps` ensures latest snapshots are closed over by the handlers.
  useGlobalPointerListeners(active, onMove, onUp, [
    dragStart, startPos, startSize, startRotation, resizeHandle, x, y, width, height
  ]);

  // Early out if not visible
  if (!visible) return null;

  // ----------------------------------------------------------------------------
  // RENDER
  //  - <image> node: the bitmap itself (click/drag start here)
  //  - When selected: dashed rect + four corner resize handles + rotate handle
  // ----------------------------------------------------------------------------
  return (
    <g>
      {/* Base image content */}
      <image
        href={src}
        x={x}
        y={y}
        width={width}
        height={height}
        style={{ cursor: isDragging ? "grabbing" : "grab" }}
        transform={`rotate(${rotation} ${x + width / 2} ${y + height / 2})`}
        onMouseDown={handleMouseDown}
        onClick={(e) => {
          e.stopPropagation();
          onSelect?.();
        }}
      />

      {/* Selection + transform UI */}
      {isSelected && (
        <g onClick={(e) => e.stopPropagation()}>
          {/* Dashed bounding box (non-interactive overlay) */}
          <rect
            x={x}
            y={y}
            width={width}
            height={height}
            fill="none"
            stroke="#f87171"
            strokeWidth="2"
            strokeDasharray="5,5"
            transform={`rotate(${rotation} ${x + width / 2} ${y + height / 2})`}
            style={{ pointerEvents: "none" }}
          />

          {/* Rotation handle above the top mid-point */}
          <g transform={`rotate(${rotation} ${x + width / 2} ${y + height / 2})`}>
            <line
              x1={x + width / 2}
              y1={y - 4}
              x2={x + width / 2}
              y2={y - 20}
              fill="#f87171"
              strokeWidth="2"
              style={{ pointerEvents: "none" }}
            />
            <circle
              cx={x + width / 2}
              cy={y - 20}
              r="6"
              fill="#f87171"
              stroke="white"
              strokeWidth="2"
              style={{ cursor: "grab" }}
              onMouseDown={handleRotateMouseDown}
              onClick={(e) => e.stopPropagation()}
            />
          </g>

          {/* Corner resize handles (TL, TR, BL, BR) */}
          <g transform={`rotate(${rotation} ${x + width / 2} ${y + height / 2})`}>
            {/* TL */}
            <rect
              x={x - 4}
              y={y - 4}
              width="8"
              height="8"
              fill="#f87171"
              stroke="white"
              strokeWidth="2"
              style={{ cursor: "nw-resize" }}
              onMouseDown={(e) => handleResizeMouseDown(e, "nw")}
              onClick={(e) => e.stopPropagation()}
            />
            {/* TR */}
            <rect
              x={x + width - 4}
              y={y - 4}
              width="8"
              height="8"
              fill="#f87171"
              stroke="white"
              strokeWidth="2"
              style={{ cursor: "ne-resize" }}
              onMouseDown={(e) => handleResizeMouseDown(e, "ne")}
              onClick={(e) => e.stopPropagation()}
            />
            {/* BL */}
            <rect
              x={x - 4}
              y={y + height - 4}
              width="8"
              height="8"
              fill="#f87171"
              stroke="white"
              strokeWidth="2"
              style={{ cursor: "sw-resize" }}
              onMouseDown={(e) => handleResizeMouseDown(e, "sw")}
              onClick={(e) => e.stopPropagation()}
            />
            {/* BR */}
            <rect
              x={x + width - 4}
              y={y + height - 4}
              width="8"
              height="8"
              fill="#f87171"
              stroke="white"
              strokeWidth="2"
              style={{ cursor: "se-resize" }}
              onMouseDown={(e) => handleResizeMouseDown(e, "se")}
              onClick={(e) => e.stopPropagation()}
            />
          </g>
        </g>
      )}
    </g>
  );
}
