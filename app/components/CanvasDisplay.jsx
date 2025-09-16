
import DesignArea from "../utils/DesignArea";

export default function CenterCanvas({
  prismaData, // Data from the backend
  imgRef, // Ref to the main product image
  imageDims, // Current displayed image dimensions (width & height)
  setImageDims, // Setter to update imageDims state
  designAreaRef, //Ref to the DesignArea component
  handleSelectionChange, //Callback to change active object
  setCanvasTexts, //Callback to update all text elements on the canvas
  setCanvasImages, // Callback to update all image elements on the canvas
}) {
  return (
    <div className="flex-1 flex justify-center items-center relative bg-white">
        {/* Container to center the canvas and image */}
      <div className="relative">
        {/* Main product image */}
        <img
          ref={imgRef}
          src={prismaData.imageUrl}
          style={{ maxWidth: 600, height: "auto", display: "block" }}
          className="z-10"
          onLoad={(e) => {
            // Capture actual rendered image dimensions on load
            const rect = e.target.getBoundingClientRect();
            setImageDims({ width: rect.width, height: rect.height });
          }}
        />

        {/* Render DesignArea overlay only if image dimensions are available */}
        {imageDims.width > 0 && (
          <div
            style={{
            // Scale and position the design area relative to the image
              position: "absolute",
              width: `${prismaData.designAreaW * imageDims.width}px`,
              height: `${prismaData.designAreaH * imageDims.height}px`,
              top: `${prismaData.designAreaY * imageDims.height}px`,
              left: `${prismaData.designAreaX * imageDims.width}px`,
            }}
            className="absolute border-black rounded-lg border-2 border-dashed flex justify-center items-center overflow-hidden"
          >
            {/* Interactive design canvas */}
            <DesignArea
              ref={designAreaRef} // Allow parent to control DesignArea (e.g., add/select elements)
              coords={{
                x: 0,
                y: 0,
                width: prismaData.designAreaW * imageDims.width,
                height: prismaData.designAreaH * imageDims.height,
              }}
              className="w-full h-full"
              onTextsChange={setCanvasTexts} // Update parent state when text elements change
              onImagesChange={setCanvasImages} // Update parent state when image elements change
              onSelectionChange={handleSelectionChange} // Notify parent when an element is selected
            />
          </div>
        )}
      </div>
    </div>
  );
}