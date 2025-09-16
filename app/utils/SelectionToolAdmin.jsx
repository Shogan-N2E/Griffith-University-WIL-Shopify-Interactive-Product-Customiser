import { useRef, useState, useEffect } from "react";

/**
 * SelectionToolAdmin
 *
 * Renders an image with a draggable selection box (click + drag).
 * Allows an admin to select and normalize a rectangular area of an image.
 *
 * Props:
 * - imageSrc: source URL for the image
 * - onSelectBox: callback fired with normalized coordinates of selection box
 * - initialBox: optional normalized box ({ x, y, width, height }) to preload
 */
export default function SelectionToolAdmin({ imageSrc, onSelectBox, initialBox }) {
  const imgRef = useRef(null); // reference to the <img> DOM element

  //-----Interaction states-----
  const [isDragging, setIsDragging] = useState(false);// is user currently dragging?
  const [start, setStart] = useState({ x: 0, y: 0 }); // starting drag position
  const [box, setBox] = useState(initialBox || null); // current selection box relative to image{ x, y, width, height }
  const [imageDims, setImageDims] = useState({ width: 0, height: 0 }); // current image size in px

  /*
  useEffect(() => {
    setBox(initialBox || null);
  }, [initialBox]);
  */

  /**
  -----Synchronise Selection Box-----
   * Effect: When an Selection Box is provided, convert its normalized values (0–1)
   * into pixel coordinates relative to the current image size.
   */
    useEffect(() => {
    if (initialBox && imgRef.current) {
      const rect = imgRef.current.getBoundingClientRect();
      setImageDims({ width: rect.width, height: rect.height });

      setBox({
        x: initialBox.x * rect.width,
        y: initialBox.y * rect.height,
        width: initialBox.width * rect.width,
        height: initialBox.height * rect.height,
      });
    }
  }, [initialBox]);


  /*
  -----Mouse Click Down Handler-----
   * Start a new selection.
   * Records image dimensions, drag start position, and resets current box.
   */
  const handleMouseDown = (e) => {
    // Get image dimensions.
    const rect = imgRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setImageDims({ width: rect.width, height: rect.height }); // Set image dimensions.
    setStart({ x, y }); // Set the initial mouse click relative to the image.
    setBox(null); // Clear any existing box
    setIsDragging(true);
  }

  /**
  -----Mouse Drag Handler-----
   * Mouse Move: Update selection box while dragging.
   * Creates a new box (in pixels) and sends normalized box via onSelectBox callback.
   */
  const handleMouseMove = (e) => {
    if (!isDragging || !imgRef.current) return;

    // Get image dimensions.
    const rect = imgRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    //Ensures selection box functions regardless of drag direction.
    const newBox = {
      x: Math.min(start.x, x),
      y: Math.min(start.y, y),
      width: Math.abs(start.x - x),
      height: Math.abs(start.y - y),
    };
    setBox(newBox);
    
    //Normalise selection box (0-1) before sending to the parent.
    if (onSelectBox && imageDims.width && imageDims.height) {
      onSelectBox({
        x: newBox.x / rect.width,
        y: newBox.y / rect.height,
        width: newBox.width / rect.width,
        height: newBox.height / rect.height,
      });
    }
  };

  /*
  -----End dragging interaction-----
   */
  const handleMouseUp = () => {
    setIsDragging(false);
  };

  //-----Render-----
  return (
    <div
      style={{ position: "relative", display: "inline-block" }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
    >
      {/* Base image */}
      <img
        ref={imgRef}
        src={imageSrc}
        style={{ maxWidth: "100%", height: "auto", display: "block", userSelect: "none" }}
        draggable={false}
      />

      {/* Selection box (only shown if dragging or loaded) */}
      {box && (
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
      )}
    </div>
  );
}

