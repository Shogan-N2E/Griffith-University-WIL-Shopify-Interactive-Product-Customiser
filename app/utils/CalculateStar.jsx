import { useMemo } from "react";

export default function calculateStarPoints(cx, cy, outerR, innerR, numPoints) {
  const step = Math.PI / numPoints;
  let path = [];
  for (let i = 0; i < 2 * numPoints; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + r * Math.cos(i * step - Math.PI / 2);
    const y = cy + r * Math.sin(i * step - Math.PI / 2);
    path.push(`${x},${y}`);
  }
  return path.join(" ");
}

export function StarDesignAreaWrapper({ designArea, imageDims, children }) {
  if (!designArea || !imageDims || !imageDims.width) return null;

  // Resolve values and provide fallbacks
  const points = Math.max(3, Math.round(designArea.points || 5));

  // Convert normalized coords -> pixels (assumption: normalized)
  const centerX = (designArea.cx ?? 0.5) * imageDims.width;
  const centerY = (designArea.cy ?? 0.5) * imageDims.height;

  // Use image width as radius reference (keeps radii consistent)
  const outerR = (designArea.rOuter ?? 0.25) * imageDims.width;
  const innerR = (designArea.rInner ?? 0.5 * (designArea.rOuter ?? 0.25)) * imageDims.width;

  // Bounding box for the star (square)
  const left = centerX - outerR;
  const top = centerY - outerR;
  const size = Math.max(2, outerR * 2); // pixel width/height of wrapper

  // Generate an id for the clipPath (unique per render)
  const clipId = useMemo(
    () => `star-clip-${Math.random().toString(36).slice(2, 9)}`,
    [designArea?.id ?? Math.random()]
  );

  // Points relative to the wrapper (center is at outerR, outerR)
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
      {/* Single SVG: defines clipPath, draws outline, and clips the foreignObject */}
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

        {/* Star outline (dashed like rectangle) */}
        <polygon
          points={pointsStr}
          stroke="black"
          strokeDasharray="6 4"
          strokeWidth="2"
          fill="none"
          vectorEffect="non-scaling-stroke"
        />

        {/* Clip group: content inside will be clipped to the star polygon */}
        <g clipPath={`url(#${clipId})`}>
          <foreignObject width={size} height={size}>
            {/* foreignObject content should include the XHTML namespace */}
            <div
              className="w-full h-full flex justify-center items-center"
              style={{ overflow: "hidden" }}
            >
              {/* children (DesignArea) will be centered and clipped */}
              {children}
            </div>
          </foreignObject>
        </g>
      </svg>
    </div>
  );
}