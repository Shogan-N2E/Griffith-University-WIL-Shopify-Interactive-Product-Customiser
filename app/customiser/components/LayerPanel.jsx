/**
 * LayerPanel.jsx
 * ---------------------------------------------------------------------------
 * PURPOSE
 *  Left-side tool & layer management panel. Lets users:
 *    - Add new design objects (Text/Image).
 *    - Toggle the visibility of existing objects.
 *    - Select an object to edit by clicking the row.
 *
 * PROPS (all required unless noted)
 *  - showLayerPanel: boolean
 *      Whether the layers list is currently expanded and visible.
 *  - setShowLayerPanel(next: boolean | (prev) => boolean): void
 *      Toggles the layers list UI.
 *  - displayLayers: Array<{
 *      id: string;                  // "text-<id>" | "image-<id>"
 *      type: "text" | "image";
 *      name: string;                // e.g. user-entered text or "Image"
 *      src?: string;                // image preview (if type === "image")
 *      visible: boolean;
 *      originalId: number;          // numeric ID used by DesignArea
 *    }>
 *  - selectedLayerId: string | null
 *      Currently selected item ID in "type-<id>" format.
 *  - setSelectedLayerId(id: string | null): void
 *      Updates the global selection (kept in context).
 *  - toggleLayerVisible(layerId: string): void
 *      Called when the user toggles visibility (👁/🚫) on a row.
 *  - designAreaRef: React.RefObject<DesignAreaImperativeAPI>
 *      Imperative API exposed by <DesignArea/>. This component uses:
 *        • addText()
 *        • selectTextFromLayer(id: number)
 *        • selectImageFromLayer(id: number)
 *  - handleImageAdd(image: ImageItem): void
 *      Adds a newly uploaded image into canvas state + DesignArea.
 *
 * ACCESSIBILITY & UX
 *  - The “Layers” toggle button is disabled (no state change) when there are
 *    no layers to display. The chevron indicator is also hidden in that case.
 *  - Row click selects the item; the visibility button stops propagation so
 *    toggling visibility doesn’t unintentionally change selection.
 *
 * SIDE-EFFECTS
 *  - When `displayLayers` becomes empty while the panel is open, the panel
 *    auto-collapses to reduce UI noise.
 */
import { Layers, Image, Type } from "lucide-react";
import { useEffect } from "react";
import useImageUpload from "./ImageItem/hooks/useImageUpload";
import handleExport from "../utils/handleExport";

