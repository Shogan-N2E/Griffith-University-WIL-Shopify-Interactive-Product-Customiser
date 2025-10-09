/**
 * StyleToggles.jsx
 * -----------------------------------------------------------------------------
 * PURPOSE
 *  Compact group of toggle buttons for common text styles:
 *  Bold, Italic, Strikethrough, and Underline.
 *
 * RESPONSIBILITIES
 *  - Render four icon buttons with visual "active" state.
 *  - Call the corresponding handler when a button is clicked.
 *
 * PROPS
 *  - isBold, isItalic, isUnderline, isStrikethrough : boolean
 *      Controlled flags indicating whether each style is currently active.
 *  - onBold, onItalic, onUnderline, onStrikethrough : () => void
 *      Click handlers to toggle the associated style in the parent.
 *
 * UX NOTES
 *  - Active state is indicated with a colored background and slight scale-up.
 *  - Inactive buttons get hover feedback (bg + scale + shadow).
 *  - Vertical dividers visually separate the controls.
 */

import { Bold, Italic, Strikethrough, Underline } from "lucide-react";

export default function StyleToggles({
  isBold, isItalic, isUnderline, isStrikethrough,
  onBold, onItalic, onUnderline, onStrikethrough
}) {
  /**
   * Btn
   * Small internal button component that:
   *  - Applies "active" styling when the corresponding style is on.
   *  - Forwards clicks to the passed onClick handler.
   *  - Renders the provided icon as children.
   */
  const Btn = ({ active, onClick, children }) => (
    <button
      className={`flex-1 relative py-2.5 rounded-full transition-all duration-200 flex items-center justify-center ${
        active ? "text-white transform scale-110" : "hover:bg-gray-100 hover:scale-110 hover:shadow-md"
      }`}
      // Inline style controls the active background color
      style={active ? { backgroundColor: "#f87171" } : {}}
      onClick={onClick}
    >
      {children}
    </button>
  );

  return (
    // Outer container: rounded border + padding; buttons expand evenly
    <div className="flex-1 flex border-2 border-black rounded-full p-2">
      {/* Bold */}
      <Btn active={isBold} onClick={onBold}><Bold className="w-7 h-4" /></Btn>

      {/* Thin vertical divider */}
      <div className="w-px bg-gray-300 mx-1" />

      {/* Italic */}
      <Btn active={isItalic} onClick={onItalic}><Italic className="w-7 h-4" /></Btn>

      {/* Divider */}
      <div className="w-px bg-gray-300 mx-1" />

      {/* Strikethrough */}
      <Btn active={isStrikethrough} onClick={onStrikethrough}><Strikethrough className="w-7 h-4" /></Btn>

      {/* Divider */}
      <div className="w-px bg-gray-300 mx-1" />

      {/* Underline */}
      <Btn active={isUnderline} onClick={onUnderline}><Underline className="w-7 h-4" /></Btn>
    </div>
  );
}
