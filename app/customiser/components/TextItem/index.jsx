import { useEffect, useRef, useState } from "react";
import PlainText from "./parts/PlainText";
import CurvedText from "./parts/CurvedText";
import SelectionOverlay from "./parts/SelectionOverlay";
import EditBox from "./parts/EditBox";
import useBBox from "./hooks/useBBox";
import { getTextAnchor, getTextX, getEditBoxX } from "./utils";
import { svgClientPoint, normalizeAngle } from "../../utils/geometry";
import useGlobalPointerListeners from "../../hooks/useGlobalPointerListeners";

export default function TextItem({
  svgRef,
  id,
  x: initialX,
  y: initialY,
  initialText = "",
  font = "Roboto",
  fontSize = 18,
  isBold = false,
  isItalic = false,
  isUnderline = false,
  isStrikethrough = false,
  rotation = 0,
  textAlign = "left",
  color = "#000000",
  isCurved = false,
  curveType = "Arch Up",
  curveIntensity = 0,
  isSelected = false,
  isEditing = false,
  onChange,
  onEditComplete,
  onPositionChange,
  onSelect,
  onFontSizeChange,
  onRotationChange,
}) {
  // local UI state
  const [text, setText] = useState(initialText);
  const [editing, setEditing] = useState(isEditing);
  const [selected, setSelected] = useState(isSelected);
  const [position, setPosition] = useState({ x: initialX, y: initialY });
  const [currentFontSize, setCurrentFontSize] = useState(fontSize);
  const [currentRotation, setCurrentRotation] = useState(rotation);

  // interaction state
  const [mouseDownPos, setMouseDownPos] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [startRotation, setStartRotation] = useState(0);
  const [resizeHandle, setResizeHandle] = useState(null);
  const [startBounds, setStartBounds] = useState({ width: 0, height: 0, fontSize: fontSize });

  // refs
  const inputRef = useRef(null);
  const textRef = useRef(null);
  const offsetRef = useRef({ x: 0, y: 0 });

  // live bbox (with robust fallback)
  const bbox = useBBox({ textRef, text, font, fontSize: currentFontSize, editing });

  // ---- external prop sync ----
  useEffect(() => setText(initialText), [initialText]);
  useEffect(() => setPosition({ x: initialX, y: initialY }), [initialX, initialY]);
  useEffect(() => setSelected(isSelected), [isSelected]);
  useEffect(() => setCurrentFontSize(fontSize), [fontSize]);
  useEffect(() => setCurrentRotation(rotation), [rotation]);

  // focus textarea when entering edit mode
  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      const len = inputRef.current.value.length;
      inputRef.current.setSelectionRange(len, len);
    }
  }, [editing]);

  // click-away deselect (ignore sidebars/controls)
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (textRef.current && !textRef.current.contains(e.target)) {
        const clickedEl = e.target.closest(
          '.text-style-sidebar, button, input, select, textarea, [role="button"], .font-dropdown-container, .color-picker-container'
        );
        const isInteractive =
          e.target.tagName === 'BUTTON' ||
          e.target.tagName === 'INPUT' ||
          e.target.tagName === 'SELECT' ||
          e.target.tagName === 'TEXTAREA' ||
          e.target.closest('button') ||
          e.target.closest('.text-style-sidebar');

        if (!clickedEl && !isInteractive) setSelected(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // ---- editing handlers ----
  const handleDoubleClick = () => setEditing(true);
  const finishEditing = () => {
    setEditing(false);
    onEditComplete && onEditComplete();
  };

  const handleChange = (e) => {
    const val = e.target.value;
    setText(val);
    onChange && onChange(val);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      finishEditing();
    }
  };

  // ---- font size updates ----
  const applyFontSize = (size) => {
    const lower = 8;
    const upper = 72;
    const clamped = Math.max(lower, Math.min(upper, size));
    setCurrentFontSize(clamped);
    onFontSizeChange && onFontSizeChange(clamped);
  };

  // ---- mouse interactions ----
  const handleMouseDown = (e) => {
    if (editing || !svgRef.current) return;
    setMouseDownPos({ x: e.clientX, y: e.clientY });

    const p = svgClientPoint(svgRef.current, e.clientX, e.clientY);
    offsetRef.current = { x: p.x - position.x, y: p.y - position.y };

    setSelected(true);
    onSelect && onSelect(id);
    e.preventDefault();
  };

  const handleRotateMouseDown = (e) => {
    e.stopPropagation();
    setIsRotating(true);
    const p = svgClientPoint(svgRef.current, e.clientX, e.clientY);
    setDragStart(p);
    setStartRotation(currentRotation);
  };

  const handleResizeMouseDown = (e, handle) => {
    e.stopPropagation();
    setIsResizing(true);
    setResizeHandle(handle);
    const p = svgClientPoint(svgRef.current, e.clientX, e.clientY);
    setDragStart(p);
    setStartBounds({ width: bbox.width, height: bbox.height, fontSize: currentFontSize });
  };

  const handleMouseMove = (e) => {
    // rotate
    if (isRotating) {
      const centerX = position.x;
      const centerY = position.y;
      const curr = svgClientPoint(svgRef.current, e.clientX, e.clientY);

      const a0 = Math.atan2(dragStart.y - centerY, dragStart.x - centerX);
      const a1 = Math.atan2(curr.y - centerY, curr.x - centerX);
      const angle = (a1 - a0) * (180 / Math.PI);
      const next = normalizeAngle(startRotation + angle);

      setCurrentRotation(next);
      onRotationChange && onRotationChange(next);
      return;
    }

    // resize -> font size
    if (isResizing) {
      const curr = svgClientPoint(svgRef.current, e.clientX, e.clientY);
      const dx = curr.x - dragStart.x;
      const dy = curr.y - dragStart.y;

      let scale = 1;
      const m = 0.01;
      if (resizeHandle === "se" || resizeHandle === "nw") scale = 1 + (dx + dy) * m;
      else if (resizeHandle === "ne" || resizeHandle === "sw") scale = 1 + (dx - dy) * m;

      const nextSize = (startBounds.fontSize || currentFontSize) * scale;
      const rounded = Math.round(nextSize * 2) / 2;
      if (Math.abs(rounded - currentFontSize) > 0.1) applyFontSize(rounded);
      return;
    }

    // drag
    if (!mouseDownPos) return;

    const dx = e.clientX - mouseDownPos.x;
    const dy = e.clientY - mouseDownPos.y;
    const passedThreshold = Math.abs(dx) > 5 || Math.abs(dy) > 5;
    if (!dragging && passedThreshold) setDragging(true);
    if (!passedThreshold || !svgRef.current) return;

    const p = svgClientPoint(svgRef.current, e.clientX, e.clientY);
    let newX = p.x - offsetRef.current.x;
    let newY = p.y - offsetRef.current.y;

    // clamp to svg bounds (approx using DOM rect)
    const rect = svgRef.current.getBoundingClientRect();
    newX = Math.max(0, Math.min(newX, rect.width));
    newY = Math.max(0, Math.min(newY, rect.height));

    setPosition({ x: newX, y: newY });
    onPositionChange && onPositionChange({ x: newX, y: newY });
  };

  const handleMouseUp = () => {
    setDragging(false);
    setMouseDownPos(null);
    setIsRotating(false);
    setIsResizing(false);
    setResizeHandle(null);
  };

const globalActive = Boolean(mouseDownPos || isRotating || isResizing);
useGlobalPointerListeners(
  globalActive,
  handleMouseMove,
  handleMouseUp,
  // keep this empty or VERY small — rebind only when entering an interaction
  []
);

  // ---- render ----
  return (
    <>
      {!editing && (
        <g transform={`rotate(${currentRotation} ${position.x} ${position.y})`}>
          {!isCurved ? (
            <PlainText
              textRef={textRef}
              text={text}
              position={position}
              bbox={bbox}
              textAlign={textAlign}
              font={font}
              fontSize={currentFontSize}
              color={color}
              isBold={isBold}
              isItalic={isItalic}
              isUnderline={isUnderline}
              isStrikethrough={isStrikethrough}
              onDoubleClick={handleDoubleClick}
              onMouseDown={handleMouseDown}
              getTextX={(align) => getTextX(bbox, position.x, align)}
              textAnchor={getTextAnchor(textAlign)}
            />
          ) : (
            <CurvedText
              id={id}
              textRef={textRef}
              text={text}
              position={position}
              bbox={bbox}
              font={font}
              fontSize={currentFontSize}
              color={color}
              isBold={isBold}
              isItalic={isItalic}
              isUnderline={isUnderline}
              isStrikethrough={isStrikethrough}
              curveType={curveType}
              curveIntensity={curveIntensity}
              onDoubleClick={handleDoubleClick}
              onMouseDown={handleMouseDown}
            />
          )}
        </g>
      )}

      {editing && (
        <>
          {/* hidden for measurement during editing */}
          <PlainText
            textRef={textRef}
            text={text}
            position={position}
            bbox={bbox}
            textAlign={textAlign}
            font={font}
            fontSize={currentFontSize}
            color={color}
            isBold={isBold}
            isItalic={isItalic}
            isUnderline={isUnderline}
            isStrikethrough={isStrikethrough}
            getTextX={(align) => getTextX(bbox, position.x, align)}
            textAnchor={getTextAnchor(textAlign)}
            invisible
          />

          <EditBox
            inputRef={inputRef}
            x={getEditBoxX(bbox, position.x)}
            y={position.y - bbox.height / 2 - 4}
            width={bbox.width + 8}
            height={bbox.height + 8}
            value={text}
            onChange={handleChange}
            onBlur={finishEditing}
            onKeyDown={handleKeyDown}
            font={font}
            fontSize={currentFontSize}
            isBold={isBold}
            isItalic={isItalic}
            isUnderline={isUnderline}
            isStrikethrough={isStrikethrough}
            textAlign={textAlign}
            color={color}
          />
        </>
      )}

      {selected && bbox && !editing && (
        <SelectionOverlay
          position={position}
          bbox={bbox}
          rotation={currentRotation}
          onRotateMouseDown={handleRotateMouseDown}
          onResizeMouseDown={handleResizeMouseDown}
        />
      )}
    </>
  );
}
