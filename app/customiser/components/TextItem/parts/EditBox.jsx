export default function EditBox({
  inputRef,
  x, y, width, height,
  value, onChange, onBlur, onKeyDown,
  font, fontSize, isBold, isItalic, isUnderline, isStrikethrough,
  textAlign, color,
}) {
  return (
    <foreignObject x={x} y={y} width={width} height={height}>
      <textarea
        ref={inputRef}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        style={{
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          fontFamily: `"${font}", sans-serif`,
          fontSize: `${fontSize}px`,
          fontWeight: isBold ? "bold" : "normal",
          fontStyle: isItalic ? "italic" : "normal",
          textDecoration: `${isUnderline ? "underline" : ""} ${isStrikethrough ? "line-through" : ""}`.trim() || "none",
          padding: 0,
          margin: 0,
          border: "1px solid #ccc",
          outline: "none",
          resize: "none",
          overflow: "hidden",
          textAlign,
          lineHeight: "1.2",
          background: "white",
          color,
          verticalAlign: "top",
        }}
      />
    </foreignObject>
  );
}
