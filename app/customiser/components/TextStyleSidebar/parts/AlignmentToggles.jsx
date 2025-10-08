import { AlignLeft, AlignCenter, AlignRight } from "lucide-react";

export default function AlignmentToggles({ value, onChange }) {
  const Btn = ({ val, children }) => {
    const active = value === val;
    return (
      <button
        className={`flex-1 relative py-2.5 rounded-full transition-all duration-200 flex items-center justify-center ${
          active ? "text-white transform scale-110" : "hover:bg-gray-100 hover:scale-110 hover:shadow-md"
        }`}
        style={active ? { backgroundColor: "#f87171" } : {}}
        onClick={() => onChange(val)}
      >
        {children}
      </button>
    );
  };

  return (
    <div className="flex-1 flex border-2 border-black rounded-full p-2">
      <Btn val="left"><AlignLeft className="w-7 h-4" /></Btn>
      <div className="w-px bg-gray-300 mx-1" />
      <Btn val="center"><AlignCenter className="w-7 h-4" /></Btn>
      <div className="w-px bg-gray-300 mx-1" />
      <Btn val="right"><AlignRight className="w-7 h-4" /></Btn>
    </div>
  );
}
