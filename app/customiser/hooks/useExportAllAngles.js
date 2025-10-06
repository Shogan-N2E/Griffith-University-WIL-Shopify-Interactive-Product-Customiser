/** Export current design for every angle (uploads, returns URLs) */
import { useCallback } from "react";
import { useCustomiserCtx } from "../state/CustomiserProvider";
import handleExport from "../utils/handleExport";

function raf() { return new Promise((r) => requestAnimationFrame(r)); }
async function waitForFrames(n = 2, ms = 0) { for (let i = 0; i < n; i++) await raf(); if (ms) await new Promise(r => setTimeout(r, ms)); }
function hasNonZeroSize(svg) { const vb = svg.viewBox && svg.viewBox.baseVal; const w = (svg.width?.baseVal?.value) || (vb?.width) || svg.clientWidth || 0; const h = (svg.height?.baseVal?.value) || (vb?.height) || svg.clientHeight || 0; return w > 0 && h > 0; }
async function ensureSVGReady(ref, timeoutMs = 1500) { const t0 = performance.now(); while (true) { const svg = ref.current?.getSVG?.(); if (svg && hasNonZeroSize(svg)) return; if (performance.now() - t0 > timeoutMs) return; await new Promise((r) => requestAnimationFrame(r)); } }

export default function useExportAllAngles() {
  const {
    angles, selectedAngleIndex, setAngleDesigns,
    canvasTexts, canvasImages, setSelectedAngleIndex,
    designAreaRef,
  } = useCustomiserCtx();

  const switchAngleAndSettle = useCallback(async (index) => {
    // persist current
    setAngleDesigns((prev) => ({
      ...prev,
      [selectedAngleIndex]: { texts: [...canvasTexts], images: [...canvasImages] },
    }));
    setSelectedAngleIndex(index);
    await waitForFrames(2, 50);
    const t0 = performance.now();
    while ((!designAreaRef.current?.getSVG?.() || !designAreaRef.current.getSVG()) && performance.now() - t0 < 1500) {
      await waitForFrames(1, 10);
    }
  }, [setAngleDesigns, selectedAngleIndex, canvasTexts, canvasImages, setSelectedAngleIndex, designAreaRef]);

  const exportAllAngles = useCallback(async ({ uploadToServer = true, scale = 4, designId = `design-${Date.now()}` } = {}) => {
    if (!angles?.length) return [];
    const originalIndex = selectedAngleIndex ?? 0;
    const urls = [];

    for (let i = 0; i < angles.length; i++) {
      await switchAngleAndSettle(i);
      const filename = `${designId}-angle-${String(i + 1).padStart(2, "0")}.png`;
      const svg = designAreaRef.current?.getSVG?.();
      if (!svg) continue;
      await ensureSVGReady(designAreaRef);
      try {
        const { url } = (await handleExport(designAreaRef, { uploadToServer, scale, filename })) || {};
        if (uploadToServer && url) urls.push(url);
      } catch (e) {
        console.error("Export failed for angle", i, e);
      }
      await waitForFrames(1, 10);
    }

    if (originalIndex !== selectedAngleIndex) {
      await switchAngleAndSettle(originalIndex);
    }
    return urls;
  }, [angles, selectedAngleIndex, switchAngleAndSettle, designAreaRef]);

  return { exportAllAngles };
}