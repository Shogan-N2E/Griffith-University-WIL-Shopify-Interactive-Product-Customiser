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
          curveIntensity: 0
        }
      ];
      if (onTextsChange) onTextsChange(updated);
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
      const updated = [...prev, imageData];
      if (onImagesChange) onImagesChange(updated);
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
    }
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
      
       {/* Render all visible text items */}
      {texts.map(({ id, x, y, text, isEditing, visible, fontSize = 18, font = "Comic Neue", isBold = false, isItalic = false, isUnderline = false, isStrikethrough = false, rotation = 0, textAlign = 'left', color = '#000000', isCurved = false, curveType = 'Arch Up', curveIntensity = 0 }) => (
        visible && (
          <g 
            key={id} 
            onClick={(e) => {
              e.stopPropagation();
              handleSpecificTextClick(id);
            }}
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
              onRotationChange={(rotation) => updateTextRotation(id, rotation)}
              onFontSizeChange={(fontSize) => updateTextStyle(id, { fontSize })}
              onSelect={(textId) => {
                setSelectedTextId(textId);
                setSelectedImageId(null);
                if (onSelectionChange) {
                  onSelectionChange({ type: 'text', id: textId });
                }
              }}
            />
          </g>
        )
      ))}
      {/* Render all visible images */}
      {images.map(({ id, x, y, src, width, height, rotation = 0, visible }) => (
        visible && (
          <g 
            key={id}
            onClick={(e) => {
              e.stopPropagation();
              handleImageClick(id);
            }}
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
              visible={visible}
              isSelected={selectedImageId === id}
              onPositionChange={updateImagePosition}
              onSizeChange={updateImageSize}
              onRotationChange={updateImageRotation}
              onClick={handleImageClick}
            />
          </g>
        )
      ))}
    </svg>
  );
});

export default DesignArea;