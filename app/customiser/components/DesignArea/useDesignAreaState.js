import { useEffect, useMemo, useState } from "react";

export default function useDesignAreaState({
  coords,
  externalTexts,
  externalImages,
  onTextsChange,
  onImagesChange,
  onSelectionChange,
}) {
  const [texts, setTexts] = useState(externalTexts);
  const [images, setImages] = useState(externalImages);
  const [selectedImageId, setSelectedImageId] = useState(null);
  const [selectedTextId, setSelectedTextId] = useState(null);

  // Sync in from parent
  useEffect(() => {
    setTexts(prev => {
      const changed = JSON.stringify(prev) !== JSON.stringify(externalTexts);
      return changed ? externalTexts : prev;
    });
  }, [externalTexts]);

  useEffect(() => {
    setImages(prev => {
      const changed = JSON.stringify(prev) !== JSON.stringify(externalImages);
      return changed ? externalImages : prev;
    });
  }, [externalImages]);

  // ----- Z helpers -----
  const getMaxZ = () => {
    const maxText = texts.reduce((m, t) => Math.max(m, t.z ?? -Infinity), -Infinity);
    const maxImg  = images.reduce((m, i) => Math.max(m, i.z ?? -Infinity), -Infinity);
    const max = Math.max(maxText, maxImg);
    return Number.isFinite(max) ? max : -1;
  };
  const getMinZ = () => {
    const minText = texts.reduce((m, t) => Math.min(m, t.z ?? +Infinity), +Infinity);
    const minImg  = images.reduce((m, i) => Math.min(m, i.z ?? +Infinity), +Infinity);
    const min = Math.min(minText, minImg);
    return Number.isFinite(min) ? min : 0;
  };

  // ----- Text ops -----
  const addText = () => {
    setTexts(prev => {
      const zTop = getMaxZ() + 1;
      const updated = [
        ...prev,
        {
          id: Date.now(),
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

  const updateText = (id, newText) => {
    setTexts(items => {
      const updated = items.map(i => (i.id === id ? { ...i, text: newText } : i));
      onTextsChange && onTextsChange(updated);
      return updated;
    });
  };

  const updateTextPosition = (id, pos) => {
    setTexts(items => {
      const updated = items.map(item => {
        if (item.id !== id) return item;
        const clampedX = Math.max(0, Math.min(pos.x, coords.width - (item.width || 0)));
        const clampedY = Math.max(0, Math.min(pos.y, coords.height - (item.height || 0)));
        return { ...item, x: clampedX, y: clampedY };
      });
      onTextsChange && onTextsChange(updated);
      return updated;
    });
  };

  const updateTextStyle = (id, style) => {
    setTexts(items => {
      const updated = items.map(item => (item.id === id ? { ...item, ...style } : item));
      onTextsChange && onTextsChange(updated);
      return updated;
    });
  };

  const updateTextRotation = (id, rotation) => {
    setTexts(items => {
      const updated = items.map(item => (item.id === id ? { ...item, rotation } : item));
      onTextsChange && onTextsChange(updated);
      return updated;
    });
  };

  const finishEditing = (id) => {
    setTexts(items => {
      const updated = items.map(item => (item.id === id ? { ...item, isEditing: false } : item));
      onTextsChange && onTextsChange(updated);
      return updated;
    });
  };

  const toggleTextVisibility = (id) => {
    setTexts(items => {
      const updated = items.map(item => (item.id === id ? { ...item, visible: !item.visible } : item));
      onTextsChange && onTextsChange(updated);
      return updated;
    });
  };

  const deleteText = (id) => {
    setTexts(items => {
      const updated = items.filter(i => i.id !== id);
      onTextsChange && onTextsChange(updated);
      return updated;
    });
  };

  // ----- Image ops -----
  const addImage = (imageData) => {
    setImages(prev => {
      const zTop = getMaxZ() + 1;
      const updated = [...prev, { z: zTop, flipX: false, flipY: false, visible: true, ...imageData }];
      onImagesChange && onImagesChange(updated);
      return updated;
    });
  };

  const updateImagePosition = (id, newX, newY) => {
    setImages(items => {
      const updated = items.map(item => (item.id === id ? { ...item, x: newX, y: newY } : item));
      onImagesChange && onImagesChange(updated);
      return updated;
    });
  };

  const updateImageSize = (id, newWidth, newHeight, newX, newY) => {
    setImages(items => {
      const updated = items.map(item =>
        item.id === id
          ? { ...item, width: newWidth, height: newHeight, x: newX ?? item.x, y: newY ?? item.y }
          : item
      );
      onImagesChange && onImagesChange(updated);
      return updated;
    });
  };

  const updateImageRotation = (id, newRotation) => {
    setImages(items => {
      const updated = items.map(item => (item.id === id ? { ...item, rotation: newRotation } : item));
      onImagesChange && onImagesChange(updated);
      return updated;
    });
  };

  const toggleImageVisibility = (id) => {
    setImages(items => {
      const updated = items.map(item => (item.id === id ? { ...item, visible: !item.visible } : item));
      onImagesChange && onImagesChange(updated);
      return updated;
    });
  };

  const deleteImage = (id) => {
    setImages(items => {
      const updated = items.filter(i => i.id !== id);
      onImagesChange && onImagesChange(updated);
      return updated;
    });
  };

  // ----- Selection + z-order -----
  const selectTextFromLayer = (textId) => {
    setSelectedTextId(textId);
    setSelectedImageId(null);
    onSelectionChange && onSelectionChange({ type: "text", id: textId });
  };
  const selectImageFromLayer = (imageId) => {
    setSelectedImageId(imageId);
    setSelectedTextId(null);
    onSelectionChange && onSelectionChange({ type: "image", id: imageId });
  };
  const clearSelection = () => {
    setSelectedTextId(null);
    setSelectedImageId(null);
    onSelectionChange && onSelectionChange(null);
  };

  const bringToFront = (id, type) => {
    const nextZ = getMaxZ() + 1;
    if (type === "text") {
      setTexts(items => {
        const updated = items.map(t => (t.id === id ? { ...t, z: nextZ } : t));
        onTextsChange && onTextsChange(updated);
        return updated;
      });
    } else {
      setImages(items => {
        const updated = items.map(i => (i.id === id ? { ...i, z: nextZ } : i));
        onImagesChange && onImagesChange(updated);
        return updated;
      });
    }
  };

  const sendToBack = (id, type) => {
    const nextZ = getMinZ() - 1;
    if (type === "text") {
      setTexts(items => {
        const updated = items.map(t => (t.id === id ? { ...t, z: nextZ } : t));
        onTextsChange && onTextsChange(updated);
        return updated;
      });
    } else {
      setImages(items => {
        const updated = items.map(i => (i.id === id ? { ...i, z: nextZ } : i));
        onImagesChange && onImagesChange(updated);
        return updated;
      });
    }
  };

  // ----- Replace whole state (for undo/redo) -----
  const replaceState = ({ texts: newTexts = [], images: newImages = [] }) => {
    setTexts(newTexts);
    setImages(newImages);
    onTextsChange && onTextsChange(newTexts);
    onImagesChange && onImagesChange(newImages);
  };

  return {
    texts, images,
    selectedTextId, selectedImageId,

    addText, updateText, updateTextStyle, updateTextRotation,
    updateTextPosition, finishEditing, toggleTextVisibility, deleteText,

    addImage, updateImagePosition, updateImageSize, updateImageRotation,
    toggleImageVisibility, deleteImage,

    setSelectedTextId, setSelectedImageId,
    selectTextFromLayer, selectImageFromLayer, clearSelection,

    bringToFront, sendToBack,

    replaceState,
  };
}
