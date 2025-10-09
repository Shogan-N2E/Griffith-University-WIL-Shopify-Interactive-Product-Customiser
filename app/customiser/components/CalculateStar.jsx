/**
 * CalculateStar.jsx
 * ----------------------------------------------------------------------------
 * Exports:
 *  - default:  calculateStarPoints(cx, cy, outerR, innerR, numPoints)
 *  - named:    StarDesignAreaWrapper({ designArea, imageDims, children })
 *
 * PURPOSE
 *  - `calculateStarPoints`: Pure utility that returns the SVG `points` string
 *    for a regular star polygon, suitable for <polygon points="...">.
 *  - `StarDesignAreaWrapper`: Convenience wrapper that positions an absolutely
 *    placed star-shaped clip region over the base image and renders `children`
 *    (e.g., a <DesignArea/>) clipped to that shape using <foreignObject>.
 *
 * GEOMETRY CONVENTIONS
 *  - Normalised inputs (from Prisma) treat most star values as fractions of the
 *    *image width* (e.g., rOuter), so this component scales those to pixels
 *    using `imageDims.width`. This mirrors the rest of the app’s star logic.
 *
 * EXPORT / RENDERING NOTES
 *  - The wrapper defines a <clipPath> in local SVG coordinates with
 *    clipPathUnits="userSpaceOnUse" so display matches export.
 *  - The dashed outline is purely visual; clipping is done by the clipPath.
 *  - `foreignObject` content must declare the XHTML namespace to be valid SVG.
 */

import { useMemo } from "react";

/**
 * calculateStarPoints
 * ----------------------------------------------------------------------------
 * Build the alternating outer/inner vertex sequence for a regular star:
 *  - We step angle by PI/numPoints, alternating radius between outerR/innerR.
 *  - Initial angle is offset by -PI/2 so the first point is “upwards”.
 *  - Returns a string like "x1,y1 x2,y2 ...", ready for <polygon points="...">
 *
 * cx        - center x (px)
 * cy        - center y (px)
 * outerR    - outer radius (px)
 * innerR    - inner radius (px)
 * numPoints - number of outer points (>=3)
 * 
 */
export default function calculateStarPoints(cx, cy, outerR, innerR, numPoints) {
  const step = Math.PI / numPoints; // half-angle step (outer→inner→outer...)
  const path = [];
  for (let i = 0; i < 2 * numPoints; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + r * Math.cos(i * step - Math.PI / 2);
    const y = cy + r * Math.sin(i * step - Math.PI / 2);
    path.push(`${x},${y}`);
  }
  return path.join(" ");
}

/**
 * StarDesignAreaWrapper
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Position a star-shaped clip region over the base image and render `children`
 *  clipped to that polygon. Useful when you want to mount an interactive
 *  overlay (like <DesignArea/>) inside a star mask without modifying the
 *  underlying canvas logic.
 *
 * INPUTS
 *  - designArea: { cx, cy, rOuter, rInner?, points? } in *normalised* units
 *                (fractions of image width/height). `points` defaults to 5.
 *  - imageDims:  { width, height } in pixels for the displayed base image.
 *  - children:   React node to render inside the masked region.
 *
 * BEHAVIOUR & ASSUMPTIONS
 *  - The star is square-bounded: left/top are computed from center±outerR.
 *  - Radii are scaled by `imageDims.width` to maintain consistent proportions
 *    regardless of image aspect ratio, matching upstream design decisions.
 *  - A unique `clipId` is memoised per render instance; if the wrapper is
 *    re-mounted with different inputs, a new clip path is generated.
 *
 * CAUTION
 *  - This component provides its own clipping. If your parent (e.g. DesignArea)
 *    already clips to a star via ClipMask, avoid double-clipping unless
 *    intentional (it’s harmless but redundant).
 */
export function StarDesignAreaWrapper({ designArea, imageDims, children }) {
  if (!designArea || !imageDims || !imageDims.width) return null;

  // Minimum of 3 points for a valid star; round to an integer if needed.
  const points = Math.max(3, Math.round(designArea.points || 5));

  // Convert normalised centre to pixels.
  const centerX = (designArea.cx ?? 0.5) * imageDims.width;
  const centerY = (designArea.cy ?? 0.5) * imageDims.height;

  // Radii in pixels (scaled by image width to keep a consistent ratio).
  const outerR = (designArea.rOuter ?? 0.25) * imageDims.width;
  const innerR = (designArea.rInner ?? 0.5 * (designArea.rOuter ?? 0.25)) * imageDims.width;

  // Square bounding box that contains the star.
  const left = centerX - outerR;
  const top = centerY - outerR;
  const size = Math.max(2, outerR * 2); // guard against ultra-small stars

  // Unique clipPath ID for this instance (memoised for stability).
  const clipId = useMemo(
    () => `star-clip-${Math.random().toString(36).slice(2, 9)}`,
    // The dependency keeps a stable ID per mount; change if you need a new one.
    [designArea?.id ?? Math.random()]
  );

  // Build the polygon points string in the local wrapper coordinate system:
  // the local center is (outerR, outerR).
  const pointsStr = calculateStarPoints(outerR, outerR, outerR, innerR, points);

  return (
    <div
      style={{
        position: "absolute",
        top: `${top}px`,
        left: `${left}px`,
        width: `${size}px`,
        height: `${size}px`,
        boxSizing: "border-box",
      }}
      className="flex justify-center items-center overflow-hidden rounded-lg"
    >
      {/* Self-contained SVG: defines clipPath, draws outline, clips children */}
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="absolute inset-0"
        aria-hidden
      >
        <defs>
          <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
            <polygon points={pointsStr} />
          </clipPath>
        </defs>

        {/* Dashed star outline (visual aid only) */}
        <polygon
          points={pointsStr}
          stroke="black"
          strokeDasharray="6 4"
          strokeWidth="2"
          fill="none"
          vectorEffect="non-scaling-stroke" // keep dashed width stable as size changes
        />

        {/* Clip group: everything here is constrained to the star polygon */}
        <g clipPath={`url(#${clipId})`}>
          <foreignObject width={size} height={size}>
            {/* XHTML namespace is required for valid foreignObject content */}
            <div
              className="w-full h-full flex justify-center items-center"
              style={{ overflow: "hidden" }}
              xmlns="http://www.w3.org/1999/xhtml"
            >
              {children}
            </div>
          </foreignObject>
        </g>
      </svg>
    </div>
  );
}
