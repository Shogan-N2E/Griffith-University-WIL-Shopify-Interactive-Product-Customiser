// Function to revert a layer to its initial creation state
// Uses parent state updates so DesignArea syncs via its external props.
// Handles string/number id mismatch and avoids restoring volatile flags (isEditing).

export function handleToolbarRevert({
  selectedLayerId,
  designAreaRef,
  setCanvasTexts,   // pass setCanvasTextsWithComplete from route
  setCanvasImages,  // pass setCanvasImagesWithComplete from route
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

    // Avoid reviving isEditing=true on revert
    const sanitizedInitial = { ...initial, isEditing: false };

    // Update parent state (your *WithComplete wrappers* will also push an undo snapshot)
    setCanvasTexts(prev =>
      prev.map(t => (String(t.id) === String(idKey) ? { ...sanitizedInitial } : t))
    );

    // Keep selection consistent (optional)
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

    // Keep selection consistent (optional)
    designAreaRef?.current?.selectImageFromLayer?.(idKey);
  }
}