import calculateStarPoints from "../../CalculateStar";

export default function ClipMask({ width, height, clipShape, showClipOutline, clipId }) {
  if (!clipShape) return null;

  // star local geometry (keep rInner/rOuter ratio)
  const star = (() => {
    if (clipShape.shape !== "star") return null;
    const points = clipShape.points || 5;
    const rOuterLocal = width / 2;
    const ratio =
      clipShape.rOuter > 0
        ? (clipShape.rInner || clipShape.rOuter * 0.5) / clipShape.rOuter
        : 0.5;
    const rInnerLocal = rOuterLocal * ratio;
    return { points, rOuterLocal, rInnerLocal, cx: width / 2, cy: height / 2 };
  })();

  const outlineProps = showClipOutline
    ? { fill: "none", stroke: "black", strokeDasharray: "6 4", strokeWidth: 2 }
    : { fill: "none" };

  return (
    <>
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
