/**
 * CurvedTextControls.jsx
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  UI controls for enabling and configuring curved text. When enabled, the
 *  user can pick a curve "type" (Arch Up / Arch Down / Circle) and adjust the
 *  curvature intensity with a slider.
 *
 * PROPS
 *  - enabled: boolean
 *      Whether curved text is currently active for the selected text item.
 *  - curveType: "Arch Up" | "Arch Down" | "Circle" | null
 *      Current curve preset selection. May be null when first enabling.
 *  - intensity: number (-100..100 recommended)
 *      Current curvature intensity; the semantic scale is defined by the
 *      parent text rendering logic.
 *  - onToggle: () => void
 *      Called when the ON/OFF switch is clicked to enable/disable curved text.
 *  - onChangeType: (type: string, defaultIntensity: number) => void
 *      Called when a curve preset pill is clicked. This component passes a
 *      suggested default intensity per preset, but the parent owns the value.
 *  - onChangeIntensity: (value: number) => void
 *      Called when the slider is moved; value is the numeric intensity.
 *
 * BEHAVIOUR
 *  - The switch only toggles `enabled`; it does not change the current type
 *    or intensity directly (that logic is owned by the parent).
 *  - Clicking a preset pill invokes onChangeType with a recommended default
 *    intensity that matches the preset's expected direction.
 *  - The filled bar below the slider is a visual indicator only; the <input
 *    type="range"> provides the actual value (and emits via onChange).
 *
 * RENDERING NOTES
 *  - Styling uses Tailwind classes; the active preset pill is highlighted with
 *    the brand accent colour (#f87171).
 *  - The slider thumb styles are injected via a small inline <style> block to
 *    keep the component self-contained.
 */

export default function CurvedTextControls({
  enabled, curveType, intensity,
  onToggle, onChangeType, onChangeIntensity
}) {
  /**
   * Small internal button component for the curve preset “pills”.
   * - Highlights when `active` is true.
   * - Forwards click events to parent.
   */
  const Pill = ({ active, children, onClick, style }) => (
    <button
      className={`flex-1 py-2.5 px-4 text-base font-medium rounded-full transition-all duration-200 ${
        active ? "text-white transform scale-105" : "hover:bg-gray-100 hover:scale-105 hover:shadow-sm"
      }`}
      style={active ? { backgroundColor: "#f87171", ...style } : style}
      onClick={onClick}
    >
      {children}
    </button>
  );

  return (
    <div>
      {/* Header row: title + ON/OFF switch */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-bold text-gray-900">Curved Text</h3>

        {/* Simple visual toggle; parent handles the actual state via onToggle */}
        <div
          className={enabled ? "w-12 h-6 rounded-full cursor-pointer transition-colors" : "w-12 h-6 rounded-full cursor-pointer transition-colors bg-gray-300"}
          style={enabled ? { backgroundColor: "#f87171" } : {}}
          onClick={onToggle}
        >
          {/* Thumb translates to the right when enabled */}
          <div className={enabled ? "w-5 h-5 bg-white rounded-full shadow transform transition-transform translate-x-6 mt-0.5" : "w-5 h-5 bg-white rounded-full shadow transform transition-transform translate-x-0.5 mt-0.5"} />
        </div>
      </div>

      {/* Presets + intensity controls only render when enabled */}
      {enabled && (
        <div>
          {/* Curve preset pills; each passes a suggested default intensity */}
          <div className="flex border-2 border-black rounded-full p-1.5 mb-6">
            <Pill
              active={curveType === "Arch Up"}
              onClick={() => onChangeType("Arch Up", -30)}
            >Arch Up</Pill>
            <div className="w-px bg-gray-300 mx-1" />
            <Pill
              active={curveType === "Arch Down"}
              onClick={() => onChangeType("Arch Down", 30)}
            >Arch Down</Pill>
            <div className="w-px bg-gray-300 mx-1" />
            <Pill
              active={curveType === "Circle"}
              onClick={() => onChangeType("Circle", 100)}
            >Circle</Pill>
          </div>

          {/* Intensity slider with a filled progress bar underneath */}
          <div className="relative">
            {/* Visual filled track reflecting current intensity */}
            <div className="w-full h-2 bg-gray-200 rounded-lg relative overflow-hidden">
              <div
                className="h-full rounded-lg"
                style={{ width: `${((intensity + 100) / 200) * 100}%`, backgroundColor: "#f87171" }}
              />
            </div>

            {/* Actual input range; emits numeric intensity to parent */}
            <input
              type="range"
              min="-100"
              max="100"
              value={intensity}
              onChange={(e) => onChangeIntensity(parseInt(e.target.value))}
              className="absolute top-0 w-full h-2 rounded-lg appearance-none cursor-pointer slider bg-transparent"
            />

            {/* Inline thumb/track styling to keep component self-contained */}
            <style dangerouslySetInnerHTML={{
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
              `
            }} />
          </div>
        </div>
      )}
    </div>
  );
}
