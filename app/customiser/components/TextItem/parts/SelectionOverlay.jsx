/**
 * SelectionOverlay.jsx
 * -----------------------------------------------------------------------------
 * PURPOSE
 *  Visual selection frame for a text/image item:
 *    - Dashed bounding box aligned to the item (supports rotation).
 *    - Four corner resize handles (NW/NE/SW/SE).
 *    - A top rotation handle connected by a short line.
 *
 * INTERACTION
 *  - Mouse events are forwarded via the provided callbacks:
 *      • onRotateMouseDown(event)
 *      • onResizeMouseDown(event, corner)  // corner ∈ {"nw","ne","sw","se"}
 *  - The overlay consumes click events so it doesn't toggle parent selection.
 *
 * COORDINATES
 *  - `position` is the item's visual center in local SVG px.
 *  - `bbox` is the unrotated width/height (px) of the item’s bounds.
 *  - All overlay primitives are drawn, then rotated about (x, y) by `rotation`.
 */

export default function SelectionOverlay({
  position,           // { x, y } - center of the selected item
  bbox,               // { width, height } - unrotated bounding box in px
  rotation,           // number - rotation (deg) around (x, y)
  onRotateMouseDown,  // (MouseEvent) => void - begin rotation gesture
  onResizeMouseDown,  // (MouseEvent, corner: "nw"|"ne"|"sw"|"se") => void
}) {
  // Derive the unrotated bounding rect edges around the center.
  const { x, y } = position;
  const left = x - bbox.width / 2;
  const right = x + bbox.width / 2;
  const top = y - bbox.height / 2;
  const bottom = y + bbox.height / 2;

  return (
    // Swallow clicks to prevent bubbling (avoids parent selection toggles).
    <g onClick={(e) => e.stopPropagation()}>
      {/* Dashed selection rectangle (rotated about the center). Pointer events
          disabled so only handles capture mouse interactions. */}
      <rect
        x={left}
        y={top}
        width={bbox.width}
        height={bbox.height}
        fill="none"
        stroke="#f87171"
        strokeWidth="2"
        strokeDasharray="5,5"
        transform={`rotate(${rotation} ${x} ${y})`}
        style={{ pointerEvents: "none" }}
      />

      {/* Group transforms handle + corners together using the same rotation. */}
      <g transform={`rotate(${rotation} ${x} ${y})`}>
        {/* Rotation handle "stem" above the top edge */}
        <line
          x1={x}
          y1={top - 4}
          x2={x}
          y2={top - 20}
          stroke="#f87171"
          strokeWidth="2"
          style={{ pointerEvents: "none" }}
        />
        {/* Rotation handle knob */}
        <circle
          cx={x}
          cy={top - 20}
          r="6"
          fill="#f87171"
          stroke="white"
          strokeWidth="2"
          style={{ cursor: "grab" }}
          onMouseDown={onRotateMouseDown}
          onClick={(e) => e.stopPropagation()}
        />

        {/* Corner resize handles (8×8 squares) */}
        <rect
          x={left - 4}
          y={top - 4}
          width="8"
          height="8"
          fill="#f87171"
          stroke="white"
          strokeWidth="2"
          style={{ cursor: "nw-resize" }}
          onMouseDown={(e) => onResizeMouseDown(e, "nw")}
          onClick={(e) => e.stopPropagation()}
        />
        <rect
          x={right - 4}
          y={top - 4}
          width="8"
          height="8"
          fill="#f87171"
          stroke="white"
          strokeWidth="2"
          style={{ cursor: "ne-resize" }}
          onMouseDown={(e) => onResizeMouseDown(e, "ne")}
          onClick={(e) => e.stopPropagation()}
        />
        <rect
          x={left - 4}
          y={bottom - 4}
          width="8"
          height="8"
          fill="#f87171"
          stroke="white"
          strokeWidth="2"
          style={{ cursor: "sw-resize" }}
          onMouseDown={(e) => onResizeMouseDown(e, "sw")}
          onClick={(e) => e.stopPropagation()}
        />
        <rect
          x={right - 4}
          y={bottom - 4}
          width="8"
          height="8"
          fill="#f87171"
          stroke="white"
          strokeWidth="2"
          style={{ cursor: "se-resize" }}
          onMouseDown={(e) => onResizeMouseDown(e, "se")}
          onClick={(e) => e.stopPropagation()}
        />
      </g>
    </g>
  );
}
