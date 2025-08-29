import { useRef, forwardRef, useState, useImperativeHandle } from "react";

import TextItem from "./TextItem";

const DesignArea = forwardRef(({ coords }, ref) => {
  const { x, y, width, height } = coords;

  const [texts, setTexts] = useState([
    { id: 1, x: 150, y: 150, text: "hello world", isEditing: false },
    { id: 2, x: 150, y: 100, text: "hello v2", font: "FreeMono" }
  ]);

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
    };
    setTexts((prev) => [...prev, newText]);
  };

  const updateTextFont = (id, font) => {
    setTexts((items) =>
      items.map((item) => (item.id === id ? { ...item, font } : item))
    );
  };

  // Allow parent (Canvas) to call methods off DesignArea
  useImperativeHandle(ref, () => ({
    addText,
    getSVG: () => svgRef.current,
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
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: width,
        height: height,
        backgroundColor: "white",
      }}
    >
      {texts.map(({ id, x, y, initialText, isSelected, isEditing, font }) => (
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
