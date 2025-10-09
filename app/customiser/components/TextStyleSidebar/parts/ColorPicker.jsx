/**
 * ColorPicker.jsx
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Color picker for text color (or any hex color field).
 *  Supports:
 *    - SV (saturation/value) square tied to the current hue
 *    - Hue slider
 *    - Recent swatches
 *    - Hex input (#RRGGBB / #RGB)
 *    - Optional native EyeDropper (Chrome/Edge)
 *
 * PROPS
 *  - value:    string (default "#000000")
 *              Current color in hex (#RRGGBB or #RGB). Mirrors into local UI.
 *  - onChange: (hex: string) => void
 *              Called whenever the user picks a new color from SV/Hue, clicks
 *              a swatch, types valid hex and commits, or uses the eyedropper.
 *  - label:    string (default "Color")
 *              Section heading shown above the control.
 *
 * BEHAVIOUR & STATE
 *  - Maintains local indicators for hue position, SV cursor, and hex text box.
 *  - `recent` list keeps up to 8 most-recent hex codes, newest first.
 *  - Emits changes via `onChange` and updates `recent` on every valid pick.
 *  - On external `value` change, only the hex input is mirrored; hue/SV
 *    positions are not back-calculated (best-effort comment retained).
 *
 * ACCESSIBILITY
 *  - Swatches are buttons with visible labels via title attribute.
 *  - Hue/SV controls are mouse-driven; consider adding keyboard support if
 *    required (out-of-scope for this minimal picker).
 *
 * NOTES
 *  - EyeDropper API requires Chromium-based browsers (Chrome 95+, Edge 95+).
 *    The control gracefully alerts when unsupported.
 *  - HSV<->RGB helpers are intentionally local and minimal.
 */

import { useEffect, useMemo, useState } from "react";

/** HSV helpers ---------------------------------------------------------------*/
/**
 * Convert HSV (h in [0..360), s,v in [0..1]) to RGB {r,g,b} in [0..255].
 * This is used for sampling the SV square (given currentHue) and hue updates.
 */
function hsvToRgb(h, s, v) {
  const c = v * s;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const m = v - c;
  let r, g, b;
  if (h >= 0 && h < 60) { r = c; g = x; b = 0; }
  else if (h < 120) { r = x; g = c; b = 0; }
  else if (h < 180) { r = 0; g = c; b = x; }
  else if (h < 240) { r = 0; g = x; b = c; }
  else if (h < 300) { r = x; g = 0; b = c; }
  else { r = c; g = 0; b = x; }
  r = Math.round((r + m) * 255);
  g = Math.round((g + m) * 255);
  b = Math.round((b + m) * 255);
  return { r, g, b };
}

/**
 * Convert RGB {r,g,b} in [0..255] to hex "#rrggbb".
 */
function rgbToHex({ r, g, b }) {
  return `#${r.toString(16).padStart(2,"0")}${g.toString(16).padStart(2,"0")}${b.toString(16).padStart(2,"0")}`;
}

