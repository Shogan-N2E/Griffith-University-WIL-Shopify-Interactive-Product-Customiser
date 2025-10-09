// ToolbarRevert.js

/**
 * Revert the currently selected layer (text or image) back to its
 * initial/creation state.
 *
 * OVERVIEW
 * ----------------------------------------------------------------------------
 * - Looks up the selected item's "initial" snapshot from `initialTexts` or
 *   `initialImages`.
 * - For text, ensures we do NOT re-activate inline editing (`isEditing: false`).
 * - Uses the parent-provided setters so DesignArea receives updated props and
 *   history snapshots (when using the *WithComplete wrappers).
 * - Keeps the selection stable by re-selecting the reverted item.
 *
 * PARAMETERS
 * ----------------------------------------------------------------------------
 * selectedLayerId   String           "text-<id>" | "image-<id>" (current selection)
 * designAreaRef     React.RefObject  Ref to DesignArea imperative API (for re-select)
 * setCanvasTexts    Function         Parent setter for text items (use *WithComplete)
 * setCanvasImages   Function         Parent setter for image items (use *WithComplete)
 * initialTexts      Array<TextItem>  Snapshots of text items at creation time
 * initialImages     Array<ImageItem> Snapshots of image items at creation time
 *
 * NOTES
 * ----------------------------------------------------------------------------
 * - Handles string/number mismatches for IDs by comparing via String(id).
 * - If an initial snapshot for the id isn't found, we log a warning and bail.
 * - No functional changes are made here—only state replacements via setters.
 */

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
  // No selection → no-op
  if (!selectedLayerId) return;

  // Parse "kind-id" into kind ("text" | "image") and normalized id (string or number)
  const [kind, rawId] = String(selectedLayerId).split("-");
  const numericId = Number(rawId);
  const idKey = Number.isNaN(numericId) ? rawId : numericId;

  // ---------------------------- TEXT REVERT ---------------------------------
  if (kind === "text") {
    // Find the initial snapshot for this text id
    const initial = initialTexts.find(t => String(t.id) === String(idKey));
    if (!initial) {
      console.warn("[Revert] No initial state found for text id:", idKey, initialTexts);
      return;
    }

    // Avoid reviving isEditing=true on revert (stability/UX)
    const sanitizedInitial = { ...initial, isEditing: false };

    // Replace the matching item in parent state
    // (*WithComplete setters will also push an undo snapshot upstream)
    setCanvasTexts(prev =>
      prev.map(t => (String(t.id) === String(idKey) ? { ...sanitizedInitial } : t))
    );

    // Keep selection consistent in DesignArea (optional, non-destructive)
    designAreaRef?.current?.selectTextFromLayer?.(idKey);
    return;
  }

  // ---------------------------- IMAGE REVERT --------------------------------
  if (kind === "image") {
    // Find the initial snapshot for this image id
    const initial = initialImages.find(img => String(img.id) === String(idKey));
    if (!initial) {
      console.warn("[Revert] No initial state found for image id:", idKey, initialImages);
      return;
    }

    // Replace the matching item in parent state with its initial snapshot
    setCanvasImages(prev =>
      prev.map(img => (String(img.id) === String(idKey) ? { ...initial } : img))
    );

    // Keep selection consistent in DesignArea (optional, non-destructive)
    designAreaRef?.current?.selectImageFromLayer?.(idKey);
  }
}
