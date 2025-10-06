/**
 * Keeps canvasTexts/canvasImages in sync with angleDesigns per selected angle.
 * - On index change: load saved state (or clear)
 * - On canvas change: persist to angleDesigns[selectedAngleIndex]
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