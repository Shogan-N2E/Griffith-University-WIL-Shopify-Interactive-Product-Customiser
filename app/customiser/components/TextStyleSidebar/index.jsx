/**
 * TextStyleSidebar/index.jsx
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Right-hand panel for editing the style of the currently selected text layer.
 *  Mirrors values from `selectedText` into local UI state, and pushes changes
 *  back upstream via `onChangeTextStyle` as the user interacts with controls.
 *
 * PROPS
 *  - selectedText:      The active text item object (shape from canvas state).
 *  - onChangeTextStyle: (patch: Partial<TextItem>) => void
 *      Callback invoked on every control interaction. Receives a partial
 *      "style patch" to merge into the selected text item (parent is
 *      responsible for updating state and re-rendering the canvas).
 *  - onGoBack:          () => void
 *      Triggered by the back arrow to exit the style sidebar.
 *
 * BEHAVIOR
 *  - On mount/whenever `selectedText` changes, local state is synchronised to
 *    reflect the current selection (useEffect below).
 *  - All "handle*" functions both update the local control state AND call
 *    `onChangeTextStyle` so the canvas updates immediately.
 *  - Rotation is normalised to the range [-180, 180] for stable UI behavior.
 *
 * SIDE EFFECTS
 *  - `./fonts-loader` is imported for its side-effect of registering font
 *    faces (via @fontsource packages) before any font selection occurs.
 */

import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import "./fonts-loader"; // loads all @fontsource packages once

// Sub-controls composing the sidebar UI
import FontSelector from "./parts/FontSelector";
import StyleToggles from "./parts/StyleToggles";
import AlignmentToggles from "./parts/AlignmentToggles";
import ColorPicker from "./parts/ColorPicker";
import RotateControl from "./parts/RotateControl";
import CurvedTextControls from "./parts/CurvedTextControls";

