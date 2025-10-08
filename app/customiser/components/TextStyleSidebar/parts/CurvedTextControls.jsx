export default function CurvedTextControls({
  enabled, curveType, intensity,
  onToggle, onChangeType, onChangeIntensity
}) {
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
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-bold text-gray-900">Curved Text</h3>
        <div
          className={enabled ? "w-12 h-6 rounded-full cursor-pointer transition-colors" : "w-12 h-6 rounded-full cursor-pointer transition-colors bg-gray-300"}
          style={enabled ? { backgroundColor: "#f87171" } : {}}
          onClick={onToggle}
        >
          <div className={enabled ? "w-5 h-5 bg-white rounded-full shadow transform transition-transform translate-x-6 mt-0.5" : "w-5 h-5 bg-white rounded-full shadow transform transition-transform translate-x-0.5 mt-0.5"} />
        </div>
      </div>

      {enabled && (
        <div>
          {/* Type */}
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

          {/* Intensity */}
          <div className="relative">
            <div className="w-full h-2 bg-gray-200 rounded-lg relative overflow-hidden">
              <div
                className="h-full rounded-lg"
                style={{ width: `${((intensity + 100) / 200) * 100}%`, backgroundColor: "#f87171" }}
              />
            </div>
            <input
              type="range"
              min="-100"
              max="100"
              value={intensity}
              onChange={(e) => onChangeIntensity(parseInt(e.target.value))}
              className="absolute top-0 w-full h-2 rounded-lg appearance-none cursor-pointer slider bg-transparent"
            />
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
