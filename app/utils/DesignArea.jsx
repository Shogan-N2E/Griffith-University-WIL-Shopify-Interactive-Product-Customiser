import React, { forwardRef, useState, useImperativeHandle } from "react";
import TextItem from "./TextItem";

const DesignArea = forwardRef(({ coords, defaultFont, onSelectTextItem }, ref) => {
  const { x, y, width, height } = coords;

  const [texts, setTexts] = useState([
    { id: 1, x: 150, y: 150, text: "hello world", font: defaultFont, isEditing: false },
  ]);

  const [selectedTextId, setSelectedTextId] = useState(null);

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

  const addText = (font = defaultFont) => {
    const newText = {
      id: Date.now(),  // unique id
      x: 200,  // default position
      y: 200,
      text: "This is a new text item",
      font,
      isEditing: true // starts in edit mode
    };
    setTexts((prev) => [...prev, newText]);
    setSelectedTextId(newText.id);
    onSelectTextItem?.(font);
  };

  const updateTextFont = (id, font) => {
    setTexts((items) =>
      items.map((item) => (item.id === id ? { ...item, font } : item))
    );
  };

  // Allow parent (Canvas) to call addText or getSVG
  useImperativeHandle(ref, () => ({
    addText,
    getSVG: () => svgRef.current,
    updateSelectedTextFont: (font) => {
      if (selectedTextId) updateTextFont(selectedTextId, font);
    },
  }));

  const handleSelectText = (id, font) => {
    setSelectedTextId(id);
    onSelectTextItem?.(font);
  };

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
    >
      {texts.map(({ id, x, y, text, isEditing, font }) => (
        <TextItem
          key={id}
          x={x}
          y={y}
          initialText={text}
          font={font}
          isEditing={isEditing}
          onChange={(val) =>
            setTexts((items) =>
              items.map((item) => (item.id === id ? { ...item, text: val } : item))
            )
          }
          onPositionChange={(pos) =>
            setTexts((items) =>
              items.map((item) => (item.id === id ? { ...item, x: pos.x, y: pos.y } : item))
            )
          }
          onEditComplete={() => setTexts((items) =>
            items.map((item) => (item.id === id ? { ...item, isEditing: false } : item))
          )}
          onSelect={() => handleSelectText(id, font)}
        />
      ))}
    </svg>
  );
});

export default DesignArea;
