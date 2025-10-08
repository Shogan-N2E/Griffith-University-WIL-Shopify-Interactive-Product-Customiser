function buildCurvedPath({ text, position, bbox, fontSize, curveType, curveIntensity }) {
  if (!text || curveIntensity === 0) return null;

  const single = text.replace(/\n/g, " ");
  const textWidth = bbox.width || (single.length * fontSize * 0.7);
  const { x: cx, y: cy } = position;

  // Full circle at ±100
  if (Math.abs(curveIntensity) === 100) {
    const charW = fontSize * 0.6;
    const totalW = single.length * charW;
    const circumference = totalW * 1.3;
    const r = Math.max(circumference / (2 * Math.PI), 30);
    const arcCW =
      `M ${cx - r} ${cy} A ${r} ${r} 0 1 1 ${cx + r} ${cy} A ${r} ${r} 0 1 1 ${cx - r} ${cy}`;
    const arcCCW =
      `M ${cx - r} ${cy} A ${r} ${r} 0 1 0 ${cx + r} ${cy} A ${r} ${r} 0 1 0 ${cx - r} ${cy}`;
    return { d: curveIntensity > 0 ? arcCW : arcCCW, content: single };
  }

  // Partial curve via quadratic Bezier
  const startX = cx - textWidth / 2;
  const endX = cx + textWidth / 2;
  const startY = cy;
  const endY = cy;

  const maxH = textWidth * 0.6;
  const h = (Math.abs(curveIntensity) / 100) * maxH;
  const controlX = cx;
  const controlY = curveIntensity > 0 ? cy + h : cy - h;

  const d = `M ${startX} ${startY} Q ${controlX} ${controlY} ${endX} ${endY}`;
  return { d, content: single };
}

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
        <textPath href={`#curve-path-${id}`} textAnchor="start">
          {path.content || "Click to edit"}
        </textPath>
      </text>
    </g>
  );
}
