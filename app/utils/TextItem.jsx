import React, { useState, useRef, useEffect } from "react";
import '@fontsource/comic-neue';

export default function TextItem({
  svgRef,
  x: initialX,
  y: initialY,
  initialText = "",
  font="Comic Neue",
  isSelected=false,
  isEditing = false,
  onChange,
  onEditComplete,
  onPositionChange,
  onSelect,
}) {
  const [text, setText] = useState(initialText);
  const [position, setPosition] = useState({ x: initialX, y: initialY });
  const [selected, setSelected] = useState(isSelected);
  const [editing, setEditing] = useState(isEditing);
  const [dragging, setDragging] = useState(false);

  // Ref to drag offset
  const offsetRef = useRef({ x: 0, y: 0 });

  // Ref to input element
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

  const handleChange = (e) => {
    setText(e.target.value);
    onChange?.(e.target.value);
  };

  const handleMouseDown = (e) => {
    if (editing) return; // disable drag while editing
    if (!svgRef.current) return;

    // Get the mouse position in SVG coords
    const pt = svgRef.current.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const cursorPoint = pt.matrixTransform(svgRef.current.getScreenCTM().inverse());

    // Calculate the offset between the cursor and the TextItem's top-left corner
    offsetRef.current = {
      x: cursorPoint.x - position.x,
      y: cursorPoint.y - position.y,
    };

    setDragging(true);

    e.preventDefault();
  };

  const handleMouseMove = (e) => {
    if (!dragging) return;
    if (!svgRef.current) return;

    // Calculate new position of text
    const pt = svgRef.current.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const cursorPoint = pt.matrixTransform(svgRef.current.getScreenCTM().inverse());
    const newX = cursorPoint.x - offsetRef.current.x;
    const newY = cursorPoint.y - offsetRef.current.y;
    setPosition({ x: newX, y: newY });
    onPositionChange?.({ x: newX, y: newY });
  };

  const handleMouseUp = () => {
    setDragging(false);
  };

  // Editing handlers
  const handleTextClick = () => {
    setEditing(true);
    onSelect?.(font);
  };

  const finishEditing = () => {
    setEditing(false);
    onEditComplete?.();
  };

  const handleBlur = () => {
    finishEditing();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      finishEditing();
    }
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

  // Debug logging
  console.log(`TextItem rendering - font: ${font}, text: ${text}`);

  return (
    <>
      {!editing && (
        <text
          x={position.x}
          y={position.y}
          cursor="move"
          onClick={handleTextClick}
          onMouseDown={handleMouseDown}
          fontFamily={`"${font}", sans-serif`}
          fontSize="18"
          fill="black"
          style={{
            userSelect: "none"
          }}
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
            style={{
              width: "100%",
              fontFamily: `"${font}", sans-serif`,
              fontSize: "16px",
              padding: "4px",
              border: "2px solid blue"
            }}
          />
        </foreignObject>
      )}
    </>
  );
}
