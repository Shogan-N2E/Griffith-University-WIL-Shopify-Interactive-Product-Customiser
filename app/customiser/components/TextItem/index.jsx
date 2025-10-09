/**
 * TextItem\index.jsx
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  A single editable text layer rendered inside an SVG. Supports:
 *   - selection + drag
 *   - rotate via handle
 *   - "font-size via resize" gesture on corners
 *   - inline editing with a positioned HTML <textarea>
 *   - optional curved text rendering
 *
 * PROPS (selected subset)
 *  svgRef                : ref to the parent <svg> to map client → SVG coords
 *  id                    : numeric/text id for this layer
 *  x, y                  : initial anchor position (SVG px)
 *  initialText           : starting string content
 *  font, fontSize        : styling; fontSize can be changed by resize gesture
 *  isBold/Italic/Underline/Strikethrough
 *  rotation              : degrees; updated while rotating
 *  textAlign             : left | center | right (maps to SVG textAnchor)
 *  color                 : fill color
 *  isCurved              : render via <CurvedText/> instead of <PlainText/>
 *  curveType/intensity   : shaping config for curved text
 *  isSelected, isEditing : controlled-ish selection/edit flags
 *
 * CALLBACKS
 *  onChange(val)                 : live text edits
 *  onEditComplete()              : edit session finished (Enter/blur)
 *  onPositionChange({x,y})       : during drag
 *  onSelect(id)                  : when the item becomes selected
 *  onFontSizeChange(size)        : when "resize" modifies font size
 *  onRotationChange(deg)         : during rotate gesture
 *
 * INTERACTION MODEL
 *  - mousedown on item arms drag (stores click offset relative to item origin)
 *  - pointer moves are listened globally (document-level) via a hook so
 *    dragging/rotating/resizing continues even if the cursor leaves the item
 *  - mouseup anywhere ends the active gesture
 */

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
  // ----------------------------- LOCAL UI STATE -----------------------------
  const [text, setText] = useState(initialText);
  const [editing, setEditing] = useState(isEditing);
  const [selected, setSelected] = useState(isSelected);
  const [position, setPosition] = useState({ x: initialX, y: initialY });
  const [currentFontSize, setCurrentFontSize] = useState(fontSize);
  const [currentRotation, setCurrentRotation] = useState(rotation);

  // --------------------------- INTERACTION STATE ----------------------------
  const [mouseDownPos, setMouseDownPos] = useState(null);   // screen coords where drag began
  const [dragging, setDragging] = useState(false);          // becomes true after threshold
  const [isRotating, setIsRotating] = useState(false);      // rotation gesture active
  const [isResizing, setIsResizing] = useState(false);      // resize → font-size gesture active
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });// SVG point at gesture start
  const [startRotation, setStartRotation] = useState(0);    // baseline rotation at start
  const [resizeHandle, setResizeHandle] = useState(null);   // which corner is used
  const [startBounds, setStartBounds] = useState({ width: 0, height: 0, fontSize: fontSize });

  // ------------------------------- REFS -------------------------------------
  const inputRef = useRef(null);                            // HTML textarea
  const textRef = useRef(null);                             // hidden/visible text node for measurement
  const offsetRef = useRef({ x: 0, y: 0 });                 // click offset within the item (SVG px)

  // Live bounding box for current text (with fallbacks while editing)
  const bbox = useBBox({ textRef, text, font, fontSize: currentFontSize, editing });

  // ------------------------- EXTERNAL PROP SYNC -----------------------------
  useEffect(() => setText(initialText), [initialText]);
  useEffect(() => setPosition({ x: initialX, y: initialY }), [initialX, initialY]);
  useEffect(() => setSelected(isSelected), [isSelected]);
  useEffect(() => setCurrentFontSize(fontSize), [fontSize]);
  useEffect(() => setCurrentRotation(rotation), [rotation]);

  // Autofocus and place cursor at the end when entering edit mode
  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      const len = inputRef.current.value.length;
      inputRef.current.setSelectionRange(len, len);
    }
  }, [editing]);

  // Global click-away: deselect when clicking outside the text (but ignore UI controls)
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

  // ---------------------------- EDITING HANDLERS ----------------------------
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

  // Finish editing on Enter (unless Shift+Enter for newline)
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      finishEditing();
    }
  };

  // --------------------------- FONT SIZE UPDATES ----------------------------
  // Clamps size to a sensible range; forwards to parent
  const applyFontSize = (size) => {
    const lower = 8;
    const upper = 72;
    const clamped = Math.max(lower, Math.min(upper, size));
    setCurrentFontSize(clamped);
    onFontSizeChange && onFontSizeChange(clamped);
  };

  // ----------------------------- POINTER INPUT ------------------------------
  // Arm drag on mousedown; record cursor offset within the item
  const handleMouseDown = (e) => {
    if (editing || !svgRef.current) return;
    setMouseDownPos({ x: e.clientX, y: e.clientY });

    const p = svgClientPoint(svgRef.current, e.clientX, e.clientY);
    offsetRef.current = { x: p.x - position.x, y: p.y - position.y };

    setSelected(true);
    onSelect && onSelect(id);
    e.preventDefault();
  };

  // Begin rotate gesture (records start point + starting angle)
  const handleRotateMouseDown = (e) => {
    e.stopPropagation();
    setIsRotating(true);
    const p = svgClientPoint(svgRef.current, e.clientX, e.clientY);
    setDragStart(p);
    setStartRotation(currentRotation);
  };

  // Begin resize gesture (records start point + starting bbox + which handle)
  const handleResizeMouseDown = (e, handle) => {
    e.stopPropagation();
    setIsResizing(true);
    setResizeHandle(handle);
    const p = svgClientPoint(svgRef.current, e.clientX, e.clientY);
    setDragStart(p);
    setStartBounds({ width: bbox.width, height: bbox.height, fontSize: currentFontSize });
  };

  // Global move handler: branches to rotate / resize / drag
  const handleMouseMove = (e) => {
    // --- rotate ---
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

    // --- resize (maps to font size scaling) ---
    if (isResizing) {
      const curr = svgClientPoint(svgRef.current, e.clientX, e.clientY);
      const dx = curr.x - dragStart.x;
      const dy = curr.y - dragStart.y;

      // Corner handles change scale differently to feel natural
      let scale = 1;
      const m = 0.01; // sensitivity
      if (resizeHandle === "se" || resizeHandle === "nw") scale = 1 + (dx + dy) * m;
      else if (resizeHandle === "ne" || resizeHandle === "sw") scale = 1 + (dx - dy) * m;

      const nextSize = (startBounds.fontSize || currentFontSize) * scale;
      const rounded = Math.round(nextSize * 2) / 2; // step by 0.5
      if (Math.abs(rounded - currentFontSize) > 0.1) applyFontSize(rounded);
      return;
    }

    // --- drag ---
    if (!mouseDownPos) return;

    const dx = e.clientX - mouseDownPos.x;
    const dy = e.clientY - mouseDownPos.y;
    const passedThreshold = Math.abs(dx) > 5 || Math.abs(dy) > 5;
    if (!dragging && passedThreshold) setDragging(true);
    if (!passedThreshold || !svgRef.current) return;

    const p = svgClientPoint(svgRef.current, e.clientX, e.clientY);
    let newX = p.x - offsetRef.current.x;
    let newY = p.y - offsetRef.current.y;

    // Clamp to visible SVG box (approximation using DOMRect)
    const rect = svgRef.current.getBoundingClientRect();
    newX = Math.max(0, Math.min(newX, rect.width));
    newY = Math.max(0, Math.min(newY, rect.height));

    setPosition({ x: newX, y: newY });
    onPositionChange && onPositionChange({ x: newX, y: newY });
  };

  // End any active gesture
  const handleMouseUp = () => {
    setDragging(false);
    setMouseDownPos(null);
    setIsRotating(false);
    setIsResizing(false);
    setResizeHandle(null);
  };

  // Attach global move/up listeners only while a gesture is active.
  // The hook takes a boolean flag + handlers; deps kept tiny so bindings
  // don't churn during normal rendering.
  const globalActive = Boolean(mouseDownPos || isRotating || isResizing);
  useGlobalPointerListeners(
    globalActive,
    handleMouseMove,
    handleMouseUp,
    // keep this empty or VERY small — rebind only when entering an interaction
    []
  );

  // -------------------------------- RENDER ----------------------------------
  return (
    <>
      {/* Display mode (not editing): plain or curved text inside a rotated <g> */}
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

      {/* Editing mode: hidden SVG text for measurement + positioned textarea */}
      {editing && (
        <>
          {/* Hidden (for measurement) */}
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

          {/* HTML textarea overlayed at the computed bbox */}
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

      {/* Selection affordances: drag/rotate/resize handles */}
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