export default function ColorPicker({ value = "#000000", onChange, label = "Color" }) {
  // Recent swatches (most recent first)
  const [recent, setRecent] = useState(["#ffffff","#000000","#808080","#0000ff","#00ff00","#ff0000"]);
  // Hex text box (without the leading '#'); mirrors `value`
  const [hex, setHex] = useState(value.replace("#",""));
  // Hue angle in degrees (0..360)
  const [currentHue, setCurrentHue] = useState(180);
  // SV square cursor position in percentages (0..100)
  const [svPos, setSvPos] = useState({ x: 0, y: 100 });
  // Hue slider cursor position in percentage (0..100)
  const [huePos, setHuePos] = useState(50);
  // Eyedropper visual state (active/inactive)
  const [eyedrop, setEyedrop] = useState(false);

  // Keep local hex input in sync with `value` from parent
  useEffect(() => {
    setHex(value.replace("#",""));
  }, [value]);

  // Background color of the SV area based on current hue (full S and V)
  const hueColor = useMemo(() => {
    const { r, g, b } = hsvToRgb(currentHue, 1, 1);
    return `rgb(${r}, ${g}, ${b})`;
  }, [currentHue]);

  /**
   * Emit a new hex color to parent and push into recent list (de-duplicated).
   */
  const emit = (hexStr) => {
    onChange && onChange(hexStr);
    setRecent((prev) => {
      const filtered = prev.filter(c => c.toLowerCase() !== hexStr.toLowerCase());
      return [hexStr, ...filtered].slice(0, 8);
    });
  };

  /**
   * Mouse click handler for the SV square:
   *  - Computes normalized x (saturation) and y (value) from click position.
   *  - Updates cursor and emits the resulting hex for the current hue.
   */
  const pickFromSV = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
    const y = Math.min(Math.max((e.clientY - rect.top) / rect.height, 0), 1);
    setSvPos({ x: x * 100, y: y * 100 });
    const { r, g, b } = hsvToRgb(currentHue, x, 1 - y);
    emit(rgbToHex({ r, g, b }));
    setHex(rgbToHex({ r, g, b }).slice(1));
  };

  /**
   * Mouse click handler for the hue slider:
   *  - Maps x to [0..360) degrees.
   *  - Recomputes the final color using the existing SV cursor.
   */
  const pickHue = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
    const h = x * 360;
    setHuePos(x * 100);
    setCurrentHue(h);
    const s = svPos.x / 100;
    const v = 1 - svPos.y / 100;
    const { r, g, b } = hsvToRgb(h, s, v);
    emit(rgbToHex({ r, g, b }));
    setHex(rgbToHex({ r, g, b }).slice(1));
  };

  /**
   * Attempt to use the native EyeDropper API if available.
   *  - Shows an alert if unsupported.
   *  - On success, emits `res.sRGBHex` to parent and updates recents.
   */
  const tryEyeDropper = async () => {
    if (!("EyeDropper" in window)) {
      alert("This browser does not support the eye dropper feature. Please use Chrome 95+ or Edge 95+.");
      return;
    }
    try {
      setEyedrop(true);
      const eye = new window.EyeDropper();
      const res = await eye.open();
      if (res?.sRGBHex) emit(res.sRGBHex);
    } catch (_) {
      // user canceled or API error — silently ignore
    } finally {
      setEyedrop(false);
    }
  };

  // Initial indicator setup (left as best-effort; see note above)
  useEffect(() => {
    // Keeping hue/SV positions from external hex is intentionally omitted
    // for simplicity; hex field is the single source mirrored from parent.
  }, []);

  return (
    <div>
      {/* Header + recent swatches */}
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-xl font-bold text-gray-900">{label}</h3>
        <div className="flex gap-2">
          {recent.map((c) => (
            <button
              key={c}
              className="w-8 h-8 rounded-full border-2 border-gray-200 hover:border-gray-400 transition-colors"
              style={{ backgroundColor: c }}
              onClick={() => emit(c)}
              title={c}
            />
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {/* SV Area: saturation (left→right), value/brightness (top→bottom) */}
        <div
          className="relative w-full h-48 rounded-lg overflow-hidden cursor-crosshair"
          style={{
            background: `linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.1) 20%, rgba(0,0,0,0.5) 60%, rgba(0,0,0,1) 100%), 
                         linear-gradient(to right, rgba(255,255,255,1) 0%, rgba(255,255,255,0) 100%),
                         ${hueColor}`,
          }}
          onClick={pickFromSV}
        >
          {/* SV cursor indicator */}
          <div
            className="absolute w-4 h-4 border-2 border-white rounded-full shadow-lg pointer-events-none"
            style={{ left: `${svPos.x}%`, top: `${svPos.y}%`, transform: "translate(-50%, -50%)" }}
          />
        </div>

        {/* Hue slider (0..360) with a handle indicating currentHue */}
        <div
          className="relative w-full h-6 rounded-full overflow-hidden cursor-pointer"
          style={{
            background:
              "linear-gradient(to right, #ff0000 0%, #ffff00 16.66%, #00ff00 33.33%, #00ffff 50%, #0000ff 66.66%, #ff00ff 83.33%, #ff0000 100%)",
          }}
          onClick={pickHue}
        >
          {/* Hue handle */}
          <div
            className="absolute w-4 h-4 bg-white border-2 border-gray-300 rounded-full shadow-lg pointer-events-none"
            style={{ left: `${huePos}%`, top: "50%", transform: "translate(-50%, -50%)" }}
          />
        </div>

        {/* Current color preview + hex input + eyedropper trigger */}
        <div className="flex items-center gap-3">
          {/* Live preview swatch reflecting `value` from parent */}
          <div className="w-12 h-12 rounded-full border-2 border-gray-200" style={{ backgroundColor: value }} />

          {/* Hex input (accepts 3 or 6 hex digits; commit on Enter/Blur) */}
          <div className="flex items-center flex-1 border-2 border-black rounded-full px-4 py-2.5">
            <span className="text-gray-500 font-mono text-lg mr-2">#</span>
            <input
              type="text"
              value={hex}
              onChange={(e) => setHex(e.target.value.replace(/[^0-9a-fA-F]/g, "").slice(0, 6))}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                if (hex.length === 6) emit(`#${hex}`);
                if (hex.length === 3) {
                  const expanded = hex.split("").map((ch) => ch + ch).join("");
                  setHex(expanded);
                  emit(`#${expanded}`);
                }
                e.currentTarget.blur();
              }}
              onBlur={() => {
                if (hex.length === 6) emit(`#${hex}`);
                else if (hex.length === 3) {
                  const expanded = hex.split("").map((ch) => ch + ch).join("");
                  setHex(expanded);
                  emit(`#${expanded}`);
                }
              }}
              className="flex-1 text-lg font-mono bg-transparent border-none focus:outline-none"
              placeholder="60bfbf"
              maxLength={6}
            />
          </div>

          {/* Eyedropper (native API) */}
          <div
            className={`px-4 py-3.5 border-2 rounded-full flex items-center justify-center bg-white hover:bg-gray-50 cursor-pointer ${
              eyedrop ? "bg-blue-100 border-blue-500" : "border-black"
            }`}
            onClick={tryEyeDropper}
            title="Colour Picker"
          >
            <svg className={`w-5 h-5 ${eyedrop ? "text-blue-600" : "text-gray-700"}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
