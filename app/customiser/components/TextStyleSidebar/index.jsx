import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import "./fonts-loader"; // loads all @fontsource packages once

import FontSelector from "./parts/FontSelector";
import StyleToggles from "./parts/StyleToggles";
import AlignmentToggles from "./parts/AlignmentToggles";
import ColorPicker from "./parts/ColorPicker";
import RotateControl from "./parts/RotateControl";
import CurvedTextControls from "./parts/CurvedTextControls";

export default function TextStyleSidebar({ selectedText, onChangeTextStyle, onGoBack }) {
  // ——— Local UI states mirrored from selectedText ———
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

  // Mirror incoming selection to local controls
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

    // normalize rotation to [-180, 180]
    const a = Number(selectedText.rotation) || 0;
    const norm = ((a + 180) % 360 + 360) % 360 - 180;
    setRotateAngle(norm);
  }, [selectedText]);

  // ——— Handlers that update local state + call onChangeTextStyle ———
  const apply = (patch) => onChangeTextStyle && onChangeTextStyle(patch);

  const handleFontChange = (font) => { setSelectedFont(font); apply({ font }); };
  const handleFontSize = (size) => { setFontSize(size); apply({ fontSize: size }); };

  const handleBold = () => { const v = !isBold; setIsBold(v); apply({ isBold: v }); };
  const handleItalic = () => { const v = !isItalic; setIsItalic(v); apply({ isItalic: v }); };
  const handleStrike = () => { const v = !isStrikethrough; setIsStrikethrough(v); apply({ isStrikethrough: v }); };
  const handleUnderline = () => { const v = !isUnderline; setIsUnderline(v); apply({ isUnderline: v }); };

  const handleAlign = (align) => { setSelectedAlignment(align); apply({ textAlign: align }); };

  const handleRotate = (angle) => { setRotateAngle(angle); apply({ rotation: angle }); };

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

  return (
    <div className="text-style-sidebar w-full h-full bg-white flex flex-col">
      {/* Header */}
      <div className="px-6 pt-6 pb-3">
        <div className="flex items-center justify-center mb-2 relative">
          <ArrowLeft className="w-8 h-8 text-gray-700 cursor-pointer absolute left-0" onClick={onGoBack} />
          <h1 className="text-4xl font-black text-gray-900 border-b-2 border-black pb-1">Text Style</h1>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 px-6 pb-6 overflow-y-auto space-y-12">
        {/* Font + Styles + Alignment */}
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

        {/* Color */}
        <ColorPicker
          value={selectedColor}
          onChange={handleColor}
          label="TextColor"
        />

        {/* Rotate */}
        <RotateControl
          value={rotateAngle}
          onChange={handleRotate}
          label="Rotate"
        />

        {/* Curved Text */}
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
