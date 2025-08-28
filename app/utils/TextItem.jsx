import React, { useState, useRef, useEffect } from "react";

export default function TextItem({
  id,
  x: initialX,
  y: initialY,
  rotation = 0,
  initialText,
  isEditing,
  isSelected,
  isRotating,
  onChange,
  onEditComplete,
  onPositionChange,
  onSelect,
  onStartRotating,
}) {
  const [text, setText] = useState(initialText);
  const [editing, setEditing] = useState(isEditing);
  const [dragging, setDragging] = useState(false);
  const [position, setPosition] = useState({ x: initialX, y: initialY });
  const offsetRef = useRef({ x: 0, y: 0 });
  const inputRef = useRef(null);
  const rotationDotRadius = 30; // Distance from text to rotation dot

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
    if (onSelect) onSelect(id);
    setEditing(true);
  };

  const finishEditing = () => {
    setEditing(false);
    if (onEditComplete) onEditComplete(id);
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

  // Listeners for dragging on window so drag continues even if mouse moves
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

  // Handle rotation dot mouse down
  const handleRotationDotMouseDown = (e) => {
    e.stopPropagation();
    if (onStartRotating) onStartRotating();
  };


  return (
    <g transform={`translate(${position.x}, ${position.y}) rotate(${rotation})`}>
      {!editing && (
        <text
          x={0}
          y={0}
          cursor="move"
          onClick={handleTextClick}
          onMouseDown={handleMouseDown}
          style={{ 
            userSelect: "none",
            stroke: isSelected ? "blue" : "none",
            strokeWidth: isSelected ? "1" : "0",
          }}
          dominantBaseline="middle"
          textAnchor="middle"
        >
          {text || "Click to edit"}
        </text>
      )}

      {/* Rotation handle dot and line when selected */}
          {isSelected && !editing && (
            <>
              <line 
                x1={0} 
                y1={0} 
                x2={0} 
                y2={-rotationDotRadius} 
                stroke="#666" 
                strokeWidth="1" 
                strokeDasharray="3,3"
              />
              <circle
                cx={0}
                cy={-rotationDotRadius}
                r={6}
                fill="blue"
                cursor="pointer"
                onMouseDown={handleRotationDotMouseDown}
              />
        </>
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
              textAlign: "center"
            }}
          />
          </foreignObject>
      )}
    </g>
  );
}