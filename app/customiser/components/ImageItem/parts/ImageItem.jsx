// components/Image/ImageItem.jsx
import { useState } from "react";
import useGlobalPointerListeners from "../../../hooks/useGlobalPointerListeners";
import { normalizeAngle, svgClientPoint } from "../../../utils/geometry";

export default function ImageItem({
  svgRef,
  id,
  x = 0,
  y = 0,
  src,
  width = 120,
  height = 120,
  rotation = 0,
  visible = true,
  onPositionChange,
  onSizeChange,
  onRotationChange,
  onDelete,             // reserved for future
  onSelect,             // <-- same contract as TextItem
  isSelected = false,
}) {
  const [isDragging, setIsDragging]   = useState(false);
  const [isResizing, setIsResizing]   = useState(false);
  const [isRotating, setIsRotating]   = useState(false);

  const [dragStart, setDragStart]     = useState({ x: 0, y: 0 }); // client or svg coords
  const [startPos, setStartPos]       = useState({ x: 0, y: 0 });
  const [startSize, setStartSize]     = useState({ width: 0, height: 0 });
  const [startRotation, setStartRotation] = useState(0);
  const [resizeHandle, setResizeHandle]   = useState(null);

  const active = isDragging || isResizing || isRotating;

  // ----- start interactions -----
  const handleMouseDown = (e) => {
    e.stopPropagation();
    onSelect?.();
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
    setStartPos({ x, y });
  };

  const handleResizeMouseDown = (e, handle) => {
    e.stopPropagation();
    onSelect?.();
    setIsResizing(true);
    setResizeHandle(handle);
    setDragStart({ x: e.clientX, y: e.clientY });
    setStartPos({ x, y });
    setStartSize({ width, height });
  };

  const handleRotateMouseDown = (e) => {
    e.stopPropagation();
    onSelect?.();

    setIsRotating(true);
    const svgEl = svgRef?.current ?? e.currentTarget.ownerSVGElement;
    const p = svgClientPoint(svgEl, e.clientX, e.clientY);
    setDragStart({ x: p.x, y: p.y });
    setStartRotation(rotation);
  };

  // ----- move/resize/rotate (global) -----
  const onMove = (e) => {
    if (isDragging && !isResizing && !isRotating) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      onPositionChange?.(id, startPos.x + dx, startPos.y + dy);
      return;
    }

    if (isResizing) {
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;

      let newWidth  = startSize.width;
      let newHeight = startSize.height;
      let newX = startPos.x;
      let newY = startPos.y;

      switch (resizeHandle) {
        case "se":
          newWidth  = Math.max(20, startSize.width  + dx);
          newHeight = Math.max(20, startSize.height + dy);
          break;
        case "sw":
          newWidth  = Math.max(20, startSize.width  - dx);
          newHeight = Math.max(20, startSize.height + dy);
          newX = startPos.x + (startSize.width - newWidth);
          break;
        case "ne":
          newWidth  = Math.max(20, startSize.width  + dx);
          newHeight = Math.max(20, startSize.height - dy);
          newY = startPos.y + (startSize.height - newHeight);
          break;
        case "nw":
          newWidth  = Math.max(20, startSize.width  - dx);
          newHeight = Math.max(20, startSize.height - dy);
          newX = startPos.x + (startSize.width - newWidth);
          newY = startPos.y + (startSize.height - newHeight);
          break;
        default:
          break;
      }
      onSizeChange?.(id, newWidth, newHeight, newX, newY);
      return;
    }

    if (isRotating) {
      const cx = x + width / 2;
      const cy = y + height / 2;

      const svgEl = svgRef?.current ?? document.getElementById("design-svg");
      if (!svgEl) return;
      const p = svgClientPoint(svgEl, e.clientX, e.clientY);

      const currentAngle = Math.atan2(p.y - cy, p.x - cx) * (180 / Math.PI);
      const startAngle   = Math.atan2(dragStart.y - cy, dragStart.x - cx) * (180 / Math.PI);

      const angleDiff = normalizeAngle(currentAngle - startAngle);
      const newRotation = startRotation + angleDiff;
      onRotationChange?.(id, newRotation);
    }
  };

  const onUp = () => {
    setIsDragging(false);
    setIsResizing(false);
    setIsRotating(false);
    setResizeHandle(null);
  };

  useGlobalPointerListeners(active, onMove, onUp, [
    dragStart, startPos, startSize, startRotation, resizeHandle, x, y, width, height
  ]);

  if (!visible) return null;

  return (
    <g>
      {/* base image */}
      <image
        href={src}
        x={x}
        y={y}
        width={width}
        height={height}
        style={{ cursor: isDragging ? "grabbing" : "grab" }}
        transform={`rotate(${rotation} ${x + width / 2} ${y + height / 2})`}
        onMouseDown={handleMouseDown}
        onClick={(e) => {
          e.stopPropagation();
          onSelect?.();
        }}
      />

      {/* selection UI */}
      {isSelected && (
        <g onClick={(e) => e.stopPropagation()}>
          <rect
            x={x}
            y={y}
            width={width}
            height={height}
            fill="none"
            stroke="#000000"
            strokeWidth="2"
            strokeDasharray="5,5"
            transform={`rotate(${rotation} ${x + width / 2} ${y + height / 2})`}
            style={{ pointerEvents: "none" }}
          />

          {/* rotation handle */}
          <g transform={`rotate(${rotation} ${x + width / 2} ${y + height / 2})`}>
            <line
              x1={x + width / 2}
              y1={y - 4}
              x2={x + width / 2}
              y2={y - 20}
              stroke="#000000"
              strokeWidth="2"
              style={{ pointerEvents: "none" }}
            />
            <circle
              cx={x + width / 2}
              cy={y - 20}
              r="6"
              fill="#000000"
              stroke="white"
              strokeWidth="2"
              style={{ cursor: "grab" }}
              onMouseDown={handleRotateMouseDown}
              onClick={(e) => e.stopPropagation()}
            />
          </g>

          {/* resize handles */}
          <g transform={`rotate(${rotation} ${x + width / 2} ${y + height / 2})`}>
            {/* TL */}
            <rect
              x={x - 4}
              y={y - 4}
              width="8"
              height="8"
              fill="#000000"
              stroke="white"
              strokeWidth="2"
              style={{ cursor: "nw-resize" }}
              onMouseDown={(e) => handleResizeMouseDown(e, "nw")}
              onClick={(e) => e.stopPropagation()}
            />
            {/* TR */}
            <rect
              x={x + width - 4}
              y={y - 4}
              width="8"
              height="8"
              fill="#000000"
              stroke="white"
              strokeWidth="2"
              style={{ cursor: "ne-resize" }}
              onMouseDown={(e) => handleResizeMouseDown(e, "ne")}
              onClick={(e) => e.stopPropagation()}
            />
            {/* BL */}
            <rect
              x={x - 4}
              y={y + height - 4}
              width="8"
              height="8"
              fill="#000000"
              stroke="white"
              strokeWidth="2"
              style={{ cursor: "sw-resize" }}
              onMouseDown={(e) => handleResizeMouseDown(e, "sw")}
              onClick={(e) => e.stopPropagation()}
            />
            {/* BR */}
            <rect
              x={x + width - 4}
              y={y + height - 4}
              width="8"
              height="8"
              fill="#000000"
              stroke="white"
              strokeWidth="2"
              style={{ cursor: "se-resize" }}
              onMouseDown={(e) => handleResizeMouseDown(e, "se")}
              onClick={(e) => e.stopPropagation()}
            />
          </g>
        </g>
      )}
    </g>
  );
}
