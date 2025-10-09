/**
 * AngleSelector.jsx
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Compact vertical picker that lists available product views (e.g., Front,
 *  Side, Back) with their thumbnails. Selecting a view triggers an external
 *  handler that swaps the active angle in parent state.
 *
 * RESPONSIBILITIES
 *  - Render a 1D list of (label, image) pairs.
 *  - Visually distinguish the currently selected index.
 *  - Notify parent via `onSelect(index)` when a view is chosen.
 *
 * PROPS
 *  - views:         string[] — human-readable labels (“Front”, “Back”, …).
 *  - images:        string[] — URLs aligned by index with `views`.
 *  - selectedIndex: number   — currently active view; purely controlled.
 *  - onSelect:      (i)=>void — invoked when user clicks a card or pill.
 *
 * ACCESSIBILITY
 *  - Each card has an <img alt={view}> for screen readers.
 *  - Action is duplicated on both the image card and the pill for a larger hit
 *    area while keeping semantics simple.
 *
 * NOTES
 *  - Component is controlled: it does not track internal selection state.
 *  - Styling uses Tailwind utility classes; tweak classes to match branding.
 */


export default function AngleSelector({
  views = [],
  images = [],
  selectedIndex = 0,
  onSelect = () => {},
}) {
  // Combine views/images defensively; missing images render a placeholder.
  const displayItems = views.map((view, i) => ({
    view,
    image: images?.[i] || null,
  }));

  // Guard against invalid or negative indices; default to 0.
  const sel =
    typeof selectedIndex === "number" && selectedIndex >= 0 ? selectedIndex : 0;

  return (
    <div className="w-48 bg-[#ECDBEF] flex flex-col items-center justify-center relative h-full min-h-0 z-49">
      <div className="flex flex-col items-center w-full h-full justify-center">
        <div className="flex flex-col items-center w-full h-full justify-between gap-0 py-8">
          {displayItems.map(({ view, image }, i) => {
            const isSelected = i === sel;

            // Visual emphasis for the active item (border + pill color).
            const pillClass = isSelected
              ? "border-2 border-[#f87171] text-[#f87171] bg-white"
              : "border-2 border-black text-black bg-white";

            // Card border is slightly thicker; maintain a small overlap so the
            // pill appears attached to the card.
            const borderColor = isSelected ? "#f87171" : "#000";
            const borderWidth = 2.5;
            const overlap = borderWidth;

            return (
              <div
                key={view ?? `view-${i}`}
                className="flex flex-col items-center gap-0 relative"
                style={{ width: 140 }}
              >
                {/* Thumbnail card */}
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
                    <img
                      src={image}
                      alt={view}
                      className="max-w-full max-h-full rounded-lg"
                    />
                  ) : (
                    <span className="text-gray-400">No image</span>
                  )}
                </div>

                {/* Label pill (acts as an additional hit target) */}
                <button
                  type="button"
                  className={`min-w-[90px] px-3 py-0.5 rounded-full font-bold text-base transition-colors duration-150 ${pillClass}`}
                  style={{
                    marginTop: `-${overlap}px`, // visually attach to card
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
