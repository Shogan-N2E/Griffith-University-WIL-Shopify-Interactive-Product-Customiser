// AlignmentToggles.jsx
// -----------------------------------------------------------------------------
// PURPOSE
//  Small stateless control that lets the user choose text alignment: left,
//  center, or right. The parent owns the current value and passes an onChange
//  handler; this component is purely presentational + event forwarding.
//
// PROPS
//  - value: "left" | "center" | "right"
//      The currently selected alignment value.
//  - onChange: (next: "left" | "center" | "right") => void
//      Called when any of the three buttons is clicked.
//
// VISUAL BEHAVIOUR
//  - The active button is highlighted (white text on pink background) and
//    slightly scaled up.
//  - Inactive buttons get hover affordances (bg + subtle scale/shadow).
//

import { AlignLeft, AlignCenter, AlignRight } from "lucide-react";

export default function AlignmentToggles({ value, onChange }) {
  // Local inline button component to reduce repetition.
  // Renders one of the three alignment buttons with active/hover styles.
  const Btn = ({ val, children }) => {
    const active = value === val; // determine if this button is the selected one
    return (
      <button
        className={`flex-1 relative py-2.5 rounded-full transition-all duration-200 flex items-center justify-center ${
          active ? "text-white transform scale-110" : "hover:bg-gray-100 hover:scale-110 hover:shadow-md"
        }`}
        // Active state uses a solid background; inactive state leaves it unset.
        style={active ? { backgroundColor: "#f87171" } : {}}
        // Bubble the chosen alignment up to the parent.
        onClick={() => onChange(val)}
      >
        {children}
      </button>
    );
  };

  return (
    // Outer pill with a border, containing three evenly-spaced buttons.
    <div className="flex-1 flex border-2 border-black rounded-full p-2">
      <Btn val="left"><AlignLeft className="w-7 h-4" /></Btn>
      {/* thin separators between buttons */}
      <div className="w-px bg-gray-300 mx-1" />
      <Btn val="center"><AlignCenter className="w-7 h-4" /></Btn>
      <div className="w-px bg-gray-300 mx-1" />
      <Btn val="right"><AlignRight className="w-7 h-4" /></Btn>
    </div>
  );
}
