// Function to revert a layer to its initial creation state
// Uses parent state updates so DesignArea syncs via its external props.
// Handles string/number id mismatch and avoids restoring volatile flags (isEditing).

export function handleToolbarRevert({
  selectedLayerId,
  designAreaRef,
  setCanvasTexts,
  setCanvasImages,
  initialTexts,
  initialImages,
}) {
  if (!selectedLayerId) return;

  const [kind, rawId] = String(selectedLayerId).split("-");
  const numericId = Number(rawId);
  const idKey = Number.isNaN(numericId) ? rawId : numericId;

  if (kind === "text") {
    const initial = initialTexts.find(t => String(t.id) === String(idKey));
    if (!initial) {
      console.warn("[Revert] No initial state found for text id:", idKey, initialTexts);
      return;
    }

    const sanitizedInitial = { ...initial, isEditing: false };

    // Update parent state
    setCanvasTexts(prev =>
      prev.map(t => (String(t.id) === String(idKey) ? { ...sanitizedInitial } : t))
    );

    // Keep selection consistent
    designAreaRef?.current?.selectTextFromLayer?.(idKey);
    return;
  }

  if (kind === "image") {
    const initial = initialImages.find(img => String(img.id) === String(idKey));
    if (!initial) {
      console.warn("[Revert] No initial state found for image id:", idKey, initialImages);
      return;
    }

    setCanvasImages(prev =>
      prev.map(img => (String(img.id) === String(idKey) ? { ...initial } : img))
    );

    // Keep selection consistent
    designAreaRef?.current?.selectImageFromLayer?.(idKey);
  }
}