import { useEffect } from "react";
import DesignArea from "./DesignArea";
import calculateStarPoints from "./CalculateStar";
import { useCustomiserCtx } from "../state/CustomiserProvider";

export default function MainCanvas(props) {
  const {
    imgRef,
    imageDims,
    setImageDims,
    designAreaRef,
    handleSelectionChange,
    setCanvasTexts,
    setCanvasImages,
    canvasTexts,
    canvasImages,
    selectedAngle,
    zoom = 1
  } = props;

  
  const measureImg = () => {
    const img = imgRef?.current;
    if (!img) return;
    const width = img.clientWidth;
    const height = img.clientHeight;
    if (width && height) setImageDims({ width, height });
  };

  useEffect(() => {
    const img = imgRef?.current;
    if (!img) return;
    measureImg();
    const ro = new ResizeObserver(() => measureImg());
    ro.observe(img);
    return () => ro.disconnect();
  }, [imgRef]);

  if (!selectedAngle || !selectedAngle.image) return <div>Loading...</div>;

  function useClearStaleSelection() {
  const { selectedLayerId, canvasTexts, canvasImages, setSelectedLayerId } = useCustomiserCtx();

  useEffect(() => {
    if (!selectedLayerId) return;

    const [type, raw] = selectedLayerId.split("-");
    const id = Number(raw);
    const exists = type === "text"
      ? canvasTexts.some(t => t.id === id)
      : type === "image"
        ? canvasImages.some(i => i.id === id)
        : false;

    if (!exists) setSelectedLayerId(null);
  }, [selectedLayerId, canvasTexts, canvasImages, setSelectedLayerId]);
}

  // Bounding box (in px) used to size/position DesignArea
  const computeBounds = () => {
    const da = selectedAngle.designArea;
    if (!da || !imageDims.width) return null;

    if (da.shape === "rectangle") {
      return {
        left: da.x * imageDims.width,
        top: da.y * imageDims.height,
        width: da.w * imageDims.width,
        height: da.h * imageDims.height,
      };
    }

    if (da.shape === "ellipse") {
      const width = da.rx * 2 * imageDims.width;
      const height = da.ry * 2 * imageDims.height;
      const left = da.cx * imageDims.width - width / 2;
      const top = da.cy * imageDims.height - height / 2;
      return { left, top, width, height };
    }

    if (da.shape === "star") {
      const size = da.rOuter * 2 * imageDims.width;
      const left = da.cx * imageDims.width - size / 2;
      const top = da.cy * imageDims.height - size / 2;
      return { left, top, width: size, height: size };
    }

    return null;
  };

  const box = computeBounds();
  const da = selectedAngle.designArea;

  // Visual shape guide
  const renderGuide = () => {
    if (!da || !imageDims.width) return null;

    // Rectangle guide: simple positioned box
    if (da.shape === "rectangle") {
      return (
        <div
          className="absolute pointer-events-none"
          style={{
            left: `${box.left}px`,
            top: `${box.top}px`,
            width: `${box.width}px`,
            height: `${box.height}px`,
            border: "2px dashed rgba(0,0,0,0.5)",
            boxSizing: "border-box",
          }}
        />
      );
    }

    // Ellipse/star guides: draw directly in image space for accurate outline
    return (
      <svg
        className="absolute pointer-events-none"
        style={{ left: 0, top: 0 }}
        width={imageDims.width}
        height={imageDims.height}
      >
        {da.shape === "ellipse" && (
          <ellipse
            cx={da.cx * imageDims.width}
            cy={da.cy * imageDims.height}
            rx={da.rx * imageDims.width}
            ry={da.ry * imageDims.height}
            fill="none"
            stroke="rgba(0,0,0,0.5)"
            strokeDasharray="6 4"
            strokeWidth={2}
          />
        )}
        {da.shape === "star" && (
          <polygon
            points={calculateStarPoints(
              da.cx * imageDims.width,
              da.cy * imageDims.height,
              da.rOuter * imageDims.width,
              (da.rInner || da.rOuter * 0.5) * imageDims.width,
              da.points || 5
            )}
            fill="none"
            stroke="rgba(0,0,0,0.5)"
            strokeDasharray="6 4"
            strokeWidth={2}
          />
        )}
      </svg>
    );
  };

  return (
    <div className="flex-1 flex justify-center items-center relative bg-white z-1">
      <div
        style={{
          transform: `scale(${zoom})`,
          transformOrigin: "center center",
          transition: "transform 0.2s ease",
        }}
      >
        <div className="relative">
          <img
            ref={imgRef}
            src={selectedAngle?.image}
            alt={selectedAngle?.view || "Angle"}
            onLoad={(e) => {
              const el = e.currentTarget;
              setImageDims({ width: el.clientWidth, height: el.clientHeight }); 
            }}
            className="max-w-full max-h-full"
          />

          {/* shape-accurate visual guide */}
          {renderGuide()}

          {/* DesignArea overlay */}
          {box && (
            <div
              className="absolute flex justify-center items-center"
              style={{
                left: `${box.left}px`,
                top: `${box.top}px`,
                width: `${box.width}px`,
                height: `${box.height}px`,
              }}
            >
              <DesignArea
                ref={designAreaRef}
                coords={{ x: 0, y: 0, width: box.width, height: box.height }}
                className="w-full h-full"
                texts={canvasTexts}
                images={canvasImages}
                onTextsChange={setCanvasTexts}
                onImagesChange={setCanvasImages}
                onSelectionChange={handleSelectionChange}
                clipShape={selectedAngle.designArea} // <- clipping done inside DesignArea
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
