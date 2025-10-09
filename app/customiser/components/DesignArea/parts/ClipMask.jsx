/**
 * ClipMask.jsx
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Define an SVG clip path that matches the current design area shape
 *  (rectangle / ellipse / star) and optionally render a dashed outline to
 *  visually indicate the clipping region.
 *
 * RESPONSIBILITIES
 *  - Emit a <defs><clipPath/></defs> block with `clipPathUnits="userSpaceOnUse"`
 *    so the clip geometry is expressed in local pixel coordinates.
 *  - For star shapes, derive a local inner/outer radius that preserves the
 *    rInner:rOuter *ratio* from upstream normalized data.
 *  - Optionally draw an outline that mirrors the clip geometry for on-canvas
 *    guidance (purely visual; does not affect clipping).
 *
 * INPUT PROPS
 *  - width, height:   Pixel dimensions of the DesignArea local coordinate space.
 *  - clipShape:       { shape: 'rectangle'|'ellipse'|'star', ... } (normalized).
 *  - showClipOutline: When true, draw a dashed outline of the clipping shape.
 *  - clipId:          String ID used by parent to reference the clip path URL.
 *
 * NOTES
 *  - The clip path lives in <defs>; consumers reference it via `url(#clipId)`.
 *  - Using `userSpaceOnUse` ensures a 1:1 mapping to the passed width/height,
 *    preventing viewBox scaling from distorting the clip geometry.
 *  - The outline reuses the exact same geometry as the clip so export/display
 *    remain visually consistent.
 */

import calculateStarPoints from "../../CalculateStar";

export default function ClipMask({ width, height, clipShape, showClipOutline, clipId }) {
  if (!clipShape) return null;

  /**
   * Star local geometry
   * --------------------------------------------------------------------------
   * We map the normalized star (defined by rOuter/rInner ratios in upstream
   * space) into local pixel space. The local outer radius uses half the local
   * width so the star fits snugly within the clip box. The inner radius is
   * computed by preserving the upstream ratio (fallback 0.5).
   */
  const star = (() => {
    if (clipShape.shape !== "star") return null;
    const points = clipShape.points || 5;
    const rOuterLocal = width / 2; // fit inside local box
    const ratio =
      clipShape.rOuter > 0
        ? (clipShape.rInner || clipShape.rOuter * 0.5) / clipShape.rOuter
        : 0.5;
    const rInnerLocal = rOuterLocal * ratio;
    return { points, rOuterLocal, rInnerLocal, cx: width / 2, cy: height / 2 };
  })();

  // Visual outline attributes (only applied when showClipOutline=true).
  const outlineProps = showClipOutline
    ? { fill: "none", stroke: "black", strokeDasharray: "6 4", strokeWidth: 2 }
    : { fill: "none" };

  return (
    <>
      {/* Define the reusable clip path */}
      <defs>
        <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
          {clipShape.shape === "rectangle" && (
            <rect x={0} y={0} width={width} height={height} />
          )}
          {clipShape.shape === "ellipse" && (
            <ellipse cx={width / 2} cy={height / 2} rx={width / 2} ry={height / 2} />
          )}
          {clipShape.shape === "star" && star && (
            <polygon
              points={calculateStarPoints(
                star.cx,
                star.cy,
                star.rOuterLocal,
                star.rInnerLocal,
                star.points
              )}
            />
          )}
        </clipPath>
      </defs>

      {/* Optional on-canvas outline for user guidance */}
      {showClipOutline && (
        <>
          {clipShape.shape === "rectangle" && (
            <rect x={0} y={0} width={width} height={height} {...outlineProps} />
          )}
          {clipShape.shape === "ellipse" && (
            <ellipse cx={width / 2} cy={height / 2} rx={width / 2} ry={height / 2} {...outlineProps} />
          )}
          {clipShape.shape === "star" && star && (
            <polygon
              points={calculateStarPoints(
                star.cx,
                star.cy,
                star.rOuterLocal,
                star.rInnerLocal,
                star.points
              )}
              {...outlineProps}
            />
          )}
        </>
      )}
    </>
  );
}
