import React, { forwardRef, useState, useImperativeHandle } from "react";
import TextItem from "./TextItem";

const DesignArea = forwardRef(({ coords }, ref) => {
  const { x, y, width, height } = coords;

  const [texts, setTexts] = useState([
    { id: 1, x: 150, y: 150, text: "hello world", isEditing: false },
  ]);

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

  const addText = () => {
    setTexts((prev) => [
      ...prev,
      {
        id: Date.now(),  // unique id
        x: 200,  // default position
        y: 200,
        text: "This is a new text item",
        isEditing: true // starts in edit mode
      },
    ]);
  };


  // Allow parent (Canvas) to call addText or getSVG
  useImperativeHandle(ref, () => ({
    addText,
    getSVG: () => svgRef.current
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
    >
      {texts.map(({ id, x, y, text, isEditing }) => (
        <TextItem
          key={id}
          x={x}
          y={y}
          initialText={text}
          isEditing={isEditing}
          onChange={(val) => updateText(id, val)}
          onEditComplete={() => finishEditing(id)}
          onPositionChange={ (pos) => updatePosition(id, pos) }
        />
      ))}
    </svg>
  );
});

export default DesignArea;
