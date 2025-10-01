// utils/ShapeMask.jsx
import React, { useId, memo } from "react";
import calculateStarPoints from "./CalculateStar";

/**
 * get bounding box in *pixels* for a normalized designArea
 * (x,y,w,h for rect; ellipse/star return the rect that fully contains the shape)
 */
function getBounds(designArea, imageDims) {
  const { width, height } = imageDims || { width: 0, height: 0 };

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

  // star uses rOuter in terms of image width in your code
  if (designArea.shape === "star") {
    const rOuter = designArea.rOuter * width;
    const cx = designArea.cx * width;
    const cy = designArea.cy * height;
    return { x: cx - rOuter, y: cy - rOuter, w: rOuter * 2, h: rOuter * 2 };
  }

  return { x: 0, y: 0, w: 0, h: 0 };
}

function ShapeElement({ shape, designArea, imageDims, outlineProps = {} }) {
  const { width, height } = imageDims;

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

  // star
  const cx = designArea.cx * width;
  const cy = designArea.cy * height;
  const rOuter = designArea.rOuter * width;
  const rInner = designArea.rInner * width; // keep same ratio you used
  const pts = calculateStarPoints(cx, cy, rOuter, rInner, designArea.points || 5);
  return <polygon points={pts} {...outlineProps} />;
}

/**
 * ShapeMaskSVG
 * - Draws clipPath that matches the design area shape (rect / ellipse / star)
 * - Wraps children in a <foreignObject> that’s clipped by that shape
 * 
 * Props:
 *  - imageDims: { width, height }
 *  - designArea: normalized coords with {shape, ...}
 *  - showOutline?: boolean (dashed stroke for preview)
 *  - children: your <DesignArea/>
 */
const ShapeMaskSVG = memo(function ShapeMaskSVG({
  imageDims,
  designArea,
  showOutline = true,
  children,
}) {
  const svgId = useId?.() || `mask-${Math.random().toString(36).slice(2)}`;
  const clipId = `${svgId}-clip`;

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
        pointerEvents: "none", // allow inner foreignObject to receive events explicitly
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

      {/* Optional preview outline */}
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
        style={{ pointerEvents: "auto" }} // <-- allow drag/selection inside
      >
        {/* Required XHTML namespace for content in foreignObject */}
        <div xmlns="http://www.w3.org/1999/xhtml" style={{ width: "100%", height: "100%" }}>
          {children}
        </div>
      </foreignObject>
    </svg>
  );
});

export default ShapeMaskSVG;
