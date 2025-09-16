import React, { useState, useRef, useEffect } from "react";

/**
 * TextItem Component
 *
 * Renders an editable, draggable, resizable, and rotatable text element
 * inside an SVG. Supports plain text, multi-line text, and curved text paths.
 *
 * Props:
 * - svgRef: reference to parent SVG element for coordinate calculations
 * - id: unique identifier for the text element
 * - x, y: initial position of the text
 * - initialText: starting text content
 * - font, fontSize, color, isBold, isItalic, isUnderline, isStrikethrough: font styling properties
 * - rotation: initial rotation (in degrees)
 * - textAlign: text alignment (left, center, right, justify)
 * - isCurved, curveType, curveIntensity: curve rendering options
 * - isSelected, isEditing: UI state flags
 * - onChange, onEditComplete, onPositionChange, onSelect,
 *   onFontSizeChange, onRotationChange: event callbacks
 */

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

  // ----- Local states -----
  const [text, setText] = useState(initialText); // current text content
  const [editing, setEditing] = useState(isEditing); // is the text being edited
  const [selected, setSelected] = useState(isSelected); // is this element selected
  const [dragging, setDragging] = useState(false); // currently dragging element
  const [position, setPosition] = useState({ x: initialX, y: initialY }); // current text position
  const [mouseDownPos, setMouseDownPos] = useState(null); // start position for drag
  const [currentFontSize, setCurrentFontSize] = useState(fontSize); // live font size
  const [currentRotation, setCurrentRotation] = useState(rotation); // live rotation

  // Control handle states
  const [isRotating, setIsRotating] = useState(false); // currently rotating
  const [isResizing, setIsResizing] = useState(false); // currently resizing
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 }); // starting point for resize/rotate
  const [startRotation, setStartRotation] = useState(0); // rotation at start of interaction
  const [resizeHandle, setResizeHandle] = useState(null); // which resize handle is used
  const [startBounds, setStartBounds] = useState({ width: 0, height: 0 }); // bounds before resize

  // Refs to upper object states
  const offsetRef = useRef({ x: 0, y: 0 }); // cursor offset for dragging
  const inputRef = useRef(null); // textarea input for editing
  const textRef = useRef(null); // reference to SVG text element
  const [bbox, setBBox] = useState({ width: 0, height: 0 }); // current bounding box


  
  //-----Deselects text if user clicks outside of it and not on UI controls-----
  useEffect(() => {
    const handleClickOutside = (e) => {
      // Check if click is on sidebar or any control elements
      if (textRef.current && !textRef.current.contains(e.target)) {
        // Don't deselect if clicking on sidebar, buttons, inputs, or interactive elements
        const clickedElement = e.target.closest('.text-style-sidebar, button, input, select, textarea, [role="button"], .font-dropdown-container, .color-picker-container');
        const isInteractiveElement = e.target.tagName === 'BUTTON' || 
                                   e.target.tagName === 'INPUT' || 
                                   e.target.tagName === 'SELECT' || 
                                   e.target.tagName === 'TEXTAREA' ||
                                   e.target.closest('button') ||
                                   e.target.closest('.text-style-sidebar');

        // Only deselect if not interacting with sidebar or form controls
        if (!clickedElement && !isInteractiveElement) {
          setSelected(false);
        }
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  /**
   -----Updates bounding box when text or style changes-----
   * Uses getBBox when possible, otherwise falls back to manual calculation.
   */
  useEffect(() => {
    const delayTimer = 10;

    if (textRef.current) {
      // Add a small delay to ensure rendering is complete
      setTimeout(() => {
        try {
          const box = textRef.current.getBBox();
          setBBox(box);
        } catch (e) {
          // Fallback: approximate bounding box manually
          const lines = text.split('\n');
          const nonEmptyLines = lines.filter(line => line.trim() !== '');
          
          if (nonEmptyLines.length === 0) {
            const fallbackWidth = 5;
            setBBox({ width: currentFontSize * fallbackWidth, height: currentFontSize });
            return;
          }

          const lineSpacing = 1.2; //standard line space is 1.2
          
          // More accurate width calculation based on character counting
          const longestLine = lines.reduce((longest, current) => 
            current.length > longest.length ? current : longest, '');
          
          // Improved width calculation - more accurate character width estimation
          const avgCharWidth = currentFontSize * 0.7; // More realistic character width
          const calculatedWidth = Math.max(longestLine.length * avgCharWidth, currentFontSize * 2);
          
          // Height calculation with proper line spacing
          const lineHeight = currentFontSize * lineSpacing;
          const calculatedHeight = lines.length * lineHeight; 
          
          setBBox({ width: calculatedWidth, height: calculatedHeight });
        }
      }, delayTimer); // delay ensures DOM updates finish
    }
  }, [text, font, editing, currentFontSize]);

  // Focus text when editing starts
  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      // Move cursor to end
      const textLength = inputRef.current.value.length;
      inputRef.current.setSelectionRange(textLength, textLength);
    }
  }, [editing]);

  //----- External prop synchronizations -----
  useEffect(() => setText(initialText), [initialText]);
  useEffect(() => setPosition({ x: initialX, y: initialY }), [initialX, initialY]);
  useEffect(() => setSelected(isSelected), [isSelected]);
  useEffect(() => setCurrentFontSize(fontSize), [fontSize]);
  useEffect(() => setCurrentRotation(rotation), [rotation]);
  
  const SVGCoord = (e) =>{
      const pt = svgRef.current.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      return(pt.matrixTransform(svgRef.current.getScreenCTM().inverse()))
  }
    /**
   -----Updates text content and notifies parent-----
   * recalculates bounding box immediately after change.
   */
  const handleChange = (e) => {
    setText(e.target.value);
    if (onChange) onChange(e.target.value);
    
    const delayTimer = 0;
    // Force bbox update after text changes
    setTimeout(() => {
      if (!textRef.current) return;

      try {
        const box = textRef.current.getBBox();
        setBBox(box);
      } catch (error) {
        // Same fallback as above
        const lines = e.target.value.split('\n');
        const nonEmptyLines = lines.filter(line => line.trim() !== '');
        if (nonEmptyLines.length === 0) {
          setBBox({ width: currentFontSize * 5, height: currentFontSize });
          return;
        }
        const longestLine = lines.reduce(
          (longest, current) => current.length > longest.length ? current : longest, ''
        );

        const lineSpacing = 1.2; //Default line spacing 1.2
        const widthMultiplier = 0.7; //Default width multiplier 0.7
        const avgCharWidth = currentFontSize * widthMultiplier;
        const lineHeight = currentFontSize * lineSpacing;

        // Calculate size of bounding box.
        const calculatedWidth = Math.max(longestLine.length * avgCharWidth, currentFontSize * 2);
        const calculatedHeight = lines.length * lineHeight;
        setBBox({ width: calculatedWidth, height: calculatedHeight });
      }
    }, delayTimer); // delay ensures DOM updates finish
  }

  

  // Clamps font size changes within allowed range.
  const handleFontSizeChange = (newSize) => {
    const lowerSize = 8; // Default lower 8
    const upperSize = 72; // Default upper 72
    const size = Math.max(lowerSize, Math.min(upperSize, newSize));
    setCurrentFontSize(size);
    if (onFontSizeChange) onFontSizeChange(size);
  };

  /*
   ----Handles mouse down on rotation handle-----
   * Stores initial position and rotation for later calculations.
   */
  const handleRotateMouseDown = (e) => {
    e.stopPropagation();
    setIsRotating(true);

    // Calculate mouse position in SVG coordinates
    if (svgRef.current) {
      const svgPoint = SVGCoord(e);
      setDragStart({ x: svgPoint.x, y: svgPoint.y });
    } else {
      setDragStart({ x: e.clientX, y: e.clientY });
    }
    
    setStartRotation(currentRotation);
  };

  /*
   -----Handles mouse down on resize handles-----
   * Saves clicked handle and the bounding box at the start.
   */
  const handleResizeMouseDown = (e, handle) => {
    e.stopPropagation();
    setIsResizing(true);
    setResizeHandle(handle);

    // Calculate mouse position in SVG coordinates
    if (svgRef.current) {
      const svgPoint = SVGCoord(e);
      setDragStart({ x: svgPoint.x, y: svgPoint.y });
    } else {
      setDragStart({ x: e.clientX, y: e.clientY });
    }
    
    // Save the current font size as the starting point
    setStartBounds({ width: bbox.width, height: bbox.height, fontSize: currentFontSize });
  };

    /*
   -----Handles mouse down on the text itself for dragging-----
   * Records cursor offset relative to text position.
   */
  const handleMouseDown = (e) => {
    if (editing) return; // disable drag while editing
    if (!svgRef.current) return; // Snsures text is selected

    // Record only the mouse down position and do not start dragging immediately
    setMouseDownPos({ x: e.clientX, y: e.clientY });

    // Calculate the offset between the cursor and the TextItem's center
    const cursorPoint = SVGCoord(e);
    offsetRef.current = {
      x: cursorPoint.x - position.x,
      y: cursorPoint.y - position.y,
    };

    setSelected(true);
    if (onSelect) onSelect(id);
    e.preventDefault();
  };

  /*
   -----Handles dragging, resizing, and rotating during mouse movement-----
   */
  const handleMouseMove = (e) => {
    // Rotation handling - calculate angle based on center point
    if (isRotating) {
      const centerX = position.x;
      const centerY = position.y;

      // Convert current mouse position to SVG coordinates
      let currentX, currentY;
      if (svgRef.current) {
        const svgPoint = SVGCoord(e);
        currentX = svgPoint.x;
        currentY = svgPoint.y;
      } else {
        currentX = e.clientX;
        currentY = e.clientY;
      }

      // Calculate angle between start point and current point
      const startAngle = Math.atan2(dragStart.y - centerY, dragStart.x - centerX);
      const currentAngle = Math.atan2(currentY - centerY, currentX - centerX);

      // Calculate angle difference and convert to degrees
      const angleDiff = (currentAngle - startAngle) * (180 / Math.PI);
      const newRotation = startRotation + angleDiff;
      
      setCurrentRotation(newRotation);
      if (onRotationChange) onRotationChange(newRotation);
      return;
    }

    // Resize handling
    if (isResizing) {
      // Convert current mouse position to SVG coordinates
      let currentX, currentY;
      if (svgRef.current) {
        const svgPoint = SVGCoord(e);
        currentX = svgPoint.x;
        currentY = svgPoint.y;
      } else {
        currentX = e.clientX;
        currentY = e.clientY;
      }

      const dx = currentX - dragStart.x;
      const dy = currentY - dragStart.y;

      // Calculate the font size based on the resize handle
      let scaleFactor = 1;
      const scaleMultiplier = 0.01;
      if (resizeHandle === 'se' || resizeHandle === 'nw') {
        // Diagonal handle: calculate scale based on diagonal distance
        scaleFactor = 1 + (dx + dy) * scaleMultiplier;
      } else if (resizeHandle === 'ne' || resizeHandle === 'sw') {
        // Opposite diagonal handle
        scaleFactor = 1 + (dx - dy) * scaleMultiplier;
      }

      // Calculate new font size based on starting font size (clamped between lowerSize and upperSize)
      const lowerSize = 8; // Default lower 8
      const upperSize = 72; // Default upper 72
      const startFontSize = startBounds.fontSize || currentFontSize;
      const newFontSize = Math.max(lowerSize, Math.min(upperSize, startFontSize * scaleFactor));
      
      // Update only if the value has changed (rounded to 0.5px increments)
      const roundedSize = Math.round(newFontSize * 2) / 2; // Round to the nearest 0.5 unit
      if (Math.abs(roundedSize - currentFontSize) > 0.1) {
        //console.log('TextItem: Font size changing from', currentFontSize, 'to', roundedSize); // Debug
        setCurrentFontSize(roundedSize);
        if (onFontSizeChange) {
          //console.log('TextItem: Calling onFontSizeChange with', roundedSize); // Debug
          onFontSizeChange(roundedSize);
        }
      }
      return;
    }

    // Existing drag handling
    if (!mouseDownPos) return;
    
    // Start dragging only after moving a certain distance.
    const dx = e.clientX - mouseDownPos.x;
    const dy = e.clientY - mouseDownPos.y;
    
    // Gives a slight deadzone to prevent accidental dragging.
    if (!dragging && Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      setDragging(true);
    }

    if (!dragging || !svgRef.current) return;

    // Calculate new position of text.
    const cursorPoint = SVGCoord(e);

    // Gets boundary limits
    const parentRect = svgRef.current.getBoundingClientRect();

    // Sets the new position.
    let newX = cursorPoint.x - offsetRef.current.x;
    let newY = cursorPoint.y - offsetRef.current.y;

    // Clamps the position values to prevent it being moved out of the boundary.
    newX = Math.max(0, Math.min(newX, parentRect.width));
    newY = Math.max(0, Math.min(newY, parentRect.height));

    //Saves the position to the current state.
    setPosition({ x: newX, y: newY });
    if (onPositionChange) onPositionChange({ x: newX, y: newY });
  };

  const handleMouseUp = () => {

  setDragging(false);
  setMouseDownPos(null);
  setIsRotating(false);
  setIsResizing(false);
  setResizeHandle(null);

  };

  //-----Editing handlers-----
  const handleDoubleClick = () => setEditing(true);
  const finishEditing = () => {
    setEditing(false);
    if (onEditComplete) onEditComplete();
  };
  const handleBlur = () => finishEditing();
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      // Finish editing with Ctrl+Enter or plain Enter
      e.preventDefault();
      finishEditing();
    }
    // Treat Shift+Enter as a line break (default behavior)
  };

  /**
   -----Global event listeners for drag/resize/rotate-----
   * Added when interaction starts, removed when finished.
   */
  useEffect(() => {
    if (mouseDownPos || isRotating || isResizing) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    }
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [mouseDownPos, dragging, isRotating, isResizing]);

  // Calculate text x position based on alignment within the bounding box
  const getTextX = (align) => {
    if (!bbox || bbox.width === 0) return position.x;
    
    switch (align) {
      case 'left':
        return position.x - bbox.width / 2; // Left edge of the text bounds
      case 'center':
        return position.x; // Center of the text bounds
      case 'right':
        return position.x + bbox.width / 2; // Right edge of the text bounds
      default:
        return position.x;
    }
  };

  // Calculate the actual visual position of the text based on alignment
  const getActualTextPosition = (align) => {
    // SVG textAnchor handles alignment at the same x position
    // So the visual position is always the same regardless of alignment
    return { 
      x: position.x, 
      width: bbox.width 
    };
  };

  // Calculate edit box x position based on alignment
  const getEditBoxX = (align) => {
    // Edit box should always be centered to match the selection box
    // regardless of text alignment - alignment is handled by textarea textAlign
    return position.x - bbox.width / 2 - 4;
  };

  // Convert textAlign to SVG textAnchor
  const getTextAnchor = (align) => {
    switch (align) {
      case 'left': return 'start';
      case 'center': return 'middle';
      case 'right': return 'end';
      case 'justify': return 'start';
      default: return 'middle';
    }
  };

  /*
   -----Generates SVG path data for curved text rendering-----
   */
  const createCurvedTextPath = (textContent, curveType, intensity) => {
    if (!textContent || !isCurved || intensity === 0) return null;
    
    // Convert multiline text to single line for curve
    const singleLineText = textContent.replace(/\n/g, ' ');
    const textWidth = bbox.width || (singleLineText.length * currentFontSize * 0.7);
    
    // intensity: -100 to 100
    // 0 = straight line (handled above)
    // positive = curve down (arch down)
    // negative = curve up (arch up)
    // ±100 = complete circle
    
    let pathData;
    const centerX = position.x;
    const centerY = position.y;
    
    if (Math.abs(intensity) === 100) {
      // Complete circle for ±100 intensity (like Printify)
      // Calculate radius based on text length for proper circle size
      const textLength = singleLineText.length;
      const charWidth = currentFontSize * 0.6; // Approximate character width
      const totalTextWidth = textLength * charWidth;
      
      // Calculate radius to fit text naturally around circle
      // Use circumference = 2πr, so r = circumference / (2π)
      const circumference = totalTextWidth * 1.3; // Add some spacing between characters
      const radius = Math.max(circumference / (2 * Math.PI), 30); // Minimum radius of 30px
      
      // Create a complete circle using two semicircle arcs
      // Start from left side for better text distribution
      if (intensity > 0) {
        // Clockwise circle (positive intensity)
        pathData = `M ${centerX - radius} ${centerY}
                    A ${radius} ${radius} 0 1 1 ${centerX + radius} ${centerY}
                    A ${radius} ${radius} 0 1 1 ${centerX - radius} ${centerY}`;
      } else {
        // Counter-clockwise circle (negative intensity)
        pathData = `M ${centerX - radius} ${centerY}
                    A ${radius} ${radius} 0 1 0 ${centerX + radius} ${centerY}
                    A ${radius} ${radius} 0 1 0 ${centerX - radius} ${centerY}`;
      }
    } else {
      // Partial curves using quadratic Bezier curves
      const startX = centerX - textWidth / 2;
      const endX = centerX + textWidth / 2;
      const startY = centerY;
      const endY = centerY;
      
      // Calculate curve height based on intensity
      const maxCurveHeight = textWidth * 0.6; // Reasonable curve height
      const curveHeight = (Math.abs(intensity) / 100) * maxCurveHeight;
      
      // Control point for the curve
      const controlX = centerX;
      let controlY;
      
      if (intensity > 0) {
        // Positive intensity: curve down (arch down)
        controlY = centerY + curveHeight;
      } else {
        // Negative intensity: curve up (arch up)
        controlY = centerY - curveHeight;
      }
      
      // Quadratic Bezier curve: M start Q control end
      pathData = `M ${startX} ${startY} Q ${controlX} ${controlY} ${endX} ${endY}`;
    }
    
    return { pathData, textContent: singleLineText };
  };

  /*
  -----Render----
  *Switches between edit mode and display.
  */
  return (
    <>
      {!editing && (
        <g transform={`rotate(${currentRotation} ${position.x} ${position.y})`}>
          {!isCurved ? (
            // Regular text rendering
            <text
              ref={textRef}
              x={getTextX(textAlign)}
              y={position.y}
              cursor="move"
              onDoubleClick={handleDoubleClick}
              onMouseDown={handleMouseDown}
              fontFamily={`"${font}", serif`}
              fontSize={`${currentFontSize}px`}
              fontWeight={isBold ? "bold" : "normal"}
              fontStyle={isItalic ? "italic" : "normal"}
              textDecoration={`${isUnderline ? "underline" : ""} ${isStrikethrough ? "line-through" : ""}`.trim() || "none"}
              fill={color}
              style={{
                userSelect: "none",
                padding: "0px",
                margin: "0px"
              }}
              dominantBaseline="middle"
              textAnchor={getTextAnchor(textAlign)}
            >
              {text.split('\n').map((line, index) => {
                const lineHeight = currentFontSize * 1.2;
                const totalLines = text.split('\n').length;
                const offsetY = (index - (totalLines - 1) / 2) * lineHeight;
                
                return (
                  <tspan
                    key={index}
                    x={getTextX(textAlign)}
                    y={position.y + offsetY}
                  >
                    {line || '\u00A0'}
                  </tspan>
                );
              }) || <tspan>Click to edit</tspan>}
            </text>
          ) : (
            // Curved text rendering using SVG standards
            (() => {
              const curvedPath = createCurvedTextPath(text, curveType, curveIntensity);
              if (!curvedPath) return null;
              
              return (
                <g>
                  {/* Define the path in defs for reusability */}
                  <defs>
                    <path
                      id={`curve-path-${id}`}
                      d={curvedPath.pathData}
                      fill="transparent"
                      stroke="transparent"
                    />
                  </defs>
                  
                  {/* Text following the path */}
                  <text
                    ref={textRef}
                    cursor="move"
                    onDoubleClick={handleDoubleClick}
                    onMouseDown={handleMouseDown}
                    fontFamily={`"${font}", serif`}
                    fontSize={`${currentFontSize}px`}
                    fontWeight={isBold ? "bold" : "normal"}
                    fontStyle={isItalic ? "italic" : "normal"}
                    textDecoration={`${isUnderline ? "underline" : ""} ${isStrikethrough ? "line-through" : ""}`.trim() || "none"}
                    fill={color}
                    style={{
                      userSelect: "none",
                      padding: "0px",
                      margin: "0px"
                    }}
                  >
                    <textPath 
                      href={`#curve-path-${id}`} 
                      startOffset="50%"
                      textAnchor="middle"
                    >
                      {curvedPath.textContent || 'Click to edit'}
                    </textPath>
                  </text>
                  
                  {/* Optional: Show path for debugging (remove in production) */}
                  {/* <path 
                    d={curvedPath.pathData} 
                    fill="none" 
                    stroke="rgba(255,0,0,0.3)" 
                    strokeWidth="1"
                    style={{ pointerEvents: "none" }}
                  /> */}
                </g>
              );
            })()
          )}
        </g>
      )}

      {editing && (
        <>
          {/* invisible text for measurement */}
          <text
            ref={textRef}
            x={getTextX(textAlign)}
            y={position.y}
            fontFamily={`"${font}", sans-serif`}
            fontSize={`${currentFontSize}px`}
            fontWeight={isBold ? "bold" : "normal"}
            fontStyle={isItalic ? "italic" : "normal"}
            textDecoration={`${isUnderline ? "underline" : ""} ${isStrikethrough ? "line-through" : ""}`.trim() || "none"}
            dominantBaseline="middle"
            textAnchor={getTextAnchor(textAlign)}
            visibility="hidden"
          >
            {text.split('\n').map((line, index) => {
              const lineHeight = currentFontSize * 1.2;
              const totalLines = text.split('\n').length;
              const offsetY = (index - (totalLines - 1) / 2) * lineHeight;
              
              return (
                <tspan
                  key={index}
                  x={getTextX(textAlign)}
                  y={position.y + offsetY}
                >
                  {line || '\u00A0'}
                </tspan>
              );
            }) || <tspan> </tspan>}
          </text>

          <foreignObject
            x={getEditBoxX(textAlign)}
            y={position.y - bbox.height / 2 - 4}
            width={bbox.width + 8}
            height={bbox.height + 8}
          >
            <textarea
              ref={inputRef}
              value={text}
              onChange={handleChange}
              onBlur={handleBlur}
              onKeyDown={handleKeyDown}
              style={{
                width: "100%",
                height: "100%",
                boxSizing: "border-box",
                fontFamily: `"${font}", sans-serif`,
                fontSize: `${currentFontSize}px`,
                fontWeight: isBold ? "bold" : "normal",
                fontStyle: isItalic ? "italic" : "normal",
                textDecoration: `${isUnderline ? "underline" : ""} ${isStrikethrough ? "line-through" : ""}`.trim() || "none",
                padding: "0px",
                margin: "0px",
                border: "1px solid #ccc",
                outline: "none",
                resize: "none",
                overflow: "hidden",
                textAlign: textAlign,
                lineHeight: "1.2",
                background: "white",
                color: color,
                verticalAlign: "top"
              }}
            />
          </foreignObject>
        </>
      )}
      
      {selected && bbox && !editing && (
        <g onClick={(e) => e.stopPropagation()}>
          {/* Selection border - match actual text position */}
          <rect
            x={position.x - bbox.width / 2}
            y={position.y - bbox.height / 2}
            width={bbox.width}
            height={bbox.height}
            fill="none"
            stroke="#f87171"
            strokeWidth="2"
            strokeDasharray="5,5"
            transform={`rotate(${currentRotation} ${position.x} ${position.y})`}
            style={{ pointerEvents: "none" }}
          />
          
          {/* Control handles container */}
          <g transform={`rotate(${currentRotation} ${position.x} ${position.y})`}>
            {/* Rotation handle - above the text */}
            <line
              x1={position.x}
              y1={position.y - bbox.height / 2 - 4}
              x2={position.x}
              y2={position.y - bbox.height / 2 - 20}
              stroke="#f87171"
              strokeWidth="2"
              style={{ pointerEvents: "none" }}
            />
            <circle
              cx={position.x}
              cy={position.y - bbox.height / 2 - 20}
              r="6"
              fill="#f87171"
              stroke="white"
              strokeWidth="2"
              style={{ cursor: "grab" }}
              onMouseDown={handleRotateMouseDown}
              onClick={(e) => e.stopPropagation()}
            />
            
            {/* Corner handles for resizing */}
            {(() => {
              const textLeft = position.x - bbox.width / 2;
              const textRight = position.x + bbox.width / 2;
              const textTop = position.y - bbox.height / 2;
              const textBottom = position.y + bbox.height / 2;
              
              return (
                <>
                  {/* Top-left */}
                  <rect
                    x={textLeft - 4}
                    y={textTop - 4}
                    width="8"
                    height="8"
                    fill="#f87171"
                    stroke="white"
                    strokeWidth="2"
                    style={{ cursor: "nw-resize" }}
                    onMouseDown={(e) => handleResizeMouseDown(e, 'nw')}
                    onClick={(e) => e.stopPropagation()}
                  />
                  {/* Top-right */}
                  <rect
                    x={textRight - 4}
                    y={textTop - 4}
                    width="8"
                    height="8"
                    fill="#f87171"
                    stroke="white"
                    strokeWidth="2"
                    style={{ cursor: "ne-resize" }}
                    onMouseDown={(e) => handleResizeMouseDown(e, 'ne')}
                    onClick={(e) => e.stopPropagation()}
                  />
                  {/* Bottom-left */}
                  <rect
                    x={textLeft - 4}
                    y={textBottom - 4}
                    width="8"
                    height="8"
                    fill="#f87171"
                    stroke="white"
                    strokeWidth="2"
                    style={{ cursor: "sw-resize" }}
                    onMouseDown={(e) => handleResizeMouseDown(e, 'sw')}
                    onClick={(e) => e.stopPropagation()}
                  />
                  {/* Bottom-right */}
                  <rect
                    x={textRight - 4}
                    y={textBottom - 4}
                    width="8"
                    height="8"
                    fill="#f87171"
                    stroke="white"
                    strokeWidth="2"
                    style={{ cursor: "se-resize" }}
                    onMouseDown={(e) => handleResizeMouseDown(e, 'se')}
                    onClick={(e) => e.stopPropagation()}
                  />
                </>
              );
            })()}
          </g>
        </g>
      )}
    </>
  );
}