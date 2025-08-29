import { useState, useRef, useEffect } from "react";
import '@fontsource/comic-neue';

export default function TextItem({
  svgRef,
  id,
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

  // Ref to text element
  const textRef = useRef(null);
  const [bbox, setBBox] = useState({ width: 0, height: 0 });

  // Deselect text when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (textRef.current && !textRef.current.contains(e.target)) {
        setSelected(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // NEEDS FIXING
  useEffect(() => {
    const adjustWidth = () => {
      if (inputRef.current) {
        inputRef.current.style.width = `${inputRef.current.scrollWidth + 2}px`;
      }
    };
    requestAnimationFrame(adjustWidth);
  }, [text]);

  // Get new bounding box on text change
  useEffect(() => {
    if (textRef.current) {
      const box = textRef.current.getBBox();
      setBBox(box);
    }
  }, [text, font, editing]);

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
    setBBox(e.target.value);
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

    setSelected(true);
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
  const handleDoubleClick = () => {
    setEditing(true);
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

  // Global listeners for smooth dragging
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
          ref={textRef}
          x={position.x}
          y={position.y}
          cursor="move"
          onDoubleClick={handleDoubleClick}
          onMouseDown={handleMouseDown}
          fontFamily={`"${font}", sans-serif`}
          fontSize="18px"
          fill="black"
          style={{
            userSelect: "none",
            padding: "0px",
            margin: "0px"
          }}
          dominantBaseline="middle"
          textAnchor="middle"
        >
          {text || "Click to edit"}
        </text>
      )}

      {editing && (
        <>
          {/* invisible text for measurement */}
          <text
            ref={textRef}
            x={position.x}
            y={position.y}
            fontFamily={`"${font}", sans-serif`}
            fontSize="18px"
            dominantBaseline="middle"
            textAnchor="middle"
            visibility="hidden"
          >
            {text || " "}
          </text>

          <foreignObject
            x={position.x - bbox.width / 2}
            y={position.y - bbox.height / 2 - 3}
            width={bbox.width + 10}
            height={bbox.height + 10}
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
                height: "100%",
                boxSizing: "border-box",
                fontFamily: `"${font}", sans-serif`,
                fontSize: "18px",
                padding: "0px",
                margin: "0px",
                border: "none",
                outline: "none",
              }}
            />
          </foreignObject>
        </>
      )}
      {selected && bbox && (
        <rect
          x={position.x - bbox.width / 2}
          y={position.y - bbox.height / 2}
          width={bbox.width}
          height={bbox.height}
          fill="none"
          stroke="green"
          strokeWidth="1"
        />
      )}
    </>
  );
}
