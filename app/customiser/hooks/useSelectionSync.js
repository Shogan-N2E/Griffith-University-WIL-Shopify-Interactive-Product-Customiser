/**
 * useSelectionSync.js
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Normalise selection change events from the canvas/MainCanvas/DesignArea and
 *  reflect them into global context as a stable `selectedLayerId` string.
 *
 * API
 *  - handleSelectionChange(selection | null)
 *      selection: { type: 'text' | 'image', id: number } | null
 *      Sets selectedLayerId to `text-<id>` / `image-<id>` or clears when null.
 *
 * SAFETY & NOTES
 *  - Unknown selection types are ignored and selection is cleared.
 *  - Keeps the formatting logic in one place so all callers stay consistent.
 */
import { useCallback } from "react";
import { useCustomiserCtx } from "../state/CustomiserProvider";

export default function useSelectionSync() {
  const { setSelectedLayerId } = useCustomiserCtx();

  const handleSelectionChange = useCallback((selection) => {
    if (!selection) {
      setSelectedLayerId(null);
      return;
    }
    const { type, id } = selection;
    if (type === "text")  setSelectedLayerId(`text-${id}`);
    else if (type === "image") setSelectedLayerId(`image-${id}`);
    else setSelectedLayerId(null);
  }, [setSelectedLayerId]);

  return { handleSelectionChange };
}