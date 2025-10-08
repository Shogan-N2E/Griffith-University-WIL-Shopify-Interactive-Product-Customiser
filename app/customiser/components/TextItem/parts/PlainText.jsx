export default function PlainText({
  textRef,
  text,
  position,
  bbox,
  textAlign,
  font,
  fontSize,
  color,
  isBold,
  isItalic,
  isUnderline,
  isStrikethrough,
  onDoubleClick,
  onMouseDown,
  getTextX,
  textAnchor,
  invisible = false,
}) {
  const lines = String(text ?? "").split("\n");
  const total = lines.length;
  const lh = fontSize * 1.2;

  return (
    <text
      ref={textRef}
      x={getTextX(textAlign)}
      y={position.y}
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
      dominantBaseline="middle"
      textAnchor={textAnchor}
      visibility={invisible ? "hidden" : undefined}
    >
      {lines.map((line, i) => {
        const offsetY = (i - (total - 1) / 2) * lh;
        return (
          <tspan key={i} x={getTextX(textAlign)} y={position.y + offsetY}>
            {line || "\u00A0"}
          </tspan>
        );
      })}
    </text>
  );
}
