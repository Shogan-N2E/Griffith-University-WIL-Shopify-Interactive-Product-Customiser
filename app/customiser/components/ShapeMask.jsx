// utils/ShapeMask.jsx
import { useId, memo } from "react";
import calculateStarPoints from "./CalculateStar";

/**
 * ShapeMaskSVG
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Render a vector clipping mask that matches the current design area
 *  (rectangle / ellipse / star) and host interactive children (e.g. <DesignArea/>)
 *  inside a clipped <foreignObject>.
 *
 * PROPS
 *  - imageDims: { width: number, height: number }  // base image client px
 *  - designArea: normalized shape definition:
 *      rectangle: { shape: "rectangle", x, y, w, h }                 // 0..1
 *      ellipse:   { shape: "ellipse",   cx, cy, rx, ry }             // 0..1
 *      star:      { shape: "star",      cx, cy, rOuter[, rInner], points }
 *                 • rOuter, rInner are expressed relative to image WIDTH.
 *                 • rInner defaults to 0.5 * rOuter if omitted.
 *  - showOutline?: boolean (draw a dashed outline around the clipping region)
 *  - children: ReactNode (typically the interactive DesignArea)
 *
 * BEHAVIOR
 *  - Uses <clipPath clipPathUnits="userSpaceOnUse"> so coordinates are in px.
 *  - The outer <svg> sets pointer-events: none to avoid eating events; the
 *    <foreignObject> explicitly re-enables pointer events for interactivity.
 *
 * EXPORT/RUNTIME PARITY
 *  - Since the same geometry defines both the clipPath and the preview outline,
 *    what users see is exactly what gets exported/rasterized upstream.
 */

// Compute the pixel bounding rect that contains the designArea shape
function getBounds(designArea, imageDims) {
  const { width = 0, height = 0 } = imageDims || {};
  if (!width || !height || !designArea) return { x: 0, y: 0, w: 0, h: 0 };

  if (designArea.shape === "rectangle") {
    return {
      x: designArea.x * width,
      y: designArea.y * height,
      w: designArea.w * width,
      h: designArea.h * height,
    };
  }

  if (designArea.shape === "ellipse") {
    const rx = designArea.rx * width;
    const ry = designArea.ry * height;
    const cx = designArea.cx * width;
    const cy = designArea.cy * height;
    return { x: cx - rx, y: cy - ry, w: rx * 2, h: ry * 2 };
  }

  // star: rOuter is relative to image width; bounding box is a square
  if (designArea.shape === "star") {
    const rOuter = designArea.rOuter * width;
    const cx = designArea.cx * width;
    const cy = designArea.cy * height;
    return { x: cx - rOuter, y: cy - rOuter, w: rOuter * 2, h: rOuter * 2 };
  }

  return { x: 0, y: 0, w: 0, h: 0 };
}

// Draw the actual shape at image-space coordinates (used by clip + outline)
function ShapeElement({ shape, designArea, imageDims, outlineProps = {} }) {
  const { width = 0, height = 0 } = imageDims || {};
  if (!width || !height || !designArea) return null;

  if (shape === "rectangle") {
    const x = designArea.x * width;
    const y = designArea.y * height;
    const w = designArea.w * width;
    const h = designArea.h * height;
    return <rect x={x} y={y} width={w} height={h} {...outlineProps} />;
  }

  if (shape === "ellipse") {
    const cx = designArea.cx * width;
    const cy = designArea.cy * height;
    const rx = designArea.rx * width;
    const ry = designArea.ry * height;
    return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} {...outlineProps} />;
  }

  // star (fallback rInner = 0.5 * rOuter for robustness)
  const cx = designArea.cx * width;
  const cy = designArea.cy * height;
  const rOuter = designArea.rOuter * width;
  const rInner = ((designArea.rInner ?? designArea.rOuter * 0.5) * width);
  const pts = calculateStarPoints(cx, cy, rOuter, rInner, designArea.points || 5);
  return <polygon points={pts} {...outlineProps} />;
}

/**
 * Mask + host container
 * - Defines a clipPath that matches the current shape in pixel coordinates.
 * - Optionally draws a dashed outline in the same coordinates for preview.
 * - Wraps children in a <foreignObject> limited to the shape's bounding box.
 */
const ShapeMaskSVG = memo(function ShapeMaskSVG({
  imageDims,
  designArea,
  showOutline = true,
  children,
}) {
  const svgId = (typeof useId === "function" ? useId() : null) || `mask-${Math.random().toString(36).slice(2)}`;
  const clipId = `${svgId}-clip`;

  if (!imageDims?.width || !imageDims?.height || !designArea) return null;

  const bounds = getBounds(designArea, imageDims);

  return (
    <svg
      width={imageDims.width}
      height={imageDims.height}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        zIndex: 20,
        // Allow underlying layout to receive events; we’ll re-enable inside FO:
        pointerEvents: "none",
      }}
    >
      <defs>
        <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
          <ShapeElement
            shape={designArea.shape}
            designArea={designArea}
            imageDims={imageDims}
          />
        </clipPath>
      </defs>

      {/* Optional dashed preview outline; matches the clipping geometry */}
      {showOutline && (
        <ShapeElement
          shape={designArea.shape}
          designArea={designArea}
          imageDims={imageDims}
          outlineProps={{
            fill: "none",
            stroke: "black",
            strokeDasharray: "6 4",
            strokeWidth: 2,
          }}
        />
      )}

      {/* The masked, interactive content */}
      <foreignObject
        x={bounds.x}
        y={bounds.y}
        width={bounds.w}
        height={bounds.h}
        clipPath={`url(#${clipId})`}
        // Re-enable pointer events so children (e.g., drag handles) work:
        style={{ pointerEvents: "auto" }}
      >
        {/* Required XHTML namespace for HTML content inside <foreignObject> */}
        <div xmlns="http://www.w3.org/1999/xhtml" style={{ width: "100%", height: "100%" }}>
          {children}
        </div>
      </foreignObject>
    </svg>
  );
});

export default ShapeMaskSVG;
