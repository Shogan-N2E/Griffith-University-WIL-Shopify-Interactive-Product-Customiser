// ToolbarFlipHorizontal.js

/**
 * Toggle horizontal flip (scaleX(-1)) on the currently selected element.
 *
 * OVERVIEW
 * ----------------------------------------------------------------------------
 * - `selectedLayerId` is a string like "text-123" or "image-456".
 * - Parses the kind ("text" | "image") and the underlying numeric/string id.
 * - For the matching collection (texts or images), flips the `flipX` boolean
 *   on the item with the parsed id.
 * - Uses the provided setters so that upstream history/snapshots are captured.
 *
 * PARAMETERS
 * ----------------------------------------------------------------------------
 * selectedLayerId   String | null   The active layer id in "type-<id>" form.
 * setCanvasTexts    Function        Setter for text items array.
 * setCanvasImages   Function        Setter for image items array.
 *
 * NOTES
 * ----------------------------------------------------------------------------
 * - No-ops if there is no selection (`selectedLayerId` falsy).
 * - Robust to numeric or string IDs (string-compare both sides).
 * - Only toggles the target item's `flipX`; other properties unchanged.
 */
export function handleToolbarFlipHorizontal({
  selectedLayerId,
  setCanvasTexts,
  setCanvasImages,
}) {
  // Guard: nothing selected → do nothing.
  if (!selectedLayerId) return;

  // Parse "kind-id" (e.g., "text-123", "image-abc").
  const [kind, rawId] = String(selectedLayerId).split("-");
  const idNum = Number(rawId);
  const idKey = Number.isNaN(idNum) ? rawId : idNum;

  // Flip TEXT horizontally by toggling `flipX`.
  if (kind === "text") {
    setCanvasTexts(prev =>
      prev.map(t =>
        String(t.id) === String(idKey) ? { ...t, flipX: !t.flipX } : t
      )
    );
    return;
  }

  // Flip IMAGE horizontally by toggling `flipX`.
  if (kind === "image") {
    setCanvasImages(prev =>
      prev.map(i =>
        String(i.id) === String(idKey) ? { ...i, flipX: !i.flipX } : i
      )
    );
  }
}
