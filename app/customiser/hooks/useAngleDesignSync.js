/**
 * useAngleDesignSync.js
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Keep the per-angle design state (angleDesigns[idx]) and the live canvas
 *  arrays (canvasTexts/canvasImages) in lock-step with the selectedAngleIndex.
 *
 * BEHAVIOUR
 *  - On angle change: load saved items into the canvas (or clear if none).
 *  - On canvas change: persist back into angleDesigns[selectedAngleIndex].
 *
 */
import { useEffect } from "react";
import { useCustomiserCtx } from "../state/CustomiserProvider";

export default function useAngleDesignSync() {
  const {
    selectedAngleIndex,
    angleDesigns, setAngleDesigns,
    canvasTexts, setCanvasTexts,
    canvasImages, setCanvasImages,
  } = useCustomiserCtx();

  // Load when switching angles
  useEffect(() => {
    if (selectedAngleIndex == null) return;
    const saved = angleDesigns[selectedAngleIndex];
    if (saved) {
      setCanvasTexts(saved.texts || []);
      setCanvasImages(saved.images || []);
    } else {
      setCanvasTexts([]);
      setCanvasImages([]);
    }
  }, [selectedAngleIndex]);

  // Persist any edits for the current angle
  useEffect(() => {
    if (selectedAngleIndex == null) return;
    setAngleDesigns((prev) => ({
      ...prev,
      [selectedAngleIndex]: { texts: [...canvasTexts], images: [...canvasImages] },
    }));
  }, [canvasTexts, canvasImages, selectedAngleIndex, setAngleDesigns]);
}