/**
 * MainCanvas.jsx
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Render the base product image for the selected angle, draw an outline
 *  (rectangle/ellipse/star) of the active design area, and overlay the
 *  interactive <DesignArea/> where users add/move/transform text & images.
 *
 * RESPONSIBILITIES
 *  - Measure the rendered base image in client pixels and publish {width,height}
 *    to shared state so the DesignArea can be correctly positioned/scaled.
 *  - Convert the normalized designArea (from Prisma) into absolute pixel
 *    bounds, positioned over the base image.
 *  - Render a non-interactive, shape-accurate visual guide for the designArea.
 *  - Propagate selection changes (from DesignArea) via `handleSelectionChange`
 *    so global UI (e.g., sidebars/toolbars) remains in sync.
 *
 * INPUT PROPS
 *  - imgRef:                 Ref<HTMLImageElement> used for measuring.
 *  - imageDims, setImageDims:{width,height} in client pixels; updated on resize/load.
 *  - designAreaRef:          Ref to DesignArea’s imperative API (z-order, select, export).
 *  - handleSelectionChange:  (selection|null) -> void; from useSelectionSync.
 *  - setCanvasTexts/Images:  State setters for canvas items (snapshotted by history).
 *  - canvasTexts/Images:     Current arrays rendered by DesignArea.
 *  - selectedAngle:          { image, view, designArea } for the active angle.
 *  - zoom:                   Visual scale factor for pinch/zoom toolbar actions.
 *
 * NOTES
 *  - ResizeObserver keeps `imageDims` live as the UI changes size.
 *  - The dashed outline is drawn in image space (not overlay space) so it stays
 *    perfectly aligned with the base image.
 *  - Clipping of design content is performed inside <DesignArea/> using <clipPath/>.
 */

import { useEffect } from "react";
import DesignArea from "./DesignArea";
import calculateStarPoints from "./CalculateStar";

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
    zoom = 1,
  } = props;

  /**
   * measureImg
   * Reads the current <img> layout size (clientWidth/Height) and publishes it.
   * This must be in client pixels (not natural image pixels) to match the UI.
   */
  const measureImg = () => {
    const img = imgRef?.current;
    if (!img) return;
    const width = img.clientWidth;
    const height = img.clientHeight;
    if (width && height) setImageDims({ width, height });
  };

  /**
   * Attach a ResizeObserver to the base image element to keep imageDims in sync
   * with layout changes (window resize, container resize, etc.).
   */
  useEffect(() => {
    const img = imgRef?.current;
    if (!img) return;
    measureImg(); // initial read
    const ro = new ResizeObserver(() => measureImg());
    ro.observe(img);
    return () => ro.disconnect();
  }, [imgRef]);

  // No base image yet — show a lightweight placeholder.
  if (!selectedAngle || !selectedAngle.image) return <div>Loading...</div>;

  /**
   * computeBounds
   * Convert the normalized designArea (rectangle/ellipse/star) into absolute
   * pixel bounds relative to the rendered base image. These bounds are used to
   * absolutely position the <DesignArea/> overlay.
   */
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
      // Star size is derived from image width to keep a consistent ratio.
      const size = da.rOuter * 2 * imageDims.width;
      const left = da.cx * imageDims.width - size / 2;
      const top = da.cy * imageDims.height - size / 2;
      return { left, top, width: size, height: size };
    }

    return null;
  };

  const box = computeBounds();
  const da = selectedAngle.designArea;

  /**
   * renderGuide
   * Draw a dashed outline for the current design area shape, aligned to the
   * base image. Uses <svg> for ellipse/star to match geometry precisely.
   * This is purely visual (pointer-events: none).
   */
  const renderGuide = () => {
    if (!da || !imageDims.width) return null;

    // Rectangle guide: use a positioned DIV (cheaper than <svg>).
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

    // Ellipse/star: draw directly in image space for accurate outline.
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
      {/* Zoom applies uniformly to image + overlay for a coherent UX */}
      <div
        style={{
          transform: `scale(${zoom})`,
          transformOrigin: "center center",
          transition: "transform 0.2s ease",
        }}
      >
        <div className="relative">
          {/* Base product image for the active angle */}
          <img
            ref={imgRef}
            src={selectedAngle?.image}
            alt={selectedAngle?.view || "Angle"}
            onLoad={(e) => {
              // Ensure dimensions are updated after the image has laid out.
              const el = e.currentTarget;
              setImageDims({ width: el.clientWidth, height: el.clientHeight });
            }}
            className="max-w-full max-h-full"
          />

          {/* Non-interactive shape outline */}
          {renderGuide()}

          {/* Interactive DesignArea overlay, clipped to the shape */}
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
                // The DesignArea's local SVG coordinates are pixel-based.
                coords={{ x: 0, y: 0, width: box.width, height: box.height }}
                className="w-full h-full"
                // Items to render
                texts={canvasTexts}
                images={canvasImages}
                // Mutations propagate back up (history takes snapshots there)
                onTextsChange={setCanvasTexts}
                onImagesChange={setCanvasImages}
                // Selection bridge back to global context/UI
                onSelectionChange={handleSelectionChange}
                // <ClipMask/> inside DesignArea handles clipping to this shape
                clipShape={selectedAngle.designArea}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}