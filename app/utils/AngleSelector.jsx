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
export default function AngleSelector({ views, images }) {
  // Currently selected angle, DEBUG: Front is set until angles functionality is established
  const [selectedView, setSelectedView] = useState("Front");
  // Array of objects mapping views to their respective images
  const [displayItems, setDisplayItems] = useState([]);


  //Select the first angle on load
  useEffect(() => {
    if (views.length > 0) {
      setSelectedView(views[0]);
    } else {
      setSelectedView(null);
    }
  }, [views]);

  /*
   * Build a structured list of view-image pairs whenever `views` or `images` change.
   * Also ensures the currently selected view is still valid; resets to null if not.
   */

  useEffect(() => {
    // Map views to corresponding images (or null if no image exists)
    const items = views.map((view, i) => (
        {
      view,
      image: images[i] || null,
    }));
    setDisplayItems(items);


    // reset selected view if it no longer exists
    if (!views.includes(selectedView)) {
      setSelectedView(null);
    }
  }, [views, images]);

  return (
    <div className="w-48 bg-[#ECDBEF] flex flex-col items-center justify-center relative h-full min-h-0">
      <div className="flex flex-col items-center w-full h-full justify-center">
        <div className="flex flex-col items-center w-full h-full justify-between gap-0 py-8">
          {displayItems.map(({ view, image }) => {
            // Style for the view pill (button) based on whether it's selected
            let pillClass = "border-2 border-black text-black bg-white";
            if (selectedView === view) {
              pillClass = "border-2 border-[#f87171] text-[#f87171] bg-white";
            }

            // Style for the image border highlight
            let borderColor = "#000";
            if (selectedView === view) {
              borderColor = "#f87171";
            }

            const borderWidth = 2.5;
            const overlap = borderWidth; // Ensures pill overlaps with image border

            return (
              <div
                key={view}
                className="flex flex-col items-center gap-0 relative"
                style={{ width: 140 }}
              >
                {/* Image container */}
                <div
                  className="w-[140px] h-[180px] flex items-center justify-center bg-white"
                  style={{
                    borderRadius: "1.5rem",
                    border: `${borderWidth}px solid ${borderColor}`,
                    cursor: "pointer",
                    zIndex: 2,
                  }}
                  onClick={() => setSelectedView(view)}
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
                {/* Label pill */}
                <button
                  className={`min-w-[90px] px-3 py-0.5 rounded-full font-bold text-base transition-colors duration-150 ${pillClass}`}
                  style={{
                    marginTop: `-${overlap}px`,
                    zIndex: 3,
                    position: "relative",
                    lineHeight: 1.05,
                  }}
                  onClick={() => setSelectedView(view)}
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
