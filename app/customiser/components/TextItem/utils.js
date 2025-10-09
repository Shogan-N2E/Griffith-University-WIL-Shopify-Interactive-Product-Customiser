/**
 * TextItem/utils.js
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Small helpers for aligning text in SVG space and positioning the inline
 *  edit box relative to measured text bounds.
 *
 * NOTES
 *  - `bbox` refers to an SVG text bounding box (e.g., from getBBox()) and is
 *    expected to expose a `width` property in pixels.
 *  - All functions are pure and have no side effects.
 */

/**
 * Map CSS-like horizontal alignment to SVG <text> `text-anchor` values.
 */
export const getTextAnchor = (align) => {
  switch (align) {
    case "left": return "start";
    case "center": return "middle";
    case "right": return "end";
    case "justify": return "start"; // treat justify like left align
    default: return "middle";       // defensive fallback
  }
};

/**
 * Compute the X position for the text's drawing origin based on its measured
 * width and requested alignment. `posX` is the logical center/baseline X.
 *
 * Alignment behavior:
 *  - "left":   shift left by half the measured width
 *  - "center": no shift
 *  - "right":  shift right by half the measured width
 *
 * bbox - Measured text bounding box (pixels). If absent, returns `posX` unchanged.
 * posX - The logical center/baseline X coordinate (pixels).
 * align - Desired horizontal alignment.
 * returns - X coordinate to use for rendering the text.
 */
export const getTextX = (bbox, posX, align) => {
  if (!bbox || !bbox.width) return posX;
  switch (align) {
    case "left": return posX - bbox.width / 2;
    case "center": return posX;
    case "right": return posX + bbox.width / 2;
    default: return posX;
  }
};

/**
 * Compute the left X coordinate for the inline edit box so that it visually
 * centers around `posX` with a small padding (4px) on the left.
 */
export const getEditBoxX = (bbox, posX) => posX - (bbox?.width || 0) / 2 - 4;

