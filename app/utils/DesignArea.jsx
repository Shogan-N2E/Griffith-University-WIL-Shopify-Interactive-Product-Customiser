import React, { forwardRef, useState, useImperativeHandle, useEffect } from "react";
import TextItem from "./TextItem";
import { ImageItem } from "./Image";

const DesignArea = forwardRef(({ coords, onTextsChange, onImagesChange, onSelectionChange }, ref) => {
  const { x, y, width, height } = coords;

  const [texts, setTexts] = useState([
    { id: 1, x: 150, y: 150, text: "hello world", isEditing: false, visible: true },
  ]);

  const [images, setImages] = useState([]);
  const [selectedImageId, setSelectedImageId] = useState(null);
  const [selectedTextId, setSelectedTextId] = useState(null);

  // Notify parent when texts change
  useEffect(() => {
    if (onTextsChange) {
      onTextsChange(texts);
    }
  }, [texts, onTextsChange]);

  // Notify parent when images change
  useEffect(() => {
    if (onImagesChange) {
      onImagesChange(images);
    }
  }, [images, onImagesChange]);

  const updateText = (id, newText) => {
    setTexts((items) =>
      items.map((item) =>
        item.id === id ? { ...item, text: newText } : item
      )
    );
  };

  const updatePosition = (id, pos) => {
    setTexts((items) =>
      items.map((item) =>
        item.id === id ? { ...item, x: pos.x, y: pos.y } : item
      )
    );
  };

  const finishEditing = (id) => {
    setTexts((items) =>
      items.map((item) =>
        item.id === id ? { ...item, isEditing: false } : item
      )
    );
  };

  const handleTextClick = () => {
  // Deselect image when text is clicked
    setSelectedImageId(null);
  };

  const handleSpecificTextClick = (textId) => {
  // Select specific text
    setSelectedTextId(textId);
    setSelectedImageId(null);
    
  // Notify parent of selection state
    if (onSelectionChange) {
      onSelectionChange({ type: 'text', id: textId });
    }
  };

  const addText = () => {
    setTexts((prev) => [
      ...prev,
      {
        id: Date.now(),  // unique id
        x: 200,  // default position
        y: 200,
        text: "This is a new text item",
        isEditing: true, // starts in edit mode
        visible: true // visible by default
      },
    ]);
  };

  const toggleTextVisibility = (id) => {
    setTexts((items) =>
      items.map((item) =>
        item.id === id ? { ...item, visible: !item.visible } : item
      )
    );
  };

  const deleteText = (id) => {
    setTexts((items) => items.filter((item) => item.id !== id));
  };

  // Image management functions
  const addImage = (imageData) => {
    setImages((prev) => [...prev, imageData]);
  };

  const updateImagePosition = (id, newX, newY) => {
    setImages((items) =>
      items.map((item) =>
        item.id === id ? { ...item, x: newX, y: newY } : item
      )
    );
  };

  const updateImageSize = (id, newWidth, newHeight, newX, newY) => {
    setImages((items) =>
      items.map((item) =>
        item.id === id ? { 
          ...item, 
          width: newWidth, 
          height: newHeight,
          x: newX !== undefined ? newX : item.x,
          y: newY !== undefined ? newY : item.y
        } : item
      )
    );
  };

  const updateImageRotation = (id, newRotation) => {
    setImages((items) =>
      items.map((item) =>
        item.id === id ? { ...item, rotation: newRotation } : item
      )
    );
  };

  const handleImageClick = (id) => {
    setSelectedImageId(id);
    setSelectedTextId(null);
    
  // Notify parent of selection state
    if (onSelectionChange) {
      onSelectionChange({ type: 'image', id: id });
    }
  };

  const handleCanvasClick = () => {
    setSelectedImageId(null);
    setSelectedTextId(null);
    
  // Notify parent of deselection
    if (onSelectionChange) {
      onSelectionChange(null);
    }
  };

  const toggleImageVisibility = (id) => {
    setImages((items) =>
      items.map((item) =>
        item.id === id ? { ...item, visible: !item.visible } : item
      )
    );
  };

  const deleteImage = (id) => {
    setImages((items) => items.filter((item) => item.id !== id));
  };


  // Allow parent (Canvas) to call addText or getSVG
  useImperativeHandle(ref, () => ({
    addText,
    getSVG: () => svgRef.current,
    toggleTextVisibility,
    deleteText,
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
    }
  }));

  const svgRef = React.useRef();


  return (
    <svg
      ref={svgRef}
      id="design-svg"
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: width,
        height: height,
        backgroundColor: "white",
      }}
      onClick={handleCanvasClick}
    >
      {texts.map(({ id, x, y, text, isEditing, visible }) => (
        visible && (
          <g 
            key={id} 
            onClick={(e) => {
              e.stopPropagation();
              handleSpecificTextClick(id);
            }}
          >
            <TextItem
              x={x}
              y={y}
              initialText={text}
              isEditing={isEditing}
              isSelected={selectedTextId === id}
              onChange={(val) => updateText(id, val)}
              onEditComplete={() => finishEditing(id)}
              onPositionChange={ (pos) => updatePosition(id, pos) }
            />
          </g>
        )
      ))}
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