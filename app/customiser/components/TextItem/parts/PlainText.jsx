/**
 * PlainText.jsx
 * -----------------------------------------------------------------------------
 * PURPOSE
 *  Render multi-line, non-curved text using SVG <text>/<tspan>, with alignment
 *  and basic styling. This component is purely presentational; all interaction
 *  (drag/select/edit) is delegated via handlers passed from the parent.
 *
 * DATA FLOW
 *  - Positioning is in local SVG pixels. Vertical layout centers the block
 *    around `position.y`; horizontal anchor is computed via `getTextX()`.
 *  - Alignment uses `textAnchor` (precomputed by the parent for consistency).
 *  - `bbox` is available for callers that need measured dimensions; it is not
 *    used directly here except to enable consistent `getTextX()` behavior.
 */

export default function PlainText({
  // Refs & geometry
  textRef,            // Ref to the <text> node (measurement / selection)
  text,               // Raw text content; may contain '\n' for multiple lines
  position,           // { x, y } in SVG px (y is the visual center line)
  bbox,               // Optional measured bounding box ({width,height}); passed through

  // Alignment & style
  textAlign,          // "left" | "center" | "right" | "justify" (handled upstream)
  font,               // Font family name (string)
  fontSize,           // Numeric font size in px
  color,              // Fill color string (e.g., "#000")
  isBold,             // Boolean bold toggle
  isItalic,           // Boolean italic toggle
  isUnderline,        // Boolean underline toggle
  isStrikethrough,    // Boolean strikethrough toggle

  // Interaction (delegated to parent)
  onDoubleClick,      // Begin inline editing, etc.
  onMouseDown,        // Drag start (parent handles pointer move/up)
  getTextX,           // (align) => x position in SVG px (provided by parent)
  textAnchor,         // "start" | "middle" | "end" (computed upstream)

  // Rendering control
  invisible = false,  // If true, hide the <text> (used while showing overlays)
}) {
  // Split into visual lines (preserve empty lines as blank tspans).
  const lines = String(text ?? "").split("\n");

  // Total line count used for vertical centering math.
  const total = lines.length;

  // Heuristic line height: 1.2 × font size to provide readable leading.
  const lh = fontSize * 1.2;

// add this next to your other consts (you already have it)
const deco =
  [isUnderline ? "underline" : null, isStrikethrough ? "line-through" : null]
    .filter(Boolean)
    .join(" ") || null;

// helper: object we can spread to set the SVG presentation attribute
const decoAttr = deco ? { "text-decoration": deco } : {};

  return (
    <text
      ref={textRef}
      // Horizontal anchor is computed by parent helper for consistency with
      // measurement and selection overlays.
      x={getTextX(textAlign)}
      // `position.y` is treated as the vertical center line of the text block.
      y={position.y}
      // Cursor hint while dragging/moving text items.
      cursor="move"
      // Interaction is handled upstream; we just forward the events.
      onDoubleClick={onDoubleClick}
      onMouseDown={onMouseDown}
      // Typographic styling
      fontFamily={`"${font}", serif`}
      fontSize={`${fontSize}px`}
      fontWeight={isBold ? "bold" : "normal"}
      fontStyle={isItalic ? "italic" : "normal"}
      textDecoration={`${isUnderline ? "underline" : ""} ${isStrikethrough ? "line-through" : ""}`.trim() || "none"}
      fill={color}
      // Prevent browser selection artifacts during drag/edit.
      style={{ userSelect: "none", padding: 0, margin: 0 }}
      // Center glyph metrics on the provided y coordinate.
      dominantBaseline="middle"
      // Horizontal anchoring within the glyph run.
      textAnchor={textAnchor}
      // Hide without unmounting (keeps layout/ids stable).
      visibility={invisible ? "hidden" : undefined}
    >
      {lines.map((line, i) => {
        // Offset each line so the block is vertically centered around y:
        // For N lines, indices 0..N-1 are distributed symmetrically.
        const offsetY = (i - (total - 1) / 2) * lh;

        return (
          <tspan
            key={i}
            // Recompute x per line to keep alignment exact for each <tspan>.
            x={getTextX(textAlign)}
            // Place this line at its vertically offset position.
            y={position.y + offsetY}
          >
            {/* Preserve empty lines by emitting a NBSP */}
            {line || "\u00A0"}
          </tspan>
        );
      })}
    </text>
  );
}