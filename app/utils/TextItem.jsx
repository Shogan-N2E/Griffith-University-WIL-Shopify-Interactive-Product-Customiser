import React, { useState, useRef, useEffect } from "react";

export default function TextItem({
  x,
  y,
  initialText = "",
  isEditing = false,
  onChange,
  onEditComplete,
}) {
  const [text, setText] = useState(initialText);
  const [editing, setEditing] = useState(isEditing);
  const inputRef = useRef(null);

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

  const handleTextClick = () => {
    setEditing(true);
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

  return (
    <>
      {!editing && (
        <text
          x={x}
          y={y}
          cursor="text"
          onClick={handleTextClick}
        >
          {text || "Click to edit"}
        </text>
      )}

      {editing && (
        <foreignObject
          x={x - 100}
          y={y - 16}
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
          />
        </foreignObject>
      )}
    </>
  );
}



