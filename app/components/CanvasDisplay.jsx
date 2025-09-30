
import DesignArea from "../utils/DesignArea";
import {StarDesignAreaWrapper} from "../utils/CalculateStar";
import { useEffect } from "react";

export default function CenterCanvas(props){
  const {
  imgRef, // Ref to the main product image
  imageDims, // Current displayed image dimensions (width & height)
  setImageDims, // Setter to update imageDims state
  designAreaRef, //Ref to the DesignArea component
  handleSelectionChange, //Callback to change active object
  setCanvasTexts, //Callback to update all text elements on the canvas
  setCanvasImages, // Callback to update all image elements on the canvas
  canvasTexts,
  canvasImages,
  selectedAngle,
  zoom = 1,
} = props; 

  // measure helper that ignores CSS transforms
  const measureImg = () => {
    const img = imgRef?.current;
    if (!img) return;
    const width = img.clientWidth;   // transform-free
    const height = img.clientHeight; // transform-free
    if (width && height) setImageDims({ width, height });
  };

  useEffect(() => {
    const img = imgRef?.current;
    if (!img) return;

    // measure once in case the image is already loaded
    measureImg();

    // observe layout changes (container resizes, font-size, etc.)
    const ro = new ResizeObserver(() => measureImg());
    ro.observe(img);

    return () => ro.disconnect();
  }, [imgRef]);

  if (!selectedAngle || !selectedAngle.image) {
  return <div>Loading...</div>;
}
  return (
    <div className="flex-1 flex justify-center items-center relative bg-white">

      <div
        // Scale the whole image+overlay bundle
        style={{
          transform: `scale(${zoom})`,
          transformOrigin: "center center",
          transition: "transform 0.2s ease",
        }}
      >
        {/* Container to center the canvas and image */}
        {selectedAngle?.image ? (
          <div className="relative">
          {/* Main product image */}
          <img
            ref={imgRef}
            src={selectedAngle.image}
            style={{ maxWidth: 600, height: "auto", display: "block" }}
            className="z-10"
            onLoad={() => measureImg()}
          />

          {/* Render DesignArea overlay only if image dimensions are available */}
          {imageDims.width > 0 && selectedAngle.designArea && (
            <>
              {selectedAngle.designArea.shape === "rectangle" && (
                <div
                  style={{
                    position: "absolute",
                    width: `${selectedAngle.designArea.w * imageDims.width}px`,
                    height: `${selectedAngle.designArea.h * imageDims.height}px`,
                    top: `${selectedAngle.designArea.y * imageDims.height}px`,
                    left: `${selectedAngle.designArea.x * imageDims.width}px`,
                    boxSizing: "border-box",
                  }}
                  className="absolute border-black border-2 border-dashed flex justify-center items-center overflow-hidden"
                >
                  <DesignArea
                    ref={designAreaRef}
                    coords={{
                      x: 0,
                      y: 0,
                      width: selectedAngle.designArea.w * imageDims.width,
                      height: selectedAngle.designArea.h * imageDims.height,
                    }}
                    className="w-full h-full"
                    texts={canvasTexts}
                    images={canvasImages}
                    onTextsChange={setCanvasTexts}
                    onImagesChange={setCanvasImages}
                    onSelectionChange={handleSelectionChange}
                  />
                </div>
              )}

              {selectedAngle.designArea.shape === "ellipse" && (
                <div>
                  <div>
                    <svg
                      style={{ position: "absolute", top: 0, left: 0 }}
                      width={imageDims.width}
                      height={imageDims.height}
                      
                    >
                      <ellipse
                        cx={selectedAngle.designArea.cx * imageDims.width}
                        cy={selectedAngle.designArea.cy * imageDims.height}
                        rx={selectedAngle.designArea.rx * imageDims.width}
                        ry={selectedAngle.designArea.ry * imageDims.height}
                        stroke="black"
                        strokeDasharray="6 4"
                        fill="none"
                      />
                    </svg>
                  </div>
                  <div 
                  style={{
                    position: "absolute",
                    width: `${selectedAngle.designArea.rx*2 * imageDims.width}px`,
                    height: `${selectedAngle.designArea.ry*2 * imageDims.height}px`,
                    top: `${(selectedAngle.designArea.cy * imageDims.height)-(selectedAngle.designArea.ry * imageDims.height)}px`,
                    left: `${(selectedAngle.designArea.cx * imageDims.width)-(selectedAngle.designArea.rx * imageDims.width)}px`,
                    borderRadius: "50%",
                    boxSizing: "border-box",
                  }}
                  className="absolute flex justify-center items-center overflow-hidden"
                  >
                    <DesignArea
                      ref={designAreaRef}
                      coords={{
                        x: 0,
                        y: 0,
                        width: selectedAngle.designArea.rx*2 * imageDims.width,
                        height: selectedAngle.designArea.ry*2 * imageDims.height,
                      }}
                      className="w-full h-full"
                      texts={canvasTexts}
                      images={canvasImages}
                      onTextsChange={setCanvasTexts}
                      onImagesChange={setCanvasImages}
                      onSelectionChange={handleSelectionChange}
                    />
                  </div>
                </div>
              )}


              {selectedAngle?.designArea?.shape === "star" && (
                <StarDesignAreaWrapper
                  designArea={selectedAngle.designArea}
                  imageDims={imageDims}
                >
                  <DesignArea
                    ref={designAreaRef}
                    // coordinates are relative to wrapper: x:0,y:0,width:size,height:size
                    // so compute size same way as wrapper code if you need to pass explicit numbers:
                    coords={{
                      x: 0,
                      y: 0,
                      width: (selectedAngle.designArea.rOuter * imageDims.width) * 2,
                      height: (selectedAngle.designArea.rOuter * imageDims.width) * 2,
                    }}
                    className="w-full h-full"
                    texts={canvasTexts}
                    images={canvasImages}
                    onTextsChange={setCanvasTexts}
                    onImagesChange={setCanvasImages}
                    onSelectionChange={handleSelectionChange}
                  />
                </StarDesignAreaWrapper>
              )}
            </>
          )}
        </div>
        ):(
          <div
            style={{
              width: "100%",
              height: "100%",
              background: "#f3f3f3",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            No image available
          </div>
        )}
      </div>
    </div>
  );
}

