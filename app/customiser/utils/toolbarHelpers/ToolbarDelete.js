// ToolbarDelete.js

/**
 * Deletes the selected layer and selects next layer.
 *
 * BEHAVIOR OVERVIEW
 * ----------------------------------------------------------------------------
 * - Parses `selectedLayerId` in the form "text-<id>" or "image-<id>".
 * - Removes the matching item from the corresponding canvas array
 *   (`canvasTexts` or `canvasImages`) via the supplied state setter.
 * - Computes which remaining layer should become selected next:
 *     • Prefer the item at the same index as the removed one.
 *     • If that index is out of range, select the previous item (if any).
 *     • If nothing remains, clear selection and tell DesignArea to clear.
 * - Notifies the DesignArea of the new selection using its imperative API
 *   so the on-canvas selection highlight stays in sync with global state.
 *
 * INPUTS
 * ----------------------------------------------------------------------------
 * selectedLayerId   String | null  "text-<id>" | "image-<id>" currently selected.
 * designAreaRef     Ref             Ref to DesignArea imperative API.
 * setCanvasTexts    Function        Setter for canvas text items (history-aware).
 * setCanvasImages   Function        Setter for canvas image items (history-aware).
 * setSelectedLayerId Function       Updates the global selected layer id.
 * canvasTexts       Array           Current list of text items (mirrors canvas).
 * canvasImages      Array           Current list of image items (mirrors canvas).
 * setLayers         Function?       Legacy fallback setter for static layers.
 * layers            Array?          Legacy fallback list of layers.
 *
 * NOTES
 * ----------------------------------------------------------------------------
 * - Uses local helpers to build a flattened layer list for index calculations.
 * - Stops short if `selectedLayerId` is falsy (no-op).
 * - Keeps all mutations pure (returns new arrays from setters).
 */
export function handleToolbarDelete({
  selectedLayerId,
  designAreaRef,
  setCanvasTexts,
  setCanvasImages,
  setSelectedLayerId,
  canvasTexts = [],
  canvasImages = [],
  setLayers,
  layers
}) {
  // Nothing selected → nothing to delete.
  if (!selectedLayerId) return;

  // Parse "kind-id" (e.g., "text-123" or "image-456"); support numeric or string IDs.
  const [kind, rawId] = String(selectedLayerId).split("-");
  const idNum = Number(rawId);
  const idKey = Number.isNaN(idNum) ? rawId : idNum;

  // Build a simplified, flat list of current layers to compute indices.
  const buildDisplayLayers = (texts, images) => ([
    ...texts.map(t => ({ id: `text-${t.id}`,  type: 'text',  originalId: t.id })),
    ...images.map(i => ({ id: `image-${i.id}`, type: 'image', originalId: i.id })),
  ]);

  // Determine index of the item being removed to inform "next selection".
  const currentLayers = buildDisplayLayers(canvasTexts, canvasImages);
  const removedIndex = currentLayers.findIndex(l => l.id === selectedLayerId);

  // After removal, choose the next item to select and reflect that in both
  // global state (selectedLayerId) and the DesignArea's internal selection.
  const selectNextFrom = (texts, images) => {
    const remaining = buildDisplayLayers(texts, images);

    // If nothing remains, clear selection globally and in DesignArea.
    if (remaining.length === 0) {
      setSelectedLayerId(null);
      designAreaRef?.current?.clearSelection?.();
      return;
    }

    // Prefer the same index; otherwise select the previous item (if any).
    let idx = removedIndex;
    if (idx < 0 || idx >= remaining.length) idx = Math.min(remaining.length - 1, Math.max(0, removedIndex - 1));
    const next = remaining[idx];

    // Update global selection id.
    setSelectedLayerId(next.id);

    // Inform DesignArea to select the corresponding underlying item.
    if (next.type === 'text') {
      designAreaRef?.current?.selectTextFromLayer?.(next.originalId);
    } else if (next.type === 'image') {
      designAreaRef?.current?.selectImageFromLayer?.(next.originalId);
    }
  };

  // ---------------------------- TEXT DELETE ---------------------------------
  if (kind === 'text') {
    setCanvasTexts(prev => {
      // Remove by id (string-safe comparison).
      const nextTexts = prev.filter(t => String(t.id) !== String(idKey));
      // Compute the next selection against new texts + current images.
      selectNextFrom(nextTexts, canvasImages);
      return nextTexts;
    });
    return;
  }

  // ---------------------------- IMAGE DELETE --------------------------------
  if (kind === 'image') {
    setCanvasImages(prev => {
      // Remove by id (string-safe comparison).
      const nextImages = prev.filter(i => String(i.id) !== String(idKey));
      // Compute the next selection against current texts + new images.
      selectNextFrom(canvasTexts, nextImages);
      return nextImages;
    });
    return;
  }

  // ---------------------------- LEGACY FALLBACK -----------------------------
  // For older codepaths that used a single `layers` array instead of
  // separate text/image arrays. If present, keep behavior consistent:
  if (setLayers && layers) {
    const nextLayers = layers.filter(l => l.id !== selectedLayerId);
    setLayers(nextLayers);
    if (nextLayers.length) {
      setSelectedLayerId(nextLayers[0].id);
    } else {
      setSelectedLayerId(null);
    }
  }
}
