import React, { forwardRef, useState, useImperativeHandle, useEffect } from "react";
import TextItem from "./TextItem";
import { ImageItem } from "./Image";

// The DesignArea component represents the editable canvas where text and images can be placed.
// It uses forwardRef so the parent(canvas.jsx) can directly call functions.
const DesignArea = forwardRef(({ coords, texts: externalTexts = [], images: externalImages = [], onTextsChange, onImagesChange, onSelectionChange }, ref) => {
  const { x, y, width, height } = coords;

  //-----States----
  const [texts, setTexts] = useState(externalTexts); // Text Objects
  const [images, setImages] = useState(externalImages); // Image Objects
  const [selectedImageId, setSelectedImageId] = useState(null); // Selected Image object
  const [selectedTextId, setSelectedTextId] = useState(null); //Selected Text object

  // When parent sends new texts/images, update local state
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

  // Update the content of a text item
  const updateText = (id, newText) => {
    setTexts(items => {
      const updated = items.map(item =>
        item.id === id ? { ...item, text: newText } : item
      );
      if (onTextsChange) onTextsChange(updated);
      return updated;
    });
  };

  // Update position of a text item while clamping to canvas boundaries
  const updatePosition = (id, pos) => {
    setTexts(items => {
      const updated = items.map(item => {
        if (item.id !== id) return item;
        const clampedX = Math.max(0, Math.min(pos.x, coords.width - (item.width || 0)));
        const clampedY = Math.max(0, Math.min(pos.y, coords.height - (item.height || 0)));
        return { ...item, x: clampedX, y: clampedY };
      });
      if (onTextsChange) onTextsChange(updated);
      return updated;
    });
  };

    // Update multiple style properties (e.g., font, size, color) of a text item
  const updateTextStyle = (id, style) => {
    setTexts(items => {
      const updated = items.map(item =>
        item.id === id ? { ...item, ...style } : item
      );
      if (onTextsChange) onTextsChange(updated);
      return updated;
    });
  };

    // Update rotation of a text item
  const updateTextRotation = (id, rotation) => {
    setTexts(items => {
      const updated = items.map(item =>
        item.id === id ? { ...item, rotation } : item
      );
      if (onTextsChange) onTextsChange(updated);
      return updated;
    });
  };

    // Finish editing mode for a text item
  const finishEditing = (id) => {
    setTexts(items => {
      const updated = items.map(item =>
        item.id === id ? { ...item, isEditing: false } : item
      );
      if (onTextsChange) onTextsChange(updated);
      return updated;
    });
  };

  // Deselect image when text is clicked
  const handleTextClick = () => {
    setSelectedImageId(null);
  };

  // Select a specific text item
  const handleSpecificTextClick = (textId) => {
    setSelectedTextId(textId);
    setSelectedImageId(null);
    
  // Notify parent of selection state
    if (onSelectionChange) {
      onSelectionChange({ type: 'text', id: textId });
    }
  };

  
    // Add a new text item in the center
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
      }
    ];
    onTextsChange && onTextsChange(updated);
    return updated;
  });
};
  
  // Toggle text visibility
  const toggleTextVisibility = (id) => {
    setTexts((items) =>
      items.map((item) =>
        item.id === id ? { ...item, visible: !item.visible } : item
      )
    );
  };

  // Delete a text item
  const deleteText = (id) => {
    setTexts(items => {
      const updated = items.filter(item => item.id !== id);
      if (onTextsChange) onTextsChange(updated);
      return updated;
    });
  };

  // Add a new image
  const addImage = (imageData) => {
    setImages(prev => {
      const zTop = getMaxZ() + 1;
      const updated = [...prev, { z: zTop, flipX: false, flipY: false, ...imageData }];
      onImagesChange && onImagesChange(updated);
      return updated;
    });
  };

    // Update image position while clamping to canvas boundaries
  const updateImagePosition = (id, newX, newY) => {
    function clamp(value, min, max) {
      return Math.min(Math.max(value, min), max);
    }

    setImages(items => {
      const updated = items.map(item => {
        if (item.id !== id) return item;
        const clampedX = clamp(newX, -item.width / 2, coords.width - item.width / 2);
        const clampedY = clamp(newY, -item.height / 2, coords.height - item.height / 2);
        return { ...item, x: clampedX, y: clampedY };
      });
      if (onImagesChange) onImagesChange(updated);
      return updated;
    });
  };

  // Update image size
  const updateImageSize = (id, newWidth, newHeight, newX, newY) => {
    setImages(items => {
      const updated = items.map(item =>
        item.id === id
          ? {
              ...item,
              width: newWidth,
              height: newHeight,
              x: newX !== undefined ? newX : item.x,
              y: newY !== undefined ? newY : item.y
            }
          : item
      );
      if (onImagesChange) onImagesChange(updated);
      return updated;
    });
  };

  // Update image rotation
  const updateImageRotation = (id, newRotation) => {
    setImages(items => {
      const updated = items.map(item =>
        item.id === id ? { ...item, rotation: newRotation } : item
      );
      if (onImagesChange) onImagesChange(updated);
      return updated;
    });
  };

  // Handle clicking on an image
  const handleImageClick = (id) => {
    setSelectedImageId(id);
    setSelectedTextId(null);
    
  // Notify parent of selection state
    if (onSelectionChange) {
      onSelectionChange({ type: 'image', id: id });
    }
  };

  // Handle clicking on empty canvas (deselect everything)
  const handleCanvasClick = () => {
    setSelectedImageId(null);
    setSelectedTextId(null);
    
  // Notify parent of deselection
    if (onSelectionChange) {
      onSelectionChange(null);
    }
  };

  // Toggle image visibility
  const toggleImageVisibility = (id) => {
    setImages((items) =>
      items.map((item) =>
        item.id === id ? { ...item, visible: !item.visible } : item
      )
    );
  };

    // Delete an image
  const deleteImage = (id) => {
    setImages(items => {
      const updated = items.filter(item => item.id !== id);
      if (onImagesChange) onImagesChange(updated);
      return updated;
    });
  };

  // helper: calculate max/min Z across both arrays, with sensible defaults
  const getMaxZ = () => {
    const maxText = texts.reduce((m, t) => Math.max(m, t.z ?? -Infinity), -Infinity);
    const maxImg  = images.reduce((m, i) => Math.max(m, i.z ?? -Infinity), -Infinity);
    const max = Math.max(maxText, maxImg);
    return Number.isFinite(max) ? max : -1; // if none have z, start at -1 so next is 0
  };

  const getMinZ = () => {
    const minText = texts.reduce((m, t) => Math.min(m, t.z ?? +Infinity), +Infinity);
    const minImg  = images.reduce((m, i) => Math.min(m, i.z ?? +Infinity), +Infinity);
    const min = Math.min(minText, minImg);
    return Number.isFinite(min) ? min : 0; // if none have z, treat min as 0 so next is -1
  };

  const drawList = [
    ...texts.map((t, idx) => ({ type: 'text', idx, data: t })),
    ...images.map((i, idx) => ({ type: 'image', idx: texts.length + idx, data: i })),
  ].sort((a, b) => {
    const za = (a.data.z ?? a.idx);
    const zb = (b.data.z ?? b.idx);
    return za - zb; // lower z renders first (behind)
  });


  // Allow parent component(Canvas.jsx) to access these functions through ref
  useImperativeHandle(ref, () => ({
    addText,
    getSVG: () => svgRef.current,
    toggleTextVisibility,
    deleteText,
    updateTextStyle,
    texts,
    addImage,
    toggleImageVisibility,
    deleteImage,
    images,
    updateImageSize,
    updateImageRotation,
    setSelectedImageId,
    setSelectedTextId,
    selectTextFromLayer: (textId) => {
      setSelectedTextId(textId);
      setSelectedImageId(null);
    },
    selectImageFromLayer: (imageId) => {
      setSelectedImageId(imageId);
      setSelectedTextId(null);
    },
    clearSelection: () => {
      setSelectedTextId(null);
      setSelectedImageId(null);
      if (onSelectionChange) {
        onSelectionChange(null);
      }
    }, replaceState: ({ texts: newTexts = [], images: newImages = [] }) => {
      setTexts(newTexts);
      setImages(newImages);
      onTextsChange && onTextsChange(newTexts);
      onImagesChange && onImagesChange(newImages);
    }, 
      bringToFront: (id, type) => {
        const nextZ = getMaxZ() + 1;
        if (type === 'text') {
          setTexts(items => {
            const updated = items.map(t => t.id === id ? { ...t, z: nextZ } : t);
            onTextsChange && onTextsChange(updated);
            return updated;
          });
        } else if (type === 'image') {
          setImages(items => {
            const updated = items.map(i => i.id === id ? { ...i, z: nextZ } : i);
            onImagesChange && onImagesChange(updated);
            return updated;
          });
        }
      },

      sendToBack: (id, type) => {
        const nextZ = getMinZ() - 1;
        if (type === 'text') {
          setTexts(items => {
            const updated = items.map(t => t.id === id ? { ...t, z: nextZ } : t);
            onTextsChange && onTextsChange(updated);
            return updated;
          });
        } else if (type === 'image') {
          setImages(items => {
            const updated = items.map(i => i.id === id ? { ...i, z: nextZ } : i);
            onImagesChange && onImagesChange(updated);
            return updated;
          });
        }
      },
  }));

  // Reference to the SVG element
  const svgRef = React.useRef();

  //----Render-----
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg" 
      xmlnsXlink="http://www.w3.org/1999/xlink"
      ref={svgRef}
      id="design-svg"
      left= {x}
      top= {y}
      width= {width}
      height= {height}
      viewBox={`${x} ${y} ${width} ${height}`}

      onClick={handleCanvasClick}
    >
      {drawList.map(({ type, data }) => {
        if (!data.visible) return null;

        if (type === 'text') {
          const {
            id, x, y, text, isEditing, fontSize = 18, font = "Comic Neue",
            isBold = false, isItalic = false, isUnderline = false, isStrikethrough = false,
            rotation = 0, textAlign = 'left', color = '#000000',
            isCurved = false, curveType = 'Arch Up', curveIntensity = 0,
            // NEW: use flip flags + (optional) width/height if present
            flipX = false, flipY = false, width: tw, height: th,
          } = data;

          // Flip around text center if width/height exist; otherwise around (x,y)
          const sx = flipX ? -1 : 1;
          const sy = flipY ? -1 : 1;
          const pivotX = (tw != null ? x + tw / 2 : x);
          const pivotY = (th != null ? y + th / 2 : y);
          const flipTransform =
            sx === 1 && sy === 1
              ? undefined
              : `translate(${pivotX},${pivotY}) scale(${sx},${sy}) translate(${-pivotX},${-pivotY})`;

          return (
            <g
              key={`text-${id}`}
              transform={flipTransform}
              onClick={(e) => { e.stopPropagation(); handleSpecificTextClick(id); }}
            >
              <TextItem
                svgRef={svgRef}
                id={id}
                x={x}
                y={y}
                initialText={text}
                font={font}
                fontSize={fontSize}
                isBold={isBold}
                isItalic={isItalic}
                isUnderline={isUnderline}
                isStrikethrough={isStrikethrough}
                rotation={rotation}
                textAlign={textAlign}
                color={color}
                isCurved={isCurved}
                curveType={curveType}
                curveIntensity={curveIntensity}
                isSelected={selectedTextId === id}
                isEditing={isEditing}
                onChange={(newText) => updateText(id, newText)}
                onEditComplete={() => finishEditing(id)}
                onPositionChange={(pos) => updatePosition(id, pos)}
                onRotationChange={(rot) => updateTextRotation(id, rot)}
                onFontSizeChange={(fs) => updateTextStyle(id, { fontSize: fs })}
                onSelect={(textId) => {
                  setSelectedTextId(textId);
                  setSelectedImageId(null);
                  onSelectionChange && onSelectionChange({ type: 'text', id: textId });
                }}
              />
            </g>
          );
        }


        const { id, x, y, src, width, height, rotation = 0, flipX = false, flipY = false } = data;

        // For images, (x,y) is the center → pivot there
        const sx = flipX ? -1 : 1;
        const sy = flipY ? -1 : 1;
        const pivotX = x + (width ?? 0) / 2;
        const pivotY = y + (height ?? 0) / 2;
        const flipTransform =
          sx === 1 && sy === 1
            ? undefined
            : `translate(${pivotX},${pivotY}) scale(${sx},${sy}) translate(${-pivotX},${-pivotY})`;

        return (
          <g
            key={`image-${id}`}
            transform={flipTransform}
            onClick={(e) => { e.stopPropagation(); handleImageClick(id); }}
          >
            <ImageItem
              svgRef={svgRef}
              id={id}
              x={x}
              y={y}
              src={src}
              width={width}
              height={height}
              rotation={rotation}
              visible={true}
              isSelected={selectedImageId === id}
              onPositionChange={updateImagePosition}
              onSizeChange={updateImageSize}
              onRotationChange={updateImageRotation}
              onClick={handleImageClick}
            />
          </g>
        );
      })}
    </svg>
  );
});

export default DesignArea;