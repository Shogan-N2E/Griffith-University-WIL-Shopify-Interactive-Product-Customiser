/**
 * ToolbarCopy.js
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Duplicate the currently selected layer (text or image), add the clone to
 *  canvas state, and select/raise the new clone in the DesignArea.
 *
 * BEHAVIOR
 *  - Determines selected kind/id from `selectedLayerId` ("text-<id>" | "image-<id>").
 *  - Clones from the parent-provided arrays (`canvasTexts`/`canvasImages`) when
 *    available; otherwise falls back to DesignArea internals (ref.current.*).
 *  - Offsets the clone by (+10, +10), bumps its z when present, keeps visibility/flip flags.
 *  - Uses the *WithComplete setters to ensure history snapshots occur upstream.
 *  - Defers programmatic selection with double `requestAnimationFrame` to allow
 *    DesignArea to ingest the new state before attempting selection/bring-to-front.
 */

/**
 * Duplicate selected text/image.
 * - Clones from parent arrays if provided, else falls back to DesignArea internals.
 * - Uses *WithComplete setters so snapshots are pushed.
 * - Defers selection until after DesignArea syncs.
 */
export function handleToolbarCopy({
  selectedLayerId,
  designAreaRef,
  setCanvasTexts,      // state setter (history-aware) for text items
  setCanvasImages,     // state setter (history-aware) for image items
  setSelectedLayerId,  // updates global selection (e.g., for sidebars/toolbars)
  canvasTexts = [],
  canvasImages = [],
}) {
  // No-op if nothing is selected
  if (!selectedLayerId) return;

  // Parse "kind-id" (e.g., "text-123" or "image-456")
  const [kind, rawId] = String(selectedLayerId).split("-");
  const idNum = Number(rawId);
  const idKey = Number.isNaN(idNum) ? rawId : idNum; // handle string IDs just in case

  // Prefer parent arrays (source of truth for history), fallback to DesignArea mirrors
  const textsSrc  = (Array.isArray(canvasTexts) && canvasTexts.length)
    ? canvasTexts
    : (designAreaRef?.current?.texts ?? []);
  const imagesSrc = (Array.isArray(canvasImages) && canvasImages.length)
    ? canvasImages
    : (designAreaRef?.current?.images ?? []);

  // Helper: defer a callback until after two RAFs (or setTimeout fallback)
  // This gives React state a chance to propagate into DesignArea before we
  // attempt programmatic selection/bring-to-front on the new clone.
  const deferSelect = (selectFn) => {
    // wait a frame so DesignArea useEffect syncs internal state
    if (typeof window !== "undefined" && "requestAnimationFrame" in window) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => selectFn?.());
      });
    } else {
      setTimeout(() => setTimeout(() => selectFn?.(), 0), 0);
    }
  };

  // Helper: bump z by +1 only if it is a number (preserves undefined/null)
  const bumpZ = (z) => (typeof z === "number" ? z + 1 : z);

  // --------------------------- TEXT CLONE -----------------------------------
  if (kind === "text") {
    // Locate the original text by id (string-safe compare)
    const original = textsSrc.find(t => String(t.id) === String(idKey));
    if (!original) return;

    // New id via epoch millis (consistent with other parts of the app)
    const newId = Date.now();

    // Shallow clone with small positional offset; keep flags; bump z when present
    const clone = {
      ...original,
      id: newId,
      x: (original.x ?? 0) + 10,
      y: (original.y ?? 0) + 10,
      isEditing: false,                 // cloned item starts not in edit mode
      visible: original.visible ?? true,
      flipX: original.flipX ?? false,
      flipY: original.flipY ?? false,
      z: bumpZ(original.z),
    };

    // Push into canvas state to record a history snapshot
    setCanvasTexts(prev => [...prev, clone]);

    // Optimistically set global selection
    setSelectedLayerId?.(`text-${newId}`);

    // After DesignArea syncs, programmatically select + raise in z-order
    deferSelect(() => {
      designAreaRef?.current?.selectTextFromLayer?.(newId);
      designAreaRef?.current?.bringToFront?.(newId, "text");
    });
    return;
  }

  // --------------------------- IMAGE CLONE ----------------------------------
  if (kind === "image") {
    // Locate the original image by id (string-safe compare)
    const original = imagesSrc.find(i => String(i.id) === String(idKey));
    if (!original) return;

    // New id via current time
    const newId = Date.now();

    // Shallow clone with positional offset and preserved flags; bump z when present
    const clone = {
      ...original,
      id: newId,
      x: (original.x ?? 0) + 10,
      y: (original.y ?? 0) + 10,
      visible: original.visible ?? true,
      flipX: original.flipX ?? false,
      flipY: original.flipY ?? false,
      z: bumpZ(original.z),
    };

    // Push into canvas state to record a history snapshot
    setCanvasImages(prev => [...prev, clone]);

    // Optimistically set global selection
    setSelectedLayerId?.(`image-${newId}`);

    // After DesignArea syncs, programmatically select + raise in z-order
    deferSelect(() => {
      designAreaRef?.current?.selectImageFromLayer?.(newId);
      designAreaRef?.current?.bringToFront?.(newId, "image");
    });
  }
}