export default function TextStyleSidebar({ selectedText, onChangeTextStyle, onGoBack }) {
  // ── Local UI state (mirrors selectedText) ──────────────────────────────────
  const [selectedFont, setSelectedFont] = useState("Comic Neue");
  const [fontSize, setFontSize] = useState(18);
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isStrikethrough, setIsStrikethrough] = useState(false);
  const [isUnderline, setIsUnderline] = useState(false);
  const [selectedAlignment, setSelectedAlignment] = useState("left");
  const [rotateAngle, setRotateAngle] = useState(0);
  const [isCurvedTextEnabled, setIsCurvedTextEnabled] = useState(false);
  const [curveIntensity, setCurveIntensity] = useState(0);
  const [selectedCurveType, setSelectedCurveType] = useState(null);
  const [selectedColor, setSelectedColor] = useState("#000000");

  /**
   * Mirror incoming selection to local control state whenever `selectedText`
   * changes. This keeps the sidebar in sync when the user switches layers.
   * Rotation is normalised into [-180, 180] for a consistent control range.
   */
  useEffect(() => {
    if (!selectedText) return;
    setIsBold(!!selectedText.isBold);
    setIsItalic(!!selectedText.isItalic);
    setIsStrikethrough(!!selectedText.isStrikethrough);
    setIsUnderline(!!selectedText.isUnderline);
    setSelectedFont(selectedText.font || "Comic Neue");
    setFontSize(selectedText.fontSize || 18);
    setSelectedAlignment(selectedText.textAlign || "left");
    setSelectedColor(selectedText.color || "#000000");
    setIsCurvedTextEnabled(!!selectedText.isCurved);
    setCurveIntensity(selectedText.curveIntensity ?? 0);
    setSelectedCurveType(selectedText.curveType ?? null);

    // normalise rotation to [-180, 180]
    const a = Number(selectedText.rotation) || 0;
    const norm = ((a + 180) % 360 + 360) % 360 - 180;
    setRotateAngle(norm);
  }, [selectedText]);

  // ── Helper to emit a style patch upstream ──────────────────────────────────
  const apply = (patch) => onChangeTextStyle && onChangeTextStyle(patch);

  // ── Event handlers: update local state + emit patch ────────────────────────
  const handleFontChange = (font) => { setSelectedFont(font); apply({ font }); };
  const handleFontSize = (size) => { setFontSize(size); apply({ fontSize: size }); };

  const handleBold = () => { const v = !isBold; setIsBold(v); apply({ isBold: v }); };
  const handleItalic = () => { const v = !isItalic; setIsItalic(v); apply({ isItalic: v }); };
  const handleStrike = () => { const v = !isStrikethrough; setIsStrikethrough(v); apply({ isStrikethrough: v }); };
  const handleUnderline = () => { const v = !isUnderline; setIsUnderline(v); apply({ isUnderline: v }); };

  const handleAlign = (align) => { setSelectedAlignment(align); apply({ textAlign: align }); };

  const handleRotate = (angle) => { setRotateAngle(angle); apply({ rotation: angle }); };

  /**
   * Toggle curved text. When turning ON, clear the current curve type (the UI
   * starts with no pill selected until the user picks one). Intensity is
   * preserved and passed in the patch.
   */
  const handleCurveToggle = () => {
    const next = !isCurvedTextEnabled;
    setIsCurvedTextEnabled(next);
    // if turning ON, clear pill selection as in your original
    const nextCurveType = next ? null : selectedCurveType;
    if (next) setSelectedCurveType(null);
    apply({ isCurved: next, curveType: nextCurveType, curveIntensity });
  };

  const handleCurveType = (type, intensity) => {
    setSelectedCurveType(type);
    setCurveIntensity(intensity);
    apply({ curveType: type, curveIntensity: intensity });
  };

  const handleCurveIntensity = (v) => { setCurveIntensity(v); apply({ curveIntensity: v }); };

  const handleColor = (hex) => { setSelectedColor(hex); apply({ color: hex }); };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="text-style-sidebar w-full h-full bg-white flex flex-col">
      {/* Header with Back control + title */}
      <div className="px-6 pt-6 pb-3">
        <div className="flex items-center justify-center mb-2 relative">
          <ArrowLeft className="w-8 h-8 text-gray-700 cursor-pointer absolute left-0" onClick={onGoBack} />
          <h1 className="text-4xl font-black text-gray-900 border-b-2 border-black pb-1">Text Style</h1>
        </div>
      </div>

      {/* Content sections */}
      <div className="flex-1 px-6 pb-6 overflow-y-auto space-y-12">
        {/* Font family + size, then style + alignment toggles */}
        <div className="space-y-6">
          <FontSelector
            selectedFont={selectedFont}
            fontSize={fontSize}
            onChangeFont={handleFontChange}
            onChangeFontSize={handleFontSize}
          />

          <div className="flex gap-6">
            <StyleToggles
              isBold={isBold}
              isItalic={isItalic}
              isUnderline={isUnderline}
              isStrikethrough={isStrikethrough}
              onBold={handleBold}
              onItalic={handleItalic}
              onUnderline={handleUnderline}
              onStrikethrough={handleStrike}
            />
            <AlignmentToggles
              value={selectedAlignment}
              onChange={handleAlign}
            />
          </div>
        </div>

        {/* Color picker */}
        <ColorPicker
          value={selectedColor}
          onChange={handleColor}
          label="TextColor"
        />

        {/* Rotation control */}
        <RotateControl
          value={rotateAngle}
          onChange={handleRotate}
          label="Rotate"
        />

        {/* Curved text controls */}
        <CurvedTextControls
          enabled={isCurvedTextEnabled}
          curveType={selectedCurveType}
          intensity={curveIntensity}
          onToggle={handleCurveToggle}
          onChangeType={handleCurveType}
          onChangeIntensity={handleCurveIntensity}
        />
      </div>
    </div>
  );
}
