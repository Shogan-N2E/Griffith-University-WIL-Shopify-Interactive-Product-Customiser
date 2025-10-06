// Toggle horizontal flip (scaleX(-1)) on selected element (text or image)
export function handleToolbarFlipHorizontal({
  selectedLayerId,
  setCanvasTexts,
  setCanvasImages,
}) {
  if (!selectedLayerId) return;

  const [kind, rawId] = String(selectedLayerId).split("-");
  const idNum = Number(rawId);
  const idKey = Number.isNaN(idNum) ? rawId : idNum;

  if (kind === "text") {
    setCanvasTexts(prev =>
      prev.map(t =>
        String(t.id) === String(idKey) ? { ...t, flipX: !t.flipX } : t
      )
    );
    return;
  }

  if (kind === "image") {
    setCanvasImages(prev =>
      prev.map(i =>
        String(i.id) === String(idKey) ? { ...i, flipX: !i.flipX } : i
      )
    );
  }
}