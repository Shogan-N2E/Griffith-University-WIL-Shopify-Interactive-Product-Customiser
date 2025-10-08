import { useEffect, useState } from "react";

/**
 * Robust BBox with fallback sizing for multi-line text.
 */
export default function useBBox({ textRef, text, font, fontSize, editing }) {
  const [bbox, setBBox] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const t = setTimeout(() => {
      if (!textRef.current) return;

      try {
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
