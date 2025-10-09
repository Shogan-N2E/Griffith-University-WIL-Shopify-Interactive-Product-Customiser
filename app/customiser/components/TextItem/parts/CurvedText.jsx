/**
 * CurvedText.jsx
 * ---------------------------------------------------------------------------
 * PURPOSE
 *  Render a single-line string along a computed SVG curve (arches, waves,
 *  or full-circle wrap) using <textPath>, without altering parent editing logic.
 *
 * MAJOR PARTS
 *  - buildCurvedPath({...}): pure helper that returns { d, content } where
 *    `d` is an SVG path string and `content` is the plain text (newlines→spaces).
 *  - CurvedText component: defines the path in <defs> and paints a <text>
 *    whose <textPath> follows the generated curve.
 *
 * INPUTS (from parent TextItem)
 *  - id, text, position({x,y}), bbox({width,height}), font, fontSize,
 *    isBold, isItalic, isUnderline, isStrikethrough, color,
 *    curveType, curveIntensity.
 *
 * RENDERING NOTES
 *  - When `curveIntensity` is 0 or text is empty, component returns null
 *    (parent can render plain text instead).
 *  - Path coordinates are in the same SVG pixel space as the parent.
 */

// Helper: derive a path for the selected curve type and intensity.
// - Uses measured text width (bbox.width) to scale curvature proportionally.
// - For intensity === 0, returns null to skip curved rendering.
function buildCurvedPath({
  text,
  position,
  bbox,
  fontSize,
  curveType,
  curveIntensity,
}) {
  if (!text || curveIntensity === 0) return null;

  // Collapse newlines so layout remains a single path-following run of text.
  const single = text.replace(/\n/g, " ");

  // Use measured width where available; fall back to a heuristic estimate.
  const textWidth = bbox.width || (single.length * fontSize * 0.7);

  const { x: cx, y: cy } = position;

  // Full circle at max intensity: wrap text around a circle centered at (cx, cy).
  if (Math.abs(curveIntensity) === 100) {
    const charW = fontSize * 0.6;
    const totalW = single.length * charW;
    const circumference = totalW * 1.3;
    const r = Math.max(circumference / (2 * Math.PI), 30);

    // Two-arc circle (CW and CCW variants, pick by sign of intensity)
    const arcCW =
      `M ${cx - r} ${cy} A ${r} ${r} 0 1 1 ${cx + r} ${cy} A ${r} ${r} 0 1 1 ${cx - r} ${cy}`;
    const arcCCW =
      `M ${cx - r} ${cy} A ${r} ${r} 0 1 0 ${cx + r} ${cy} A ${r} ${r} 0 1 0 ${cx - r} ${cy}`;
    return { d: curveIntensity > 0 ? arcCW : arcCCW, content: single };
  }

  
  // Arch (up/down): single quadratic bezier spanning text width.
  const startX = cx - textWidth / 2;
  const endX = cx + textWidth / 2;
  const startY = cy;
  const endY = cy;

  // Control point vertical offset scales with text width and intensity.
  const maxH = textWidth * 0.6;
  const h = (Math.abs(curveIntensity) / 100) * maxH;
  const controlX = cx;
  const controlY = curveIntensity > 0 ? cy + h : cy - h;

  const d = `M ${startX} ${startY} Q ${controlX} ${controlY} ${endX} ${endY}`;
  return { d, content: single };
}

/**
 * CurvedText component
 * -----------------------------------------------------------------------
 * Emits a <defs><path/></defs> with a stable id, then a <text> node whose
 * <textPath> references that id. All font properties are applied on <text>.
 * The browser handles kerning/spacing along the path.
 */
export default function CurvedText({
  id,
  textRef,
  text,
  position,
  bbox,
  font,
  fontSize,
  color,
  isBold,
  isItalic,
  isUnderline,
  isStrikethrough,
  curveType,
  curveIntensity,
  onDoubleClick,
  onMouseDown,
}) {
  const path = buildCurvedPath({ text, position, bbox, fontSize, curveType, curveIntensity });
  if (!path) return null;

  return (
    // This group is visual-only; interaction is managed at the parent level.
    <g>
      <defs>
        <path id={`curve-path-${id}`} d={path.d} fill="transparent" stroke="transparent" />
      </defs>

      <text
        ref={textRef}
        cursor="move"
        onDoubleClick={onDoubleClick}
        onMouseDown={onMouseDown}
        fontFamily={`"${font}", serif`}
        fontSize={`${fontSize}px`}
        fontWeight={isBold ? "bold" : "normal"}
        fontStyle={isItalic ? "italic" : "normal"}
        textDecoration={`${isUnderline ? "underline" : ""} ${isStrikethrough ? "line-through" : ""}`.trim() || "none"}
        fill={color}
        style={{ userSelect: "none", padding: 0, margin: 0 }}
      >
        {/* Follow the generated curve; startOffset controls alignment on the path */}
        <textPath href={`#curve-path-${id}`} textAnchor="start">
          {path.content || "Click to edit"}
        </textPath>
      </text>
    </g>
  );
}