export default function LayerPanel({
  showLayerPanel,          // Sidebar visibility
  setShowLayerPanel,       // Show/Hide setter
  displayLayers,           // Flattened items from canvas
  selectedLayerId,         // "text-<id>" | "image-<id>"
  setSelectedLayerId,      // Selection setter (context)
  toggleLayerVisible,      // Toggle eye/hidden
  designAreaRef,           // Imperative DesignArea API
  handleImageAdd,          // Called on successful image upload
}) {
  // Available “Add design” tools (open for more options)
  const designTools = [
    { icon: Image, label: "Image" },
    { icon: Type, label: "Text" },
  ];

  // Upload hook (provides a hidden <input type="file"> and a trigger)
  const { triggerImageUpload, createFileInput } = useImageUpload();

  // Auto-collapse layers panel when there’s nothing to show
  useEffect(() => {
    if (displayLayers.length === 0 && showLayerPanel) {
      setShowLayerPanel(false);
    }
  }, [displayLayers, showLayerPanel, setShowLayerPanel]);

  return (
    <div className="w-48 shrink-0 bg-[#ECDBEF] flex flex-col items-center justify-start relative h-full min-h-0 z-40">
      {/* Hidden file input for image upload (hook-managed) */}
      {createFileInput(handleImageAdd)}

      {/* Section: Add Designs (Text or Image) */}
      <div className="flex flex-col items-center mt-2">
        <h3 className="font-extrabold text-gray-900 mb-4 text-lg">Add Designs</h3>
        <div className="grid grid-cols-2 gap-3">
          {designTools.map((tool, index) => (
            <button
              key={index}
              className="flex flex-col items-center p-3 bg-white border-2 border-black hover:border-purple-600 rounded-lg transition-colors hover:shadow-md hover:scale-105 focus:outline-none focus:ring-2 focus:ring-purple-400"
              onClick={() => {
                // Add text via DesignArea imperative API
                if (tool.label === "Text" && designAreaRef.current?.addText) {
                  designAreaRef.current.addText();
                }
                // Trigger image upload flow; uploaded file will call handleImageAdd
                else if (tool.label === "Image") {
                  triggerImageUpload();
                }
              }}
              aria-label={`Add ${tool.label}`}
            >
              <tool.icon className="w-5 h-5 mb-1" />
              <span className="text-xs font-medium text-gray-700">{tool.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Section: Layers Button + (collapsible) Panel */}
      <div className="flex flex-col space-y-3 mt-8 w-full items-center">
        {/* Toggle button. No-ops if there are no layers. */}
        <button
          className={`w-40 h-12 bg-white border-2 ${
            showLayerPanel ? "border-purple-600" : "border-black"
          } hover:border-purple-600 flex flex-row items-center justify-start rounded-full px-4 text-lg font-extrabold gap-2`}
          onClick={() => {
            if (displayLayers.length > 0) setShowLayerPanel((prev) => !prev);
          }}
          aria-expanded={showLayerPanel}
          aria-controls="layer-panel"
        >
          <Layers className={`w-6 h-6 mr-2 ${showLayerPanel ? "text-purple-600" : "text-black"}`} />
          <span className={`font-extrabold text-lg ${showLayerPanel ? "text-purple-600" : "text-black"}`}>
            Layers
          </span>
          {/* Chevron only when layers exist */}
          {displayLayers.length > 0 ? (
            <span className={`text-base ml-2 ${showLayerPanel ? "text-purple-600" : "text-black"}`}>
              {showLayerPanel ? "▲" : "▼"}
            </span>
          ) : null}
        </button>

        {/* Collapsible list of layers */}
        {showLayerPanel && (
          <div
            id="layer-panel"
            className="w-44 min-h-[110px] bg-transparent rounded-2xl mt-3 flex flex-col gap-2 p-2 border-2 border-purple-600 shadow-lg"
            role="list"
            aria-label="Canvas layers"
          >
            {displayLayers.length > 0 &&
              displayLayers.map((layer) => {
                const isSelected = selectedLayerId === layer.id;

                return (
                  <div
                    key={layer.id}
                    role="listitem"
                    className={`flex items-center justify-between pr-2 py-1 rounded-full border-2 bg-white cursor-pointer transition-all min-h-[44px] h-[52px] relative
                      ${isSelected ? "border-pink-400 bg-pink-50" : "border-black"}`}
                    onClick={() => {
                      // Update selection in context
                      setSelectedLayerId(layer.id);

                      // Reflect selection in DesignArea by original numeric id
                      if (layer.type === "text" && designAreaRef.current?.selectTextFromLayer) {
                        designAreaRef.current.selectTextFromLayer(layer.originalId);
                      } else if (layer.type === "image" && designAreaRef.current?.selectImageFromLayer) {
                        designAreaRef.current.selectImageFromLayer(layer.originalId);
                      }
                    }}
                    aria-selected={isSelected}
                  >
                    {/* Preview: circular image thumb or text name */}
                    <span className="h-10 flex items-center justify-center bg-gray-100 rounded-full border border-gray-300 flex-1 ml-2 mr-2 px-2 min-w-0">
                      {layer.type === "image" && layer.src ? (
                        <img
                          src={layer.src}
                          alt="layer preview"
                          className="w-full h-full object-cover rounded-full"
                          draggable={false}
                        />
                      ) : (
                        <span className="text-xs truncate text-center">{layer.name}</span>
                      )}
                    </span>

                    {/* Visibility toggle (does not steal selection) */}
                    <button
                      type="button"
                      className="focus:outline-none flex-shrink-0"
                      onClick={(e) => {
                        e.stopPropagation(); // avoid row selection on toggle
                        toggleLayerVisible(layer.id);
                      }}
                      aria-label={layer.visible ? "Hide layer" : "Show layer"}
                      title={layer.visible ? "Hide layer" : "Show layer"}
                    >
                      {layer.visible ? "👁" : "🚫"}
                    </button>
                  </div>
                );
              })}
          </div>
        )}
      </div>
    </div>
  );
}