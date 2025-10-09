/**
 * useDesignAreaState.js
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Encapsulate all *local* DesignArea state and mutations (texts, images,
 *  selection, z-order) while delegating persistence to the parent via
 *  onTextsChange/onImagesChange. This keeps <DesignArea/> lightweight and
 *  predictable while still exposing a rich imperative API through the parent.
 *
 * RESPONSIBILITIES
 *  - Mirror `externalTexts` / `externalImages` into local state and keep them
 *    in sync whenever parents push new arrays.
 *  - Provide mutation helpers for text/image editing (position/size/rotation/
 *    style/visibility/add/delete) and selection changes.
 *  - Maintain z-order with bring-to-front / send-to-back helpers.
 *  - Offer a `replaceState` method to restore snapshots (undo/redo).
 *
 * INPUTS
 *  - coords:         { width, height } in pixels for clamping positions.
 *  - externalTexts:  Array<TextItem> from parent (source of truth).
 *  - externalImages: Array<ImageItem> from parent (source of truth).
 *  - onTextsChange:  (texts) => void — notify parent after any text mutation.
 *  - onImagesChange: (images) => void — notify parent after any image mutation.
 *  - onSelectionChange: (sel|null) => void — bubble selection changes upward.
 *
 * OUTPUT
 *  - Local state (texts, images, selectedTextId, selectedImageId)
 *  - A suite of mutation/select/z-order helpers consumed by DesignArea.
 *
 * NOTES
 *  - Incoming arrays are compared by JSON.stringify to detect external updates.
 *    This is simple and robust for plain objects; if items gain functions or
 *    circular refs, replace with a structural/identity diff.
 *  - Position clamping ensures items remain within the DesignArea’s pixel
 *    bounds, using current measured width/height of the area.
 */

import { useEffect, useMemo, useState } from "react";

export default function useDesignAreaState({
  coords,
  externalTexts,
  externalImages,
  onTextsChange,
  onImagesChange,
  onSelectionChange,
}) {
  // Local mirrors of parent-provided arrays. Mutations happen here first and
  // are immediately pushed upward via the on*Change callbacks.
  const [texts, setTexts] = useState(externalTexts);
  const [images, setImages] = useState(externalImages);

  // Single-selection model: either a text OR an image is selected.
  const [selectedImageId, setSelectedImageId] = useState(null);
  const [selectedTextId, setSelectedTextId] = useState(null);

  /**
   * Synchronise local texts/images when parents push new references.
   * We only replace local state when the contents differ to avoid wiping
   * local intermediate states unnecessarily.
   */
  useEffect(() => {
    setTexts((prev) => {
      const changed = JSON.stringify(prev) !== JSON.stringify(externalTexts);
      return changed ? externalTexts : prev;
    });
  }, [externalTexts]);

  useEffect(() => {
    setImages((prev) => {
      const changed = JSON.stringify(prev) !== JSON.stringify(externalImages);
      return changed ? externalImages : prev;
    });
  }, [externalImages]);

  // ------------------------- Z-ORDER UTILITIES ------------------------------

  /**
   * Return the highest z among all items, or -1 if none have z set.
   * Used to place new/raised items in front.
   */
  const getMaxZ = () => {
    const maxText = texts.reduce((m, t) => Math.max(m, t.z ?? -Infinity), -Infinity);
    const maxImg = images.reduce((m, i) => Math.max(m, i.z ?? -Infinity), -Infinity);
    const max = Math.max(maxText, maxImg);
    return Number.isFinite(max) ? max : -1;
  };

  /**
   * Return the lowest z among all items, or 0 if none have z set.
   * Used to send items behind others.
   */
  const getMinZ = () => {
    const minText = texts.reduce((m, t) => Math.min(m, t.z ?? +Infinity), +Infinity);
    const minImg = images.reduce((m, i) => Math.min(m, i.z ?? +Infinity), +Infinity);
    const min = Math.min(minText, minImg);
    return Number.isFinite(min) ? min : 0;
  };

  // ------------------------------ TEXT OPS ----------------------------------

  /**
   * Add a new text item roughly in the center of the area.
   * Sets `isEditing: true` so text is immediately editable.
   */
  const addText = () => {
    setTexts((prev) => {
      const zTop = getMaxZ() + 1;
      const updated = [
        ...prev,
        {
          id: Date.now(),                 // simple unique-ish id;
          x: coords.width / 2,
          y: coords.height / 2,
          text: "This is a new text item",
          isEditing: true,
          visible: true,
          rotation: 0,
          textAlign: "left",
          color: "#000000",
          isCurved: false,
          curveType: "Arch Up",
          curveIntensity: 0,
          z: zTop,
          flipX: false,
          flipY: false,
        },
      ];
      onTextsChange && onTextsChange(updated);
      return updated;
    });
  };

  /** Update the text content of an item by id. */
  const updateText = (id, newText) => {
    setTexts((items) => {
      const updated = items.map((i) => (i.id === id ? { ...i, text: newText } : i));
      onTextsChange && onTextsChange(updated);
      return updated;
    });
  };

  /**
   * Update text position with clamping so the item stays within bounds.
   * Accepts an object `{ x, y }` in DesignArea pixel coordinates.
   */
  const updateTextPosition = (id, pos) => {
    setTexts((items) => {
      const updated = items.map((item) => {
        if (item.id !== id) return item;
        const clampedX = Math.max(0, Math.min(pos.x, coords.width - (item.width || 0)));
        const clampedY = Math.max(0, Math.min(pos.y, coords.height - (item.height || 0)));
        return { ...item, x: clampedX, y: clampedY };
      });
      onTextsChange && onTextsChange(updated);
      return updated;
    });
  };

  /** Merge a partial style payload into the text item by id. */
  const updateTextStyle = (id, style) => {
    setTexts((items) => {
      const updated = items.map((item) => (item.id === id ? { ...item, ...style } : item));
      onTextsChange && onTextsChange(updated);
      return updated;
    });
  };

  /** Set absolute rotation (degrees) on a text item. */
  const updateTextRotation = (id, rotation) => {
    setTexts((items) => {
      const updated = items.map((item) => (item.id === id ? { ...item, rotation } : item));
      onTextsChange && onTextsChange(updated);
      return updated;
    });
  };

  /** Finish inline editing for a text item (e.g., blur/enter). */
  const finishEditing = (id) => {
    setTexts((items) => {
      const updated = items.map((item) => (item.id === id ? { ...item, isEditing: false } : item));
      onTextsChange && onTextsChange(updated);
      return updated;
    });
  };

  /** Toggle visibility for a text item. */
  const toggleTextVisibility = (id) => {
    setTexts((items) => {
      const updated = items.map((item) =>
        item.id === id ? { ...item, visible: !item.visible } : item
      );
      onTextsChange && onTextsChange(updated);
      return updated;
    });
  };

  /** Remove a text item from the canvas. */
  const deleteText = (id) => {
    setTexts((items) => {
      const updated = items.filter((i) => i.id !== id);
      onTextsChange && onTextsChange(updated);
      return updated;
    });
  };

  // ----------------------------- IMAGE OPS ----------------------------------

  /**
   * Add a new image with sensible defaults. Callers pass at least {id, x, y,
   * width, height, src}. We assign a top z and default visibility/flip flags.
   */
  const addImage = (imageData) => {
    setImages((prev) => {
      const zTop = getMaxZ() + 1;
      const updated = [
        ...prev,
        { z: zTop, flipX: false, flipY: false, visible: true, ...imageData },
      ];
      onImagesChange && onImagesChange(updated);
      return updated;
    });
  };

  /** Move image to an absolute X/Y (Was clamped but was removed due to it causing too many issues). */
  const updateImagePosition = (id, newX, newY) => {
    setImages((items) => {
      const updated = items.map((item) => (item.id === id ? { ...item, x: newX, y: newY } : item));
      onImagesChange && onImagesChange(updated);
      return updated;
    });
  };

  /**
   * Resize image and optionally shift its position in one pass.
   * Any of newX/newY can be omitted (will keep current).
   */
  const updateImageSize = (id, newWidth, newHeight, newX, newY) => {
    setImages((items) => {
      const updated = items.map((item) =>
        item.id === id
          ? {
              ...item,
              width: newWidth,
              height: newHeight,
              x: newX ?? item.x,
              y: newY ?? item.y,
            }
          : item
      );
      onImagesChange && onImagesChange(updated);
      return updated;
    });
  };

  /** Set absolute rotation (degrees) on an image. */
  const updateImageRotation = (id, newRotation) => {
    setImages((items) => {
      const updated = items.map((item) => (item.id === id ? { ...item, rotation: newRotation } : item));
      onImagesChange && onImagesChange(updated);
      return updated;
    });
  };

  /** Toggle visibility for an image item. */
  const toggleImageVisibility = (id) => {
    setImages((items) => {
      const updated = items.map((item) =>
        item.id === id ? { ...item, visible: !item.visible } : item
      );
      onImagesChange && onImagesChange(updated);
      return updated;
    });
  };

  /** Remove an image from the canvas. */
  const deleteImage = (id) => {
    setImages((items) => {
      const updated = items.filter((i) => i.id !== id);
      onImagesChange && onImagesChange(updated);
      return updated;
    });
  };

  // ------------------------- SELECTION & Z-ORDER ----------------------------

  /** Set text as selected object from the LayerPanel. */
  const selectTextFromLayer = (textId) => {
    setSelectedTextId(textId);
    setSelectedImageId(null);
    onSelectionChange && onSelectionChange({ type: "text", id: textId });
  };

  /** Set image as selected object from the LayerPanel. */
  const selectImageFromLayer = (imageId) => {
    setSelectedImageId(imageId);
    setSelectedTextId(null);
    onSelectionChange && onSelectionChange({ type: "image", id: imageId });
  };

  /** Clear any current selection and inform parent. */
  const clearSelection = () => {
    setSelectedTextId(null);
    setSelectedImageId(null);
    onSelectionChange && onSelectionChange(null);
  };

  /**
   * Raise an item above all others by assigning z = maxZ + 1.
   * `type` disambiguates text vs image namespace.
   */
  const bringToFront = (id, type) => {
    const nextZ = getMaxZ() + 1;
    if (type === "text") {
      setTexts((items) => {
        const updated = items.map((t) => (t.id === id ? { ...t, z: nextZ } : t));
        onTextsChange && onTextsChange(updated);
        return updated;
      });
    } else {
      setImages((items) => {
        const updated = items.map((i) => (i.id === id ? { ...i, z: nextZ } : i));
        onImagesChange && onImagesChange(updated);
        return updated;
      });
    }
  };

  /**
   * Push an item behind all others by assigning z = minZ - 1.
   */
  const sendToBack = (id, type) => {
    const nextZ = getMinZ() - 1;
    if (type === "text") {
      setTexts((items) => {
        const updated = items.map((t) => (t.id === id ? { ...t, z: nextZ } : t));
        onTextsChange && onTextsChange(updated);
        return updated;
      });
    } else {
      setImages((items) => {
        const updated = items.map((i) => (i.id === id ? { ...i, z: nextZ } : i));
        onImagesChange && onImagesChange(updated);
        return updated;
      });
    }
  };

  // ------------------------------ SNAPSHOT API ------------------------------

  /**
   * Replace entire local state (used by undo/redo). Also push to parents so
   * upstream history/UI stays in sync with the canvas.
   */
  const replaceState = ({ texts: newTexts = [], images: newImages = [] }) => {
    setTexts(newTexts);
    setImages(newImages);
    onTextsChange && onTextsChange(newTexts);
    onImagesChange && onImagesChange(newImages);
  };

  // Surface everything DesignArea needs.
  return {
    texts,
    images,
    selectedTextId,
    selectedImageId,

    // text ops
    addText,
    updateText,
    updateTextStyle,
    updateTextRotation,
    updateTextPosition,
    finishEditing,
    toggleTextVisibility,
    deleteText,

    // image ops
    addImage,
    updateImagePosition,
    updateImageSize,
    updateImageRotation,
    toggleImageVisibility,
    deleteImage,

    // selection & z-order
    setSelectedTextId,
    setSelectedImageId,
    selectTextFromLayer,
    selectImageFromLayer,
    clearSelection,
    bringToFront,
    sendToBack,

    // snapshots
    replaceState,
  };
}
