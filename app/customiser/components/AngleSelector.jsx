import { useState, useEffect } from "react";


/**
 * AngleSelector Component
 *
 * Displays a list of product views (e.g., Front, Side, Back) along with
 * corresponding images. Users can select a view, which updates swtiches
 * selection and displays different angles and their boundary boxes
 *
 * Props:
 * - views: Array of string labels representing available product views.
 * - images: Array of image URLs aligned with the `views` array.
 */
export default function AngleSelector({ views = [], images = [], selectedIndex = 0, onSelect = () => {} }) {
  // Build display items from views/images (no internal selected state)
  const displayItems = views.map((view, i) => ({
    view,
    image: images?.[i] || null,
  }));

  // Ensure selectedIndex is valid
  const sel = typeof selectedIndex === "number" && selectedIndex >= 0 ? selectedIndex : 0;

  return (
    <div className="w-48 bg-[#ECDBEF] flex flex-col items-center justify-center relative h-full min-h-0 z-49">
      <div className="flex flex-col items-center w-full h-full justify-center">
        <div className="flex flex-col items-center w-full h-full justify-between gap-0 py-8">
          {displayItems.map(({ view, image }, i) => {
            const isSelected = i === sel;

            // pill / border classes
            const pillClass = isSelected ? "border-2 border-[#f87171] text-[#f87171] bg-white" : "border-2 border-black text-black bg-white";
            const borderColor = isSelected ? "#f87171" : "#000";
            const borderWidth = 2.5;
            const overlap = borderWidth;

            return (
              <div key={view ?? `view-${i}`} className="flex flex-col items-center gap-0 relative" style={{ width: 140 }}>
                <div
                  className="w-[140px] h-[180px] flex items-center justify-center bg-white"
                  style={{
                    borderRadius: "1.5rem",
                    border: `${borderWidth}px solid ${borderColor}`,
                    cursor: "pointer",
                    zIndex: 2,
                  }}
                  onClick={() => onSelect(i)}
                >
                  {image ? (
                    <img src={image} alt={view} className="max-w-full max-h-full rounded-lg" />
                  ) : (
                    <span className="text-gray-400">No image</span>
                  )}
                </div>

                <button
                  className={`min-w-[90px] px-3 py-0.5 rounded-full font-bold text-base transition-colors duration-150 ${pillClass}`}
                  style={{
                    marginTop: `-${overlap}px`,
                    zIndex: 3,
                    position: "relative",
                    lineHeight: 1.05,
                  }}
                  onClick={() => onSelect(i)}
                >
                  {view}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
