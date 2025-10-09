/**
 * RotateControl
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Compact rotate control combining a visual slider (–180°..180°) and a
 *  numeric input with stepper chevrons. Designed for text/image rotation.
 *
 * PROPS
 *  - value:    number|string  Current rotation value in degrees. May be a
 *                             transient string ("" or "-") while typing.
 *  - onChange: (number|string) => void
 *                             Callback invoked on any change from slider,
 *                             text input, or nudge buttons.
 *  - label:    string         Optional field label (default: "Rotate").
 *
 * UX/VALIDATION NOTES
 *  - Slider: clamps naturally between -180 and 180.
 *  - Text input: allows transient "", "-" states during typing; on blur,
 *    normalizes to 0. Filters non-numeric input.
 *  - ▲/▼ buttons: nudge the value by ±1° and clamp within [-180, 180].
 *  - The colored bar behind the slider track represents the proportional
 *    fill from -180→+180 (0° is ~50% width).
 */

export default function RotateControl({ value, onChange, label = "Rotate" }) {
  return (
    <div className="grid grid-cols-1 gap-6">
      <div>
        {/* Field label */}
        <label className="block text-xl font-bold text-gray-900 mb-3">{label}</label>

        <div className="flex items-center gap-3">
          {/* --- Slider column ------------------------------------------------ */}
          <div className="flex-1 relative">
            {/* Track background + dynamic fill bar (purely visual) */}
            <div className="w-full h-2 bg-gray-200 rounded-lg relative overflow-hidden">
              <div
                className="h-full rounded-lg"
                /* Map [-180..180] -> [0..100]% for the fill width */
                style={{ width: `${((Number(value) + 180) / 360) * 100}%`, backgroundColor: "#f87171" }}
              />
            </div>

            {/* Actual input range layered over the track */}
            <input
              type="range"
              min="-180"
              max="180"
              value={value}
              onChange={(e) => onChange(parseInt(e.target.value))}
              className="absolute top-0 w-full h-2 rounded-lg appearance-none cursor-pointer slider bg-transparent"
            />

            {/* Thumb/track styling for webkit/moz browsers. Kept inline so the
                component is self-contained and styles are scoped to `.slider`. */}
            <style
              dangerouslySetInnerHTML={{
                __html: `
                .slider::-webkit-slider-thumb{
                  appearance:none;width:20px;height:20px;border-radius:50%;
                  background:#f87171;border:2px solid #fff;box-shadow:0 2px 4px rgba(0,0,0,0.2)
                }
                .slider::-moz-range-thumb{
                  width:20px;height:20px;border-radius:50%;background:#f87171;border:2px solid #fff;
                  box-shadow:0 2px 4px rgba(0,0,0,0.2)
                }
                .slider::-moz-range-track{background:transparent;height:8px;border-radius:4px}
              `,
              }}
            />
          </div>

          {/* --- Numeric input + nudge buttons ------------------------------- */}
          <div className="relative">
            {/* Free-form text input: allows transient states, clamps on commit */}
            <input
              type="text"
              value={value}
              onChange={(e) => {
                const v = e.target.value;
                // Allow typing intermediate states "" or "-" without forcing to 0
                if (v === "" || v === "-") return onChange(v);
                // Reject anything that isn't an optional leading minus + digits
                if (!/^-?\d*$/.test(v)) return;
                // Clamp parsed value to [-180, 180]
                const n = parseInt(v);
                if (!isNaN(n)) onChange(Math.max(-180, Math.min(180, n)));
              }}
              // On leaving the field, normalize empty/just "-" to 0
              onBlur={(e) => {
                if (e.target.value === "" || e.target.value === "-") onChange(0);
              }}
              className="w-20 pl-4 pr-4 py-2.5 border-2 border-black rounded-full focus:outline-none text-center text-lg"
              placeholder="0"
            />

            {/* Inline ▲/▼ steppers to nudge by ±1° with clamping */}
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex flex-col">
              <button
                onClick={() => onChange(Math.min(180, (Number(value) || 0) + 1))}
                className="w-4 h-3 flex items-center justify-center rounded-full text-xs font-bold"
                style={{ color: "#f87171" }}
              >
                ▲
              </button>
              <button
                onClick={() => onChange(Math.max(-180, (Number(value) || 0) - 1))}
                className="w-4 h-3 flex items-center justify-center rounded-full text-xs font-bold"
                style={{ color: "#f87171" }}
              >
                ▼
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
