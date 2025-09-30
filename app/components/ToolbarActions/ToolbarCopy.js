/**
 * Duplicate selected text/image.
 * - Clones from parent arrays if provided, else falls back to DesignArea internals.
 * - Uses *WithComplete setters so snapshots are pushed.
 * - Defers selection until after DesignArea syncs.
 */
export function handleToolbarCopy({
  selectedLayerId,
  designAreaRef,
  setCanvasTexts,      
  setCanvasImages,     
  setSelectedLayerId,
  canvasTexts = [],
  canvasImages = [],
}) {
  if (!selectedLayerId) return;

  const [kind, rawId] = String(selectedLayerId).split("-");
  const idNum = Number(rawId);
  const idKey = Number.isNaN(idNum) ? rawId : idNum;

  const textsSrc  = (Array.isArray(canvasTexts) && canvasTexts.length)
    ? canvasTexts
    : (designAreaRef?.current?.texts ?? []);
  const imagesSrc = (Array.isArray(canvasImages) && canvasImages.length)
    ? canvasImages
    : (designAreaRef?.current?.images ?? []);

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

  const bumpZ = (z) => (typeof z === "number" ? z + 1 : z);

  if (kind === "text") {
    const original = textsSrc.find(t => String(t.id) === String(idKey));
    if (!original) return;

    const newId = Date.now();
    const clone = {
      ...original,
      id: newId,
      x: (original.x ?? 0) + 10,
      y: (original.y ?? 0) + 10,
      isEditing: false,
      visible: original.visible ?? true,
      flipX: original.flipX ?? false,
      flipY: original.flipY ?? false,
      z: bumpZ(original.z),
    };

    setCanvasTexts(prev => [...prev, clone]);
    setSelectedLayerId?.(`text-${newId}`);

    deferSelect(() => {
      designAreaRef?.current?.selectTextFromLayer?.(newId);
      designAreaRef?.current?.bringToFront?.(newId, "text");
    });
    return;
  }

  if (kind === "image") {
    const original = imagesSrc.find(i => String(i.id) === String(idKey));
    if (!original) return;

    const newId = Date.now();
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

    setCanvasImages(prev => [...prev, clone]);
    setSelectedLayerId?.(`image-${newId}`);

    deferSelect(() => {
      designAreaRef?.current?.selectImageFromLayer?.(newId);
      designAreaRef?.current?.bringToFront?.(newId, "image");
    });
  }
}