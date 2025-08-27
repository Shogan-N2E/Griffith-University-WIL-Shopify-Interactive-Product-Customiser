import React, { useState, useRef, useEffect } from "react";

export default function TextItem({
  x: initialX,
  y: initialY,
  initialText = "",
  font="Comic Sans MS",
  isEditing = false,
  onChange,
  onEditComplete,
  onPositionChange,
  onSelect,
}) {
  const [text, setText] = useState(initialText);
  const [editing, setEditing] = useState(isEditing);
  const [dragging, setDragging] = useState(false);
  const [position, setPosition] = useState({ x: initialX, y: initialY });
  const [currentFont, setCurrentFont] = useState(font);
  const offsetRef = useRef({ x: 0, y: 0 });
  const inputRef = useRef(null);

  // Focus input when editing starts
  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      // Move cursor to end
      inputRef.current.selectionStart = inputRef.current.value.length;
      inputRef.current.selectionEnd = inputRef.current.value.length;
    }
  }, [editing]);

  // Sync internal text if initialText changes externally
  useEffect(() => {
    setText(initialText);
  }, [initialText]);

  // Sync position if changed externally
  useEffect(() => {
    setPosition({ x: initialX, y: initialY });
  }, [initialX, initialY]);

  useEffect(() => {
    setCurrentFont(font);
  }, [font]);

  const handleMouseDown = (e) => {
    if (editing) return; // disable drag while editing

    const svg = e.target.ownerSVGElement;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const cursorPoint = pt.matrixTransform(svg.getScreenCTM().inverse());

    offsetRef.current = {
      x: cursorPoint.x - position.x,
      y: cursorPoint.y - position.y,
    };
    setDragging(true);
    e.preventDefault();
  };

  const handleMouseMove = (e) => {
    if (!dragging) return;

    const svg = e.target.ownerSVGElement;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const cursorPoint = pt.matrixTransform(svg.getScreenCTM().inverse());

    const newX = cursorPoint.x - offsetRef.current.x;
    const newY = cursorPoint.y - offsetRef.current.y;
    setPosition({ x: newX, y: newY });
    if (onPositionChange) onPositionChange({ x: newX, y: newY });
  };

  const handleMouseUp = () => {
    setDragging(false);
  };

  // Editing handlers
  const handleTextClick = () => {
    setEditing(true);
    if (onSelect) onSelect(font);
  };

  const finishEditing = () => {
    setEditing(false);
    if (onEditComplete) onEditComplete();
  };

  const handleBlur = () => {
    finishEditing(0);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      finishEditing();
    }
  };

  const handleChange = (e) => {
    setText(e.target.value);
    if (onChange) onChange(e.target.value);
  };


  // Add listeners for dragging on window so drag continues even if mouse moves
  // outside text
  useEffect(() => {
    if (dragging) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    } else {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    }
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [dragging]);


  return (
    <>
      {!editing && (
        <text
          x={position.x}
          y={position.y}
          cursor="move"
          onClick={handleTextClick}
          onMouseDown={handleMouseDown}
          fontFamily={currentFont}
          style={{ userSelect: "none", fontFamily: `${currentFont}, sans-serif` }}
          dominantBaseline="middle"
          textAnchor="middle"
        >
          {text || "Click to edit"}
        </text>
      )}

      {editing && (
        <foreignObject
          x={position.x - 100}
          y={position.y - 16}
          width={200}
          height={32}
        >
          <input
            ref={inputRef}
            type="text"
            value={text}
            onChange={handleChange}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            style={{ width: "100%", fontFamily: currentFont }}
          />
        </foreignObject>
      )}
    </>
  );
}



