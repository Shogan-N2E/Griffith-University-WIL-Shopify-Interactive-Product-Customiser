import { useEffect, useMemo, useState } from "react";

/** HSV helpers */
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
function rgbToHex({ r, g, b }) {
  return `#${r.toString(16).padStart(2,"0")}${g.toString(16).padStart(2,"0")}${b.toString(16).padStart(2,"0")}`;
}

export default function ColorPicker({ value = "#000000", onChange, label = "Color" }) {
  const [recent, setRecent] = useState(["#ffffff","#000000","#808080","#0000ff","#00ff00","#ff0000"]);
  const [hex, setHex] = useState(value.replace("#",""));
  const [currentHue, setCurrentHue] = useState(180);
  const [svPos, setSvPos] = useState({ x: 0, y: 100 }); // (%)
  const [huePos, setHuePos] = useState(50);
  const [eyedrop, setEyedrop] = useState(false);

  // update internal when parent value changes
  useEffect(() => {
    setHex(value.replace("#",""));
  }, [value]);

  // Map current hue to color for the big area background
  const hueColor = useMemo(() => {
    const { r, g, b } = hsvToRgb(currentHue, 1, 1);
    return `rgb(${r}, ${g}, ${b})`;
  }, [currentHue]);

  // Apply color helper
  const emit = (hexStr) => {
    onChange && onChange(hexStr);
    setRecent((prev) => {
      const filtered = prev.filter(c => c.toLowerCase() !== hexStr.toLowerCase());
      return [hexStr, ...filtered].slice(0, 8);
    });
  };

  const pickFromSV = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
    const y = Math.min(Math.max((e.clientY - rect.top) / rect.height, 0), 1);
    setSvPos({ x: x * 100, y: y * 100 });
    const { r, g, b } = hsvToRgb(currentHue, x, 1 - y);
    emit(rgbToHex({ r, g, b }));
    setHex(rgbToHex({ r, g, b }).slice(1));
  };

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
      // cancelled
    } finally {
      setEyedrop(false);
    }
  };

  // Initialize indicators to current color
  useEffect(() => {
    // best-effort: keep hue unchanged; place SV using perceived value
    // (you were using a hex→HSV that preserved currentHue)
    // We'll leave hue default and just update hex field.
  }, []);

  return (
    <div>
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
        {/* SV Area */}
        <div
          className="relative w-full h-48 rounded-lg overflow-hidden cursor-crosshair"
          style={{
            background: `linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.1) 20%, rgba(0,0,0,0.5) 60%, rgba(0,0,0,1) 100%), 
                         linear-gradient(to right, rgba(255,255,255,1) 0%, rgba(255,255,255,0) 100%),
                         ${hueColor}`,
          }}
          onClick={pickFromSV}
        >
          <div
            className="absolute w-4 h-4 border-2 border-white rounded-full shadow-lg pointer-events-none"
            style={{ left: `${svPos.x}%`, top: `${svPos.y}%`, transform: "translate(-50%, -50%)" }}
          />
        </div>

        {/* Hue */}
        <div
          className="relative w-full h-6 rounded-full overflow-hidden cursor-pointer"
          style={{
            background:
              "linear-gradient(to right, #ff0000 0%, #ffff00 16.66%, #00ff00 33.33%, #00ffff 50%, #0000ff 66.66%, #ff00ff 83.33%, #ff0000 100%)",
          }}
          onClick={pickHue}
        >
          <div
            className="absolute w-4 h-4 bg-white border-2 border-gray-300 rounded-full shadow-lg pointer-events-none"
            style={{ left: `${huePos}%`, top: "50%", transform: "translate(-50%, -50%)" }}
          />
        </div>

        {/* Preview + Hex + Eyedropper */}
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full border-2 border-gray-200" style={{ backgroundColor: value }} />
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