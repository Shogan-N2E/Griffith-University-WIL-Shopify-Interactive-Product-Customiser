/**
 * FontSelector.jsx
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Dropdown + numeric input to choose a typeface and font size for the
 *  currently selected text layer.
 *
 * PROPS
 *  - selectedFont: string
 *      Current font family name (e.g. "Comic Neue").
 *  - fontSize: number
 *      Current font size in px.
 *  - onChangeFont: (fontName: string) => void
 *      Invoked when the user picks a new font in the dropdown.
 *  - onChangeFontSize: (size: number) => void
 *      Invoked when the user types or nudges the size control.
 *
 * BEHAVIOUR
 *  - The dropdown opens/closes locally (internal `open` state).
 *  - Clicking a font closes the dropdown and emits `onChangeFont`.
 *  - Font size can be edited via number input, or nudged with ▲ / ▼ buttons.
 *
 * ACCESSIBILITY & UX NOTES
 *  - The selected face is previewed inline by applying `fontFamily` to its row.
 *  - Outside-click closes the dropdown (document mousedown listener).
 *  - The component is controlled externally for value changes (font & size);
 *    it does not keep its own copies of these values.
 */

import { useEffect, useRef, useState } from "react";

/** Fixed catalog of available font families shown in the dropdown. */
const fontOptions = [
  { name: "Comic Neue", value: "Comic Neue" },
  { name: "Roboto", value: "Roboto" },
  { name: "Open Sans", value: "Open Sans" },
  { name: "Inter", value: "Inter" },
  { name: "Poppins", value: "Poppins" },
  { name: "Playfair Display", value: "Playfair Display" },
  { name: "Montserrat", value: "Montserrat" },
  { name: "Lato", value: "Lato" },
  { name: "Nunito", value: "Nunito" },
  { name: "Source Sans Pro", value: "Source Sans Pro" },
  { name: "Oswald", value: "Oswald" },
  { name: "Raleway", value: "Raleway" },
  { name: "Ubuntu", value: "Ubuntu" },
  { name: "Fira Sans", value: "Fira Sans" },
  { name: "Merriweather", value: "Merriweather" },
  { name: "PT Sans", value: "PT Sans" },
  { name: "Work Sans", value: "Work Sans" },
  { name: "Dosis", value: "Dosis" },
  { name: "Oxygen", value: "Oxygen" },
  { name: "Karla", value: "Karla" },
  { name: "Crimson Text", value: "Crimson Text" },
  { name: "Abril Fatface", value: "Abril Fatface" },
  { name: "Dancing Script", value: "Dancing Script" },
  { name: "Pacifico", value: "Pacifico" },
  { name: "Lobster", value: "Lobster" },
  { name: "Righteous", value: "Righteous" },
  { name: "Archivo", value: "Archivo" },
  { name: "Cabin", value: "Cabin" },
  { name: "Quicksand", value: "Quicksand" },
  { name: "Rubik", value: "Rubik" },
  { name: "Hind", value: "Hind" },
  { name: "Libre Baskerville", value: "Libre Baskerville" },
  { name: "EB Garamond", value: "EB Garamond" },
  { name: "Arial", value: "Arial" },
  { name: "Helvetica", value: "Helvetica" },
  { name: "Times New Roman", value: "Times New Roman" },
  { name: "Georgia", value: "Georgia" },
];

export default function FontSelector({ selectedFont, fontSize, onChangeFont, onChangeFontSize }) {
  /** Local open/closed state for the dropdown popover. */
  const [open, setOpen] = useState(false);

  /** Ref root used to detect outside clicks to close the dropdown. */
  const dropdownRef = useRef(null);

  // Close the dropdown when clicking anywhere outside this component.
  useEffect(() => {
    function onDown(e) {
      if (open && dropdownRef.current && !dropdownRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  return (
    <div>
      <label className="block text-xl font-bold text-gray-900 mb-3">Font</label>

      <div className="flex gap-6">
        {/* Font family dropdown (button + popover list) */}
        <div className="flex-1 relative" ref={dropdownRef}>
          <button
            onClick={() => setOpen(!open)}
            className="w-full px-4 py-2.5 border-2 border-black rounded-full focus:outline-none bg-white text-lg font-medium transition-all duration-200 hover:shadow-md text-left flex items-center justify-between"
          >
            {/* Show currently selected family with its own font for preview */}
            <span style={{ fontFamily: selectedFont }}>{selectedFont}</span>
            <span className="text-sm" style={{ color: "#f87171" }}>{open ? "▲" : "▼"}</span>
          </button>

          {/* Popover list of font options (scrollable) */}
          {open && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white border-2 border-black rounded-2xl shadow-lg z-10 overflow-hidden">
              <div className="overflow-y-auto" style={{ maxHeight: 312 }}>
                {fontOptions.map((font) => (
                  <button
                    key={font.value}
                    onClick={() => { onChangeFont(font.value); setOpen(false); }}
                    className={`w-full px-4 py-3 text-left text-lg font-medium transition-all duration-200 hover:bg-gray-100 border-b border-gray-100 last:border-b-0 ${
                      selectedFont === font.value ? "text-white" : "text-gray-900"
                    }`}
                    style={{
                      backgroundColor: selectedFont === font.value ? "#f87171" : "transparent",
                      fontFamily: font.value, // inline preview
                    }}
                    // Temporary hover effect so non-selected rows preview the accent
                    onMouseEnter={(e) => {
                      if (selectedFont !== font.value) {
                        e.currentTarget.style.backgroundColor = "#f87171";
                        e.currentTarget.style.color = "white";
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (selectedFont !== font.value) {
                        e.currentTarget.style.backgroundColor = "transparent";
                        e.currentTarget.style.color = "#1f2937";
                      }
                    }}
                  >
                    {font.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Font size input with small ▲/▼ nudge controls */}
        <div className="relative">
          <input
            type="number"
            value={fontSize}
            onChange={(e) => onChangeFontSize(parseInt(e.target.value) || 1)}
            className="w-20 pl-4 pr-4 py-2.5 border-2 border-black rounded-full focus:outline-none text-center text-lg [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex flex-col">
            <button
              onClick={() => onChangeFontSize(fontSize + 1)}
              className="w-4 h-3 flex items-center justify-center rounded-full text-xs font-bold"
              style={{ color: "#f87171" }}
              aria-label="Increase font size"
            >
              ▲
            </button>
            <button
              onClick={() => onChangeFontSize(Math.max(1, fontSize - 1))}
              className="w-4 h-3 flex items-center justify-center rounded-full text-xs font-bold"
              style={{ color: "#f87171" }}
              aria-label="Decrease font size"
            >
              ▼
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
