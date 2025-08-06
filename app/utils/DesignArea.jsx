import { useState } from "react";
import TextItem from "./TextItem";

export default function DesignArea({ coords }) {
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


  return (
    <svg
      className="w-screen h-screen"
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
}
