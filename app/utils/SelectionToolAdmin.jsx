import { useRef, useState, useEffect } from "react";

const STARPOINTS = 13;

export default function SelectionToolAdmin({ imageSrc, onSelectBox, initialBox }) {
  const imgRef = useRef(null);

  const [isDragging, setIsDragging] = useState(false);
  const [start, setStart] = useState({ x: 0, y: 0 });
  const [box, setBox] = useState(initialBox || null); // rectangle or ellipse
  const [shape, setShape] = useState(initialBox?.shape || "rectangle"); // "rectangle" | "ellipse" | "star"

  // Convert percentage box to pixels whenever initialBox changes
  useEffect(() => {
    if (!initialBox || !imgRef.current) {
      setBox(null);
      return;
    }
    const rect = imgRef.current.getBoundingClientRect();

    if (initialBox.shape === "ellipse") {
      setBox({
        cx: initialBox.cx * rect.width,
        cy: initialBox.cy * rect.height,
        rx: initialBox.rx * rect.width,
        ry: initialBox.ry * rect.height,
      });
    } else if (initialBox.shape === "star") {
      setBox({
        cx: initialBox.cx * rect.width,
        cy: initialBox.cy * rect.height,
        rOuter: initialBox.rOuter * rect.width,
        rInner: initialBox.rInner * rect.width,
        points: STARPOINTS,
      });
    } else {
      setBox({
        x: initialBox.x * rect.width,
        y: initialBox.y * rect.height,
        width: initialBox.width * rect.width,
        height: initialBox.height * rect.height,
      });
    }
  }, [initialBox]);

  const handleShapeChange = (e) => {
    const newShape = e.target.value;
    setShape(newShape);
    setBox(null); // clear previous selection if any
  };

  const handleMouseDown = (e) => {
    const rect = imgRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setStart({ x, y });
    setBox(null);
    setIsDragging(true);
  };

  const handleMouseMove = (e) => {
    if (!isDragging || !imgRef.current) return;

    const rect = imgRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (shape === "rectangle") {
      const newBox = {
        x: Math.min(start.x, x),
        y: Math.min(start.y, y),
        width: Math.abs(start.x - x),
        height: Math.abs(start.y - y),
      };
      setBox(newBox);

      if (onSelectBox) {
        onSelectBox({
          shape: "rectangle",
          x: newBox.x / rect.width,
          y: newBox.y / rect.height,
          width: newBox.width / rect.width,
          height: newBox.height / rect.height,
        });
      }
    } else if (shape === "ellipse") {
      const cx = (start.x + x) / 2;
      const cy = (start.y + y) / 2;
      const rx = Math.abs(x - start.x) / 2;
      const ry = Math.abs(y - start.y) / 2;

      const newEllipse = { cx, cy, rx, ry };
      setBox(newEllipse);

      if (onSelectBox) {
        onSelectBox({
          shape: "ellipse",
          cx: cx / rect.width,
          cy: cy / rect.height,
          rx: rx / rect.width,
          ry: ry / rect.height,
        });
      }
    } else if (shape === "star") {
      const cx = start.x;
      const cy = start.y;
      const rOuter = Math.hypot(x - start.x, y - start.y);
      const rInner = rOuter * 0.5;
      const points = STARPOINTS;
      const newStar = { cx, cy, rOuter, rInner, points };
      setBox(newStar);
      if (onSelectBox) {
        onSelectBox({
          shape: "star",
          cx: cx / rect.width,
          cy: cy / rect.height,
          rOuter: rOuter / rect.width,
          rInner: rInner / rect.width,
          points,
        });
      }
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const generateStarPoints = (cx, cy, rOuter, rInner, points) => {
    const verts = [];
    for (let i = 0; i < points; i++) {
      let angleOuter = (i * 2 * Math.PI) / points - Math.PI / 2;
      verts.push({
        x: cx + rOuter * Math.cos(angleOuter),
        y: cy + rOuter * Math.sin(angleOuter),
      });
      let angleInner = angleOuter + Math.PI / points;
      verts.push({
        x: cx + rInner * Math.cos(angleInner),
        y: cy + rInner * Math.sin(angleInner),
      });
    }
    return verts;
  };

  return (
    <div>
      {/* Mode toggle */}
      <div style={{ marginBottom: "10px" }}>
        <label>
          <input
            type="radio"
            name="selectionMode"
            value="rectangle"
            checked={shape === "rectangle"}
            onChange={handleShapeChange}
          />
          Rectangle
        </label>
        <label style={{ marginLeft: "10px" }}>
          <input
            type="radio"
            name="selectionMode"
            value="ellipse"
            checked={shape === "ellipse"}
            onChange={handleShapeChange}
          />
          Ellipse
        </label>
        <label style={{ marginLeft: "10px" }}>
          <input
            type="radio"
            name="selectionMode"
            value="star"
            checked={shape === "star"}
            onChange={handleShapeChange}
          />
          Star
        </label>
      </div>

      <div
        style={{ position: "relative", display: "inline-block" }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
      >
        <img
          ref={imgRef}
          src={imageSrc}
          style={{ width: 600, height: "auto", display: "block", userSelect: "none" }}
          draggable={false}
        />
        {box &&
          (shape === "rectangle" ? (
            <div
              style={{
                position: "absolute",
                left: box.x,
                top: box.y,
                width: box.width,
                height: box.height,
                border: "2px dashed blue",
                pointerEvents: "none",
              }}
            />
          ) : shape === "ellipse" ? (
            <div
              style={{
                position: "absolute",
                left: box.cx - box.rx,
                top: box.cy - box.ry,
                width: box.rx * 2,
                height: box.ry * 2,
                border: "2px dashed blue",
                borderRadius: "50%",
                pointerEvents: "none",
              }}
            />
          ) : (
            <svg
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                pointerEvents: "none",
              }}
            >
              <polygon
                points={generateStarPoints(box.cx, box.cy, box.rOuter, box.rInner, box.points)
                  .map((p) => `${p.x},${p.y}`)
                  .join(" ")}
                fill="transparent"
                stroke="blue"
                strokeWidth={2}
              />
            </svg>
          ))}
      </div>
    </div>
  );
}

