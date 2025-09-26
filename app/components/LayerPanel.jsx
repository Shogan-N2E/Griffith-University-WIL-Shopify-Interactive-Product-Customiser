import {
  Layers, 
  Image,
  Type,
} from "lucide-react";
import { useEffect } from "react";
import { useImageUpload } from "../utils/Image";
import handleExport from "../utils/handleExport";

export default function LayerPanel({
  showLayerPanel, // Layer toggle
  setShowLayerPanel, //Set layer toggle 
  displayLayers, // List of all design objects
  selectedLayerId, // Active object
  setSelectedLayerId, // Set active object
  toggleLayerVisible, // Toggle object visiblity
  designAreaRef, // Design area data
  handleImageAdd // Adds an image object
}) {
    // Define available design tools with their icons and labels
    const designTools = [
        { icon: Image, label: "Image" },
        { icon: Type, label: "Text" },
  ];

    // Hook for handling image uploads
    const { triggerImageUpload, createFileInput } = useImageUpload();

    // Automatically close the layer panel if there are no layers to display
    useEffect(() => {
    if (displayLayers.length === 0 && showLayerPanel) {
        setShowLayerPanel(false);
    }
    }, [displayLayers, showLayerPanel]);


  return (
    <div className="w-48 bg-[#ECDBEF] flex flex-col items-center justify-start relative h-full min-h-0">
    {/* Hidden file input for image upload */}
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
                // Add text via design area ref
                if (tool.label === "Text" && designAreaRef.current?.addText) {
                  designAreaRef.current.addText();
                }
                // Trigger image upload flow
                else if (tool.label === "Image") {
                  triggerImageUpload();
                }
              }}
            >
              <tool.icon className="w-5 h-5 mb-1 group-hover:text-purple-800 transition-colors" />
              <span className="text-xs font-medium text-gray-700 group-hover:text-purple-800 transition-colors">
                {tool.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Section: Layers Button + Panel */}
      <div className="flex flex-col space-y-3 mt-8 w-full items-center">
        {/* Button to toggle layer panel */}
        <button
        className={`w-40 h-12 bg-white border-2 ${
            showLayerPanel ? "border-purple-600" : "border-black"
        } hover:border-purple-600 flex flex-row items-center justify-start rounded-full shadow-none px-4 text-lg font-extrabold gap-2`}
        onClick={() => {
            // Only allow toggle if layers exist
            if (displayLayers.length > 0) {
            setShowLayerPanel((prev) => !prev);
            }
        }}
        >
        {/* Layers icon */}
        <Layers
            className={`w-6 h-6 mr-2 ${
            showLayerPanel ? "text-purple-600" : "text-black"
            }`}
        />

        <span
            className={`font-extrabold text-lg ${
            showLayerPanel ? "text-purple-600" : "text-black"
            }`}
        >
            Layers
        </span>

        {/* Chevron indicator only shown if layers exist */}
        {displayLayers.length > 0 ? (
            <span
            className={`text-base ml-2 ${
                showLayerPanel ? "text-purple-600" : "text-black"
            }`}
            >
            {showLayerPanel ? "▲" : "▼"}
            </span>
        ) : null}
        </button>

        {/* Panel: Lists layers when panel is open */}
        {showLayerPanel && (
          <div className="w-44 min-h-[110px] bg-transparent rounded-2xl mt-3 flex flex-col gap-2 p-2 border-2 border-purple-600 shadow-lg">
            {displayLayers.length > 0 && displayLayers.map((layer) => {
              const isSelected = selectedLayerId === layer.id;
              return (
                <div
                  key={layer.id}
                  className={`flex items-center justify-between pr-2 py-1 rounded-full border-2 bg-white cursor-pointer transition-all min-h-[44px] h-[52px] relative
                    ${isSelected ? "border-pink-400 bg-pink-50" : "border-black"}`}
                  onClick={() => {
                    // Update selected layer
                    setSelectedLayerId(layer.id);

                    // Handle selection behavior based on layer type
                    if (layer.type === "text" && designAreaRef.current?.selectTextFromLayer) {
                      designAreaRef.current.selectTextFromLayer(layer.originalId);
                    } else if (layer.type === "image" && designAreaRef.current?.selectImageFromLayer) {
                      designAreaRef.current.selectImageFromLayer(layer.originalId);
                    }
                  }}
                >
                    {/* Layer preview: image thumbnail or text name */}
                  <span className="h-10 flex items-center justify-center bg-gray-100 rounded-full border border-gray-300 flex-1 ml-2 mr-2 px-2 min-w-0">
                    {layer.type === "image" && layer.src ? (
                      <img src={layer.src} alt="layer preview" className="w-full h-full object-cover rounded-full" />
                    ) : (
                      <span className="text-xs truncate text-center">{layer.name}</span>
                    )}
                  </span>

                  {/* Toggle layer visibility (eye / blocked icon) */}
                  <button
                    type="button"
                    className="focus:outline-none flex-shrink-0"
                    onClick={(e) => {
                      e.stopPropagation(); // Prevent selecting the layer when toggling visibility
                      toggleLayerVisible(layer.id);
                    }}
                  >
                    {layer.visible ? "👁" : "🚫"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      <button
        onClick={() => handleExport(designAreaRef, 24, true)}
      >
        Export PNG
      </button>
      </div>
    </div>
  );
}