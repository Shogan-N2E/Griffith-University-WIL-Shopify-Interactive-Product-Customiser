export default function RotateControl({ value, onChange, label = "Rotate" }) {
  return (
    <div className="grid grid-cols-1 gap-6">
      <div>
        <label className="block text-xl font-bold text-gray-900 mb-3">{label}</label>
        <div className="flex items-center gap-3">
          {/* Slider */}
          <div className="flex-1 relative">
            <div className="w-full h-2 bg-gray-200 rounded-lg relative overflow-hidden">
              <div
                className="h-full rounded-lg"
                style={{ width: `${((Number(value) + 180) / 360) * 100}%`, backgroundColor: "#f87171" }}
              />
            </div>
            <input
              type="range"
              min="-180"
              max="180"
              value={value}
              onChange={(e) => onChange(parseInt(e.target.value))}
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

          {/* Input */}
          <div className="relative">
            <input
              type="text"
              value={value}
              onChange={(e) => {
                const v = e.target.value;
                if (v === "" || v === "-") return onChange(v);
                if (!/^-?\d*$/.test(v)) return;
                const n = parseInt(v);
                if (!isNaN(n)) onChange(Math.max(-180, Math.min(180, n)));
              }}
              onBlur={(e) => { if (e.target.value === "" || e.target.value === "-") onChange(0); }}
              className="w-20 pl-4 pr-4 py-2.5 border-2 border-black rounded-full focus:outline-none text-center text-lg"
              placeholder="0"
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex flex-col">
              <button onClick={() => onChange(Math.min(180, (Number(value)||0) + 1))} className="w-4 h-3 flex items-center justify-center rounded-full text-xs font-bold" style={{ color: "#f87171" }}>▲</button>
              <button onClick={() => onChange(Math.max(-180, (Number(value)||0) - 1))} className="w-4 h-3 flex items-center justify-center rounded-full text-xs font-bold" style={{ color: "#f87171" }}>▼</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
