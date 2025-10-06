/**
 * useAngles.js
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Provide handlers for selecting an angle and waiting for the canvas to be
 *  ready (used by exports and UI switching).
 *
 * API
 *  - handleSelectAngle(index): Persist current, switch to index.
 *  - updateSelectedAngle(index): Derive selectedAngle object from angles/labels.
 *  - switchAngleAndSettle(index): Switch, then wait a few frames until the
 *    DesignArea exposes a ready SVG via getSVG().
 */
import { useCallback, useEffect } from "react";
import { useCustomiserCtx } from "../state/CustomiserProvider";

function raf() { return new Promise((r) => requestAnimationFrame(r)); }
async function waitForFrames(n = 2, ms = 0) { for (let i = 0; i < n; i++) await raf(); if (ms) await new Promise(r => setTimeout(r, ms)); }

export default function useAngles() {
  const {
    angles, views,
    selectedAngleIndex, setSelectedAngleIndex, setSelectedAngle,
    angleDesigns, setAngleDesigns,
    canvasTexts, canvasImages,
    designAreaRef
  } = useCustomiserCtx();

  // Persist current angle’s items, then switch the active index.
    const handleSelectAngle = useCallback((index) => {
        if (!angles || !angles[index]) return;
        // persist current angle before switching
        setAngleDesigns(prev => ({
        ...prev,
        [selectedAngleIndex]: { texts: [...canvasTexts], images: [...canvasImages] }
        }));
        setSelectedAngleIndex(index);
    }, [angles, selectedAngleIndex, canvasTexts, canvasImages, setAngleDesigns, setSelectedAngleIndex]);

  // Compute a user-facing selectedAngle object for downstream consumers.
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

    // Recompute selectedAngle whenever index (or sources) change
    useEffect(() => {
        if (selectedAngleIndex == null) return;
        updateSelectedAngle(selectedAngleIndex);
    }, [selectedAngleIndex, angles, views, updateSelectedAngle]);

  // Switch and then wait for DesignArea.getSVG() to be ready. Used by export
  // to ensure the DOM is settled and sized before rasterisation.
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