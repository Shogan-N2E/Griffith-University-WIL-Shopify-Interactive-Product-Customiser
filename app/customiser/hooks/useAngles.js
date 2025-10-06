/** Angle selection + settle helper */
import { useCallback } from "react";
import { useCustomiserCtx } from "../state/CustomiserProvider";

function raf() { return new Promise((r) => requestAnimationFrame(r)); }
async function waitForFrames(n = 2, ms = 0) { for (let i = 0; i < n; i++) await raf(); if (ms) await new Promise(r => setTimeout(r, ms)); }

export default function useAngles() {
  const {
    angles, views,
    selectedAngleIndex, setSelectedAngleIndex, setSelectedAngle,
    angleDesigns, setAngleDesigns,
    canvasTexts, canvasImages,
    designAreaRef,
  } = useCustomiserCtx();

  const handleSelectAngle = useCallback((index) => {
    if (!angles || !angles[index]) return;
    // persist current angle’s work
    setAngleDesigns((prev) => ({
      ...prev,
      [selectedAngleIndex]: { texts: [...canvasTexts], images: [...canvasImages] },
    }));
    setSelectedAngleIndex(index);
  }, [angles, selectedAngleIndex, canvasTexts, canvasImages, setAngleDesigns, setSelectedAngleIndex]);

  const updateSelectedAngle = useCallback((idx) => {
    if (!angles?.length) return;
    const i = Math.max(0, Math.min(idx, angles.length - 1));
    const angle = angles[i];
    setSelectedAngle({
      view: views[i] ?? (angle.viewName || `View ${i + 1}`),
      image: angle.imageUrl,
      designArea: angle.designAreas?.[0] || null,
    });
  }, [angles, views, setSelectedAngle]);

  const switchAngleAndSettle = useCallback(async (index) => {
    handleSelectAngle(index);
    await waitForFrames(2, 50);
    const t0 = performance.now();
    while ((!designAreaRef.current?.getSVG?.() || !designAreaRef.current.getSVG()) && performance.now() - t0 < 1500) {
      await waitForFrames(1, 10);
    }
  }, [handleSelectAngle, designAreaRef]);

  return { handleSelectAngle, updateSelectedAngle, switchAngleAndSettle };
}