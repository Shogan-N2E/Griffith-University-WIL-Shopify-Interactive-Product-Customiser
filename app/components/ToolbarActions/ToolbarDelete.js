// components/ToolbarActions/ToolbarDelete.js

/**
 * Deletes the selected layer and selects a sensible next layer.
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
  if (!selectedLayerId) return;

  const [kind, rawId] = String(selectedLayerId).split("-");
  const idNum = Number(rawId);
  const idKey = Number.isNaN(idNum) ? rawId : idNum;

  const buildDisplayLayers = (texts, images) => ([
    ...texts.map(t => ({ id: `text-${t.id}`,  type: 'text',  originalId: t.id })),
    ...images.map(i => ({ id: `image-${i.id}`, type: 'image', originalId: i.id })),
  ]);

  const currentLayers = buildDisplayLayers(canvasTexts, canvasImages);
  const removedIndex = currentLayers.findIndex(l => l.id === selectedLayerId);

  const selectNextFrom = (texts, images) => {
    const remaining = buildDisplayLayers(texts, images);
    if (remaining.length === 0) {
      setSelectedLayerId(null);
      designAreaRef?.current?.clearSelection?.();
      return;
    }

    let idx = removedIndex;
    if (idx < 0 || idx >= remaining.length) idx = Math.min(remaining.length - 1, Math.max(0, removedIndex - 1));
    const next = remaining[idx];

    setSelectedLayerId(next.id);
    if (next.type === 'text') {
      designAreaRef?.current?.selectTextFromLayer?.(next.originalId);
    } else if (next.type === 'image') {
      designAreaRef?.current?.selectImageFromLayer?.(next.originalId);
    }
  };

  if (kind === 'text') {
    setCanvasTexts(prev => {
      const nextTexts = prev.filter(t => String(t.id) !== String(idKey));
      // compute next selection against updated texts + current images
      selectNextFrom(nextTexts, canvasImages);
      return nextTexts;
    });
    return;
  }

  if (kind === 'image') {
    setCanvasImages(prev => {
      const nextImages = prev.filter(i => String(i.id) !== String(idKey));
      // compute next selection against current texts + updated images
      selectNextFrom(canvasTexts, nextImages);
      return nextImages;
    });
    return;
  }

  // Fallback for legacy static layers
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
