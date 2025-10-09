/**
 * useBBox.js
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Measure the rendered bounding box (width/height) of an SVG text node.
 *  Prefers native SVG <text>.getBBox() for accuracy, and falls back to a
 *  canvas-based approximation when getBBox is unavailable.
 *
 * INPUT
 *  - textRef:   React ref to the target SVG <text> node (or compatible node).
 *  - text:      The current text content (string).
 *  - font:      Font family name used for measuring (string).
 *  - fontSize:  Font size in pixels (number).
 *  - editing:   Boolean flag; when true, measurements are deferred slightly to
 *               avoid jitter while content is being edited.
 *
 * OUTPUT
 *  - { width, height }: live bounding box of the text element in pixels.
 *
 */

import { useEffect, useState } from "react";

/**
 * Robust BBox with fallback sizing for multi-line text.
 */
export default function useBBox({ textRef, text, font, fontSize, editing }) {
    // Local measured bounding box state (defaults to zeroes).
  const [bbox, setBBox] = useState({ width: 0, height: 0 });

  // Perform the measurement.
  useEffect(() => {
    const t = setTimeout(() => {
      if (!textRef.current) return;

      try {
        //Try SVG <text>.getBBox() for precise geometry.
        const box = textRef.current.getBBox();
        setBBox({ width: box.width, height: box.height });
      } catch {
        // Fallback approximations
        const lines = String(text ?? "").split("\n");
        const lineSpacing = 1.2;
        const widthMultiplier = 0.7;

        const longest = lines.reduce(
          (m, l) => (l.length > m.length ? l : m),
          ""
        );
        const w = Math.max(longest.length * (fontSize * widthMultiplier), fontSize * 2);
        const h = Math.max(lines.length * (fontSize * lineSpacing), fontSize);

        setBBox({ width: w, height: h });
      }
    }, 10);

    return () => clearTimeout(t);
  }, [text, font, fontSize, editing, textRef]);

  return bbox;
}
