import { Bold, Italic, Strikethrough, Underline } from "lucide-react";

export default function StyleToggles({
  isBold, isItalic, isUnderline, isStrikethrough,
  onBold, onItalic, onUnderline, onStrikethrough
}) {
  const Btn = ({ active, onClick, children }) => (
    <button
      className={`flex-1 relative py-2.5 rounded-full transition-all duration-200 flex items-center justify-center ${
        active ? "text-white transform scale-110" : "hover:bg-gray-100 hover:scale-110 hover:shadow-md"
      }`}
      style={active ? { backgroundColor: "#f87171" } : {}}
      onClick={onClick}
    >
      {children}
    </button>
  );

  return (
    <div className="flex-1 flex border-2 border-black rounded-full p-2">
      <Btn active={isBold} onClick={onBold}><Bold className="w-7 h-4" /></Btn>
      <div className="w-px bg-gray-300 mx-1" />
      <Btn active={isItalic} onClick={onItalic}><Italic className="w-7 h-4" /></Btn>
      <div className="w-px bg-gray-300 mx-1" />
      <Btn active={isStrikethrough} onClick={onStrikethrough}><Strikethrough className="w-7 h-4" /></Btn>
      <div className="w-px bg-gray-300 mx-1" />
      <Btn active={isUnderline} onClick={onUnderline}><Underline className="w-7 h-4" /></Btn>
    </div>
  );
}
