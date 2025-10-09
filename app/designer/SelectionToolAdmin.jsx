import { useRef, useState, useEffect } from "react";

import calculateStarPoints from "../customiser/components/CalculateStar";


/**
 * SelectionToolAdmin
 *
 * An admin tool for selecting areas of an image. Supports:
 *  - Rectangle
 *  - Ellipse
 *  - Star
 *
 * Props:
 * - imageSrc: source URL for the image
 * - onSelectBox: callback fired with normalized coordinates of selection box
 * - initialBox: optional normalized box ({ x, y, width, height }) to preload
 */
export default function SelectionToolAdmin({ imageSrc, onSelectBox, initialBox }) {
  const imgRef = useRef(null); // reference to the <img> element

  const [isDragging, setIsDragging] = useState(false);
  const [start, setStart] = useState({ x: 0, y: 0 });  // Initial mouse-down position
  const [box, setBox] = useState(initialBox || null); // rectangle or ellipse
  const [shape, setShape] = useState(initialBox?.shape || "rectangle"); // "rectangle" | "ellipse" | "star"


  const STAR_POINTS = 5; // Number of points on star shape


  // Convert normalised initialBox to pixel values when initialBox changes
  useEffect(() => {
    if (!initialBox || !imgRef.current) {
      setBox(null);
      return;
    }
    const rect = imgRef.current.getBoundingClientRect();

    switch (initialBox.shape) {
      case "ellipse":
        setBox({
          cx: initialBox.cx * rect.width,
          cy: initialBox.cy * rect.height,
          rx: initialBox.rx * rect.width,
          ry: initialBox.ry * rect.height,
        });
        break;

      case "star":
        setBox({
          cx: initialBox.cx * rect.width,
          cy: initialBox.cy * rect.height,
          rOuter: initialBox.rOuter * rect.width,
          rInner: initialBox.rInner * rect.width,
          points: STAR_POINTS,
        });
        break;

      default: // rectangle
        setBox({
          x: initialBox.x * rect.width,
          y: initialBox.y * rect.height,
          width: initialBox.width * rect.width,
          height: initialBox.height * rect.height,
        });
    }
  }, [initialBox]);


  // HANDLERS
  const handleShapeChange = (e) => {
    setShape(e.target.value);
    setBox(null); // clear previous selection when changing shape
  };

  const handleMouseDown = (e) => {
    if (!imgRef.current) return;
    const rect = imgRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setStart({ x, y }); // Set the initial mouse click relative to the image.
    setBox(null); // Clear any existing box
    setIsDragging(true);
  }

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

      onSelectBox?.({
        shape: "rectangle",
        x: newBox.x / rect.width,
        y: newBox.y / rect.height,
        width: newBox.width / rect.width,
        height: newBox.height / rect.height,
      });

    } else if (shape === "ellipse") {
      const cx = (start.x + x) / 2;
      const cy = (start.y + y) / 2;
      const rx = Math.abs(x - start.x) / 2;
      const ry = Math.abs(y - start.y) / 2;

      const newEllipse = { cx, cy, rx, ry };
      setBox(newEllipse);

      onSelectBox?.({
        shape: "ellipse",
        cx: cx / rect.width,
        cy: cy / rect.height,
        rx: rx / rect.width,
        ry: ry / rect.height,
      });

    } else if (shape === "star") {
      const cx = start.x;
      const cy = start.y;
      const rOuter = Math.hypot(x - start.x, y - start.y);
      const rInner = rOuter * 0.5;

      const newStar = { cx, cy, rOuter, rInner, points: STAR_POINTS };
      setBox(newStar);

      onSelectBox?.({
        shape: "star",
        cx: cx / rect.width,
        cy: cy / rect.height,
        rOuter: rOuter / rect.width,
        rInner: rInner / rect.width,
        points: STAR_POINTS,
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  return (
    <div>
      {/* Shape selection controls */}
      <div style={{ marginBottom: "10px" }}>
        {["rectangle", "ellipse", "star"].map((s) => (
          <label key={s} style={{ marginLeft: s === "rectangle" ? 0 : "10px" }}>
            <input
              type="radio"
              name="selectionMode"
              value={s}
              checked={shape === s}
              onChange={handleShapeChange}
            />
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </label>
        ))}
      </div>


      {/* Image + overlay */}
      <div
        style={{ position: "relative", display: "inline-block" }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
      >
        <img
          ref={imgRef}
          src={imageSrc}
          alt="Selection target"
          style={{ width: 600, height: "auto", display: "block", userSelect: "none" }}
          draggable={false}
        />

        {/* Render selection overlay */}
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
                points={calculateStarPoints(box.cx, box.cy, box.rOuter, box.rInner, box.points)}
                strokeDasharray="6 4"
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