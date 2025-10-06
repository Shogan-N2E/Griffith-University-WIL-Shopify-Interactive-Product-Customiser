/** Undo/redo + snapshotting and “complete” setters */
import { useCallback, useEffect } from "react";
import { useCustomiserCtx } from "../state/CustomiserProvider";

export default function useHistory() {
  const {
    designAreaRef,
    canvasTexts, setCanvasTexts,
    canvasImages, setCanvasImages,
    undoStack, setUndoStack,
    redoStack, setRedoStack,
    isRestoringRef, lastSnapshotRef,
    initialTexts, setInitialTexts,
    initialImages, setInitialImages,
  } = useCustomiserCtx();

  const pushSnapshot = useCallback((snap) => {
    const normalized = {
      texts: Array.isArray(snap.texts) ? snap.texts.map((t) => ({ ...t })) : [],
      images: Array.isArray(snap.images) ? snap.images.map((i) => ({ ...i })) : [],
    };
    const s = JSON.stringify(normalized);
    if (lastSnapshotRef.current === s) return;
    lastSnapshotRef.current = s;
    setUndoStack((prev) => {
      const next = [...prev, normalized];
      if (next.length > 50) next.shift();
      return next;
    });
    setRedoStack([]);
  }, [lastSnapshotRef, setUndoStack, setRedoStack]);

  // Debounced snapshots on ANY canvas change (skips while restoring)
  useEffect(() => {
    if (isRestoringRef.current) return;
    const handle = setTimeout(() => {
      pushSnapshot({ texts: canvasTexts, images: canvasImages });
    }, 250);
    return () => clearTimeout(handle);
  }, [canvasTexts, canvasImages, isRestoringRef, pushSnapshot]);

  // Capture first-seen initial states for revert semantics
  useEffect(() => {
    if (!canvasTexts.length) return;
    setInitialTexts((prev) => {
      const have = new Set(prev.map((t) => String(t.id)));
      const add = canvasTexts.filter((t) => !have.has(String(t.id))).map((t) => ({ ...t }));
      return add.length ? [...prev, ...add] : prev;
    });
  }, [canvasTexts, setInitialTexts]);

  useEffect(() => {
    if (!canvasImages.length) return;
    setInitialImages((prev) => {
      const have = new Set(prev.map((i) => String(i.id)));
      const add = canvasImages.filter((i) => !have.has(String(i.id))).map((i) => ({ ...i }));
      return add.length ? [...prev, ...add] : prev;
    });
  }, [canvasImages, setInitialImages]);

  // Undo / Redo
  const undo = useCallback(() => {
    if (!undoStack.length || !designAreaRef.current?.replaceState) return;
    const prevSnapshot = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    const current = { texts: canvasTexts.map((t) => ({ ...t })), images: canvasImages.map((i) => ({ ...i })) };
    setRedoStack((prev) => [...prev, current]);
    isRestoringRef.current = true;
    designAreaRef.current.replaceState(prevSnapshot);
    setCanvasTexts(prevSnapshot.texts || []);
    setCanvasImages(prevSnapshot.images || []);
    lastSnapshotRef.current = JSON.stringify(prevSnapshot);
    setTimeout(() => { isRestoringRef.current = false; }, 0);
  }, [undoStack, designAreaRef, canvasTexts, canvasImages, setUndoStack, setRedoStack, setCanvasTexts, setCanvasImages, isRestoringRef, lastSnapshotRef]);

  const redo = useCallback(() => {
    if (!redoStack.length || !designAreaRef.current?.replaceState) return;
    const nextSnapshot = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    const current = { texts: canvasTexts.map((t) => ({ ...t })), images: canvasImages.map((i) => ({ ...i })) };
    setUndoStack((prev) => [...prev, current]);
    isRestoringRef.current = true;
    designAreaRef.current.replaceState(nextSnapshot);
    setCanvasTexts(nextSnapshot.texts || []);
    setCanvasImages(nextSnapshot.images || []);
    lastSnapshotRef.current = JSON.stringify(nextSnapshot);
    setTimeout(() => { isRestoringRef.current = false; }, 0);
  }, [redoStack, designAreaRef, canvasTexts, canvasImages, setUndoStack, setRedoStack, setCanvasTexts, setCanvasImages, isRestoringRef, lastSnapshotRef]);

  // Setters that also push snapshots and capture initial*
  const setCanvasTextsWithComplete = useCallback((updater) => {
    setCanvasTexts((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      if (!initialTexts.length && next.length) setInitialTexts(next.map((t) => ({ ...t })));
      if (!isRestoringRef.current) setTimeout(() => pushSnapshot({ texts: next, images: canvasImages }), 0);
      return next;
    });
  }, [setCanvasTexts, initialTexts.length, setInitialTexts, isRestoringRef, pushSnapshot, canvasImages]);

  const setCanvasImagesWithComplete = useCallback((updater) => {
    setCanvasImages((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      if (!initialImages.length && next.length) setInitialImages(next.map((i) => ({ ...i })));
      if (!isRestoringRef.current) setTimeout(() => pushSnapshot({ texts: canvasTexts, images: next }), 0);
      return next;
    });
  }, [setCanvasImages, initialImages.length, setInitialImages, isRestoringRef, pushSnapshot, canvasTexts]);

  return { pushSnapshot, undo, redo, setCanvasTextsWithComplete, setCanvasImagesWithComplete, initialTexts, initialImages };
}