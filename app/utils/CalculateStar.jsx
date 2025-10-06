import { useMemo } from "react";

/**
  * calculateStarPoints
  *
  * Generates a string of points for a star polygon in SVG.
  *
  */
export default function calculateStarPoints(cx, cy, outerR, innerR, numPoints) {
  const step = Math.PI / numPoints;
  let pointsArray = [];

  for (let i = 0; i < 2 * numPoints; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + r * Math.cos(i * step - Math.PI / 2);
    const y = cy + r * Math.sin(i * step - Math.PI / 2);
    pointsArray.push(`${x},${y}`);
  }

  return pointsArray.join(" ");
}

/**
  * StarDesignAreaWrapper
  *
  * Renders a clipped container in the shape of a star.
  * Clips children to star polygon and handles positioning based on image dimensions.
  *
  */
export function StarDesignAreaWrapper({ designArea, imageDims, children }) {
  if (!designArea || !imageDims?.width) return null;

  // Resolve number of points (minimum 3)
  const points = Math.max(3, Math.round(designArea.points || 5));

  // Convert normalised coords to pixels
  const centerX = (designArea.cx ?? 0.5) * imageDims.width;
  const centerY = (designArea.cy ?? 0.5) * imageDims.height;

  // Radii based on image width
  const outerR = (designArea.rOuter ?? 0.25) * imageDims.width;
  const innerR = (designArea.rInner ?? 0.5 * (designArea.rOuter ?? 0.25)) * imageDims.width;

  // Bounding box for absolute positioning
  const left = centerX - outerR;
  const top = centerY - outerR;
  const size = Math.max(2, outerR * 2); // Ensure at least 2px

  // Unique clipPath ID
  const clipId = useMemo(
    () => `star-clip-${Math.random().toString(36).slice(2, 9)}`,
    [designArea?.id ?? Math.random()]
  );

  // Points relative to the wrapper (center at outerR, outerR)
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
      {/* SVG: defines star clipPath, draws outline, and clips the foreignObject */}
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

        {/* Star outline (dashed for consistency with selection tool) */}
        <polygon
          points={pointsStr}
          stroke="black"
          strokeDasharray="6 4"
          strokeWidth="2"
          fill="none"
          vectorEffect="non-scaling-stroke"
        />

        {/* Clip group: content will be clipped to star shape */}
        <g clipPath={`url(#${clipId})`}>
          <foreignObject width={size} height={size}>
            <div
              className="w-full h-full flex justify-center items-center"
              style={{ overflow: "hidden" }}
            >
              {children}
            </div>
          </foreignObject>
        </g>
      </svg>
    </div>
  );
}
