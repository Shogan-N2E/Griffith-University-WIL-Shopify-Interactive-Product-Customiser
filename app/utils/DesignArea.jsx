import { useRef, forwardRef, useState, useImperativeHandle } from "react";

import TextItem from "./TextItem";

const DesignArea = forwardRef(({ coords }, ref) => {
  const { x, y, width, height } = coords;

  const [texts, setTexts] = useState([
    { id: 1, x: 150, y: 150, text: "hello world", isEditing: false },
    { id: 2, x: 150, y: 100, text: "hello v2", font: "FreeMono" }
  ]);

  //const [images, setImages] = useState([]);
  //const [selectedImageId, setSelectedImageId] = useState(null);
  //const [selectedTextId, setSelectedTextId] = useState(null);


  // Ref to svg element
  const svgRef = useRef(null);


  // Redundant
  /*
  const updateText = (id, newText) => {
    setTexts((items) =>
      items.map((item) =>
        item.id === id ? { ...item, text: newText } : item
      )
    );
  };
  */

  // Redundant
  /*
  const updatePosition = (id, pos) => {
    setTexts((items) =>
      items.map((item) =>
        item.id === id ? { ...item, x: pos.x, y: pos.y } : item
      )
    );
  };
  */

  // Redundant
  /*
  const finishEditing = (id) => {
    setTexts((items) =>
      items.map((item) =>
        item.id === id ? { ...item, isEditing: false } : item
      )
    );
  };
  */

  const addText = (font) => {
    const newText = {
      id: Date.now(),
      x: width / 2,
      y: height / 2,
      font: font,
      isSelected: true,
      isEditing: false,
      //visible: true // visible by default
    };
    setTexts((prev) => [...prev, newText]);
  };

  const updateTextFont = (id, font) => {
    setTexts((items) =>
      items.map((item) => (item.id === id ? { ...item, font } : item))
    );
  };
  /*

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

  const toggleTextVisibility = (id) => {
    setTexts((items) =>
      items.map((item) =>
        item.id === id ? { ...item, visible: !item.visible } : item
      )
    );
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

  const toggleImageVisibility = (id) => {
    setImages((items) =>
      items.map((item) =>
        item.id === id ? { ...item, visible: !item.visible } : item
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

  const deleteImage = (id) => {
    setImages((items) => items.filter((item) => item.id !== id));
  };

  const deleteText = (id) => {
    setTexts((items) => items.filter((item) => item.id !== id));
  };

  const handleCanvasClick = () => {
    setSelectedImageId(null);
    setSelectedTextId(null);
    
  // Notify parent of deselection
    if (onSelectionChange) {
      onSelectionChange(null);
    }
  };
  */
  // Allow parent (Canvas) to call addText or getSVG
  useImperativeHandle(ref, () => ({
    addText,
    getSVG: () => svgRef.current,
    //toggleTextVisibility,
    //deleteText,
    //texts,
    //addImage,
    //toggleImageVisibility,
    //deleteImage,
    //images,
    //updateImageSize,
    //updateImageRotation,
    //setSelectedImageId,
    //setSelectedTextId,
    //selectTextFromLayer: (textId) => {
      //setSelectedTextId(textId);
      //setSelectedImageId(null);
    //},
    //selectImageFromLayer: (imageId) => {
      //setSelectedImageId(imageId);
      //setSelectedTextId(null);
    //},    
    updateSelectedTextFont: (font) => {
      ;
    },
  }));

  // Redundant
  /*
  const handleSelectText = (id, font) => {
    setSelectedTextId(id);
    onSelectTextItem?.(font);
  };
  */

  // Redundant
  /*
  // Handle clicking on empty area to deselect
  const handleSVGClick = (e) => {
    // Only deselect if clicking on the SVG itself, not on text elements
    if (e.target.tagName === 'svg') {
      setSelectedTextId(null);
    }
  };
  */

  return (
    <svg
      ref={svgRef}
      id="design-svg"
      className="p-0 m-0"
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: width,
        height: height,
        backgroundColor: "white",
      }}
    >
      {texts.map(({ id, x, y, initialText, isSelected, isEditing, font}) => (    
        <TextItem
          svgRef={svgRef}
          key={`${id}-${font}`}
          x={x}
          y={y}
          initialText={initialText}
          font={font}
          isSelected={isSelected}
          isEditing={isEditing}
        />
      ))}
    </svg>
  );
});

export default DesignArea;
