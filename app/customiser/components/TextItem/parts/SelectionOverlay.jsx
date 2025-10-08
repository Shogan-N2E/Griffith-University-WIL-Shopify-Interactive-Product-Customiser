export default function SelectionOverlay({
  position,
  bbox,
  rotation,
  onRotateMouseDown,
  onResizeMouseDown,
}) {
  const { x, y } = position;
  const left = x - bbox.width / 2;
  const right = x + bbox.width / 2;
  const top = y - bbox.height / 2;
  const bottom = y + bbox.height / 2;

  return (
    <g onClick={(e) => e.stopPropagation()}>
      <rect
        x={left}
        y={top}
        width={bbox.width}
        height={bbox.height}
        fill="none"
        stroke="#f87171"
        strokeWidth="2"
        strokeDasharray="5,5"
        transform={`rotate(${rotation} ${x} ${y})`}
        style={{ pointerEvents: "none" }}
      />

      <g transform={`rotate(${rotation} ${x} ${y})`}>
        {/* rotate handle */}
        <line
          x1={x}
          y1={top - 4}
          x2={x}
          y2={top - 20}
          stroke="#f87171"
          strokeWidth="2"
          style={{ pointerEvents: "none" }}
        />
        <circle
          cx={x}
          cy={top - 20}
          r="6"
          fill="#f87171"
          stroke="white"
          strokeWidth="2"
          style={{ cursor: "grab" }}
          onMouseDown={onRotateMouseDown}
          onClick={(e) => e.stopPropagation()}
        />

        {/* corners */}
        <rect
          x={left - 4}
          y={top - 4}
          width="8"
          height="8"
          fill="#f87171"
          stroke="white"
          strokeWidth="2"
          style={{ cursor: "nw-resize" }}
          onMouseDown={(e) => onResizeMouseDown(e, "nw")}
          onClick={(e) => e.stopPropagation()}
        />
        <rect
          x={right - 4}
          y={top - 4}
          width="8"
          height="8"
          fill="#f87171"
          stroke="white"
          strokeWidth="2"
          style={{ cursor: "ne-resize" }}
          onMouseDown={(e) => onResizeMouseDown(e, "ne")}
          onClick={(e) => e.stopPropagation()}
        />
        <rect
          x={left - 4}
          y={bottom - 4}
          width="8"
          height="8"
          fill="#f87171"
          stroke="white"
          strokeWidth="2"
          style={{ cursor: "sw-resize" }}
          onMouseDown={(e) => onResizeMouseDown(e, "sw")}
          onClick={(e) => e.stopPropagation()}
        />
        <rect
          x={right - 4}
          y={bottom - 4}
          width="8"
          height="8"
          fill="#f87171"
          stroke="white"
          strokeWidth="2"
          style={{ cursor: "se-resize" }}
          onMouseDown={(e) => onResizeMouseDown(e, "se")}
          onClick={(e) => e.stopPropagation()}
        />
      </g>
    </g>
  );
}
