/**
 * EditBox.jsx
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Renders the inline text editor (a <textarea/>) inside an SVG <foreignObject>
 *  so users can type directly on the canvas while preserving SVG layout.
 *
 * RESPONSIBILITIES
 *  - Hosts a controlled <textarea> positioned to match the current text item.
 *  - Mirrors style props (font, size, weight, etc.) so the editor previews
 *    as closely as possible to the final rendered text.
 *  - Bubbles common events (change/blur/keyDown) back to the parent TextItem.
 *
 * PROPS
 *  - inputRef:   React ref forwarded to the <textarea/> (for focus/select).
 *  - x, y:       Top-left position of the editor in local SVG pixels.
 *  - width, height: Dimensions of the editing box in local SVG pixels.
 *  - value:      Current string content (controlled component).
 *  - onChange:   (e: React.ChangeEvent<HTMLTextAreaElement>) => void
 *  - onBlur:     (e: React.FocusEvent<HTMLTextAreaElement>) => void
 *  - onKeyDown:  (e: React.KeyboardEvent<HTMLTextAreaElement>) => void
 *  - font:       CSS font-family to apply while editing.
 *  - fontSize:   Number (px) used for the editor font-size.
 *  - isBold:     Boolean; applies font-weight when true.
 *  - isItalic:   Boolean; applies font-style when true.
 *  - isUnderline: Boolean; applies underline decoration when true.
 *  - isStrikethrough: Boolean; applies line-through decoration when true.
 *  - textAlign:  "left" | "center" | "right" alignment for multiline text.
 *  - color:      CSS color for the text content.
 *
 * NOTES
 *  - <foreignObject> allows HTML editing controls within an SVG scene.
 *  - The editor styling should mirror the final TextItem as closely as possible
 *    to avoid “jump” when committing edits. Any differences are only visual;
 *    the canonical rendering still happens in the SVG text layer.
 */
export default function EditBox({
  inputRef,
  x, y, width, height,
  value, onChange, onBlur, onKeyDown,
  font, fontSize, isBold, isItalic, isUnderline, isStrikethrough,
  textAlign, color,
}) {
  return (
    // Mount the HTML editor at the exact SVG pixel bounds of the text item
    <foreignObject x={x} y={y} width={width} height={height}>
      <textarea
        ref={inputRef}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        // Inline styles intentionally mirror the TextItem for synchronisation.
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
