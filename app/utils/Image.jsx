import { useRef, useState, useEffect } from "react";

// Utility function to normalize an angle to the range [-180, 180].
// Ensures rotations don’t accumulate beyond full circles.
const normalizeAngle = (angle) => {
  while (angle > 180) angle -= 360;
  while (angle < -180) angle += 360;
  return angle;
};

/* 
-----Component Handling Design Images-----
* Supports dragging, resizing, rotating, selecting, and deleting.
* Props:
*  svgRef: reference to the parent SVG element
*  id: unique identifier for this image
*  x, y: position in the SVG
*  src: image source
*  width, height: dimensions of the image
*  rotation: rotation angle (in degrees)
*  visible: whether the image is rendered
*  onPositionChange, onSizeChange, onRotationChange: callbacks for updates
*  onDelete: callback for deleting the image <ADD CONTEXT HERE>
*  onClick: callback when the image is clicked
*  isSelected: whether the image is selected (shows handles if true)
*/
export function ImageItem({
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
  onDelete,
  onClick,
  isSelected = false,
}) {

  // Internal state tracking interaction modes
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [isRotating, setIsRotating] = useState(false);

  // Stores initial values when a drag/resize/rotate starts
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [startSize, setStartSize] = useState({ width: 0, height: 0 });
  const [startRotation, setStartRotation] = useState(0);
  const [resizeHandle, setResizeHandle] = useState(null);

  // Clamp helper to keep values within min/max boundaries
  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  // Handle image drag start
  const handleMouseDown = (e) => {
    e.stopPropagation();
    
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
    setStartPos({ x, y });
  };
// Handle resize start on one of the corner handles
  const handleResizeMouseDown = (e, handle) => {
    e.stopPropagation();
    
    setIsResizing(true);
    setResizeHandle(handle);
    setDragStart({ x: e.clientX, y: e.clientY });
    setStartPos({ x, y });
    setStartSize({ width, height });
  };

  // Handle rotate start via the rotation handle
  const handleRotateMouseDown = (e) => {
    e.stopPropagation();
    
    setIsRotating(true);
    
  // Calculate rotation center
    const centerX = x + width / 2;
    const centerY = y + height / 2;
    
  // Store mouse position converted to SVG coordinates
    const rect = e.currentTarget.ownerSVGElement.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    setDragStart({ x: mouseX, y: mouseY });
    setStartRotation(rotation);
  };

  // Handle mouse move while dragging, resizing, or rotating
  const handleMouseMove = (e) => {
    if (isDragging && !isResizing && !isRotating) {
  //-----Dragging-----
      const deltaX = e.clientX - dragStart.x;
      const deltaY = e.clientY - dragStart.y;
      
      
      const parentRect = svgRef.current.getBoundingClientRect();

      let newX = startPos.x + deltaX;
      let newY = startPos.y + deltaY;
      
      // Clamp within SVG boundaries
      //newX = clamp(newX, -startPos.x / 2, parentRect.width - startPos.x / 2);
      //newY = clamp(newY, -startPos.y / 2, parentRect.height - startPos.y / 2);
      
      if (onPositionChange) {
        onPositionChange(id, newX, newY);
      }
    } else if (isResizing) {
  //-----Resizing----
      const deltaX = e.clientX - dragStart.x;
      const deltaY = e.clientY - dragStart.y;
      
      let newWidth = startSize.width;
      let newHeight = startSize.height;
      let newX = startPos.x;
      let newY = startPos.y;

      
  // Adjust size and/or position depending on which handle is grabbed
      switch (resizeHandle) {
  case 'se': // bottom right
          newWidth = Math.max(20, startSize.width + deltaX);
          newHeight = Math.max(20, startSize.height + deltaY);
          break;
  case 'sw': // bottom left
          newWidth = Math.max(20, startSize.width - deltaX);
          newHeight = Math.max(20, startSize.height + deltaY);
          newX = startPos.x + (startSize.width - newWidth);
          break;
  case 'ne': // top right
          newWidth = Math.max(20, startSize.width + deltaX);
          newHeight = Math.max(20, startSize.height - deltaY);
          newY = startPos.y + (startSize.height - newHeight);
          break;
  case 'nw': // top left
          newWidth = Math.max(20, startSize.width - deltaX);
          newHeight = Math.max(20, startSize.height - deltaY);
          newX = startPos.x + (startSize.width - newWidth);
          newY = startPos.y + (startSize.height - newHeight);
          break;
      }

      if (onSizeChange) {
        onSizeChange(id, newWidth, newHeight, newX, newY);
      }
    } else if (isRotating) {
  //-----Rotating-----
      const centerX = x + width / 2;
      const centerY = y + height / 2;
      
  // Current mouse position converted to SVG coordinates
      const svgElement = document.getElementById('design-svg');
      if (!svgElement) return;
      
      const rect = svgElement.getBoundingClientRect();
      const currentMouseX = e.clientX - rect.left;
      const currentMouseY = e.clientY - rect.top;
      
  // Calculate angle between current mouse position and center
      const currentAngle = Math.atan2(currentMouseY - centerY, currentMouseX - centerX) * 180 / Math.PI;
      const startAngle = Math.atan2(dragStart.y - centerY, dragStart.x - centerX) * 180 / Math.PI;
      
  // Calculate angle difference and normalize
      let angleDiff = normalizeAngle(currentAngle - startAngle);
      
  // Calculate new rotation value
      const newRotation = startRotation + angleDiff;
      
      if (onRotationChange) {
        onRotationChange(id, newRotation);
      }
    }
  };

  // End drag/resize/rotate when mouse released
  const handleMouseUp = () => {
    setIsDragging(false);
    setIsResizing(false);
    setIsRotating(false);
    setResizeHandle(null);
  };

  // Attach global mouse listeners during interaction
  useEffect(() => {
    if (isDragging || isResizing || isRotating) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }
    
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, isResizing, isRotating, dragStart, startPos, startSize, startRotation, resizeHandle]);

  if (!visible) return null;

  return (
    <g>
      {/* The actual image element rendered inside the SVG */}
      <image
        href={src}
        x={x}
        y={y}
        width={width}
        height={height}
        style={{ cursor: isDragging ? "grabbing" : "grab" }}
        transform={`rotate(${rotation} ${x + width/2} ${y + height/2})`}
        onMouseDown={handleMouseDown}
        onClick={(e) => {
          e.stopPropagation();
          if (onClick) onClick(id);
        }}
      />
      
  {/* If selected, render visual aids: selection border, rotation, resize handles */}
      {isSelected && (
        <g onClick={(e) => e.stopPropagation()}>
          {/* Selection border*/}
          <rect
            x={x}
            y={y}
            width={width}
            height={height}
            fill="none"
            stroke="#000000"
            strokeWidth="2"
            strokeDasharray="5,5"
            transform={`rotate(${rotation} ${x + width/2} ${y + height/2})`}
            style={{ pointerEvents: "none" }}
          />
          
          {/* Rotation handle */}
          <g transform={`rotate(${rotation} ${x + width/2} ${y + height/2})`}>
            {/* Rotation handle connector line */}
            <line
              x1={x + width/2}
              y1={y - 4}
              x2={x + width/2}
              y2={y - 20}
              stroke="#000000"
              strokeWidth="2"
              style={{ pointerEvents: "none" }}
            />
            {/* Rotation handle (circle) */}
            <circle
              cx={x + width/2}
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

          {/* Resize handles*/}
          <g transform={`rotate(${rotation} ${x + width/2} ${y + height/2})`}>
            {/* Top-left */}
            <rect
              x={x - 4}
              y={y - 4}
              width="8"
              height="8"
              fill="#000000"
              stroke="white"
              strokeWidth="2"
              style={{ cursor: "nw-resize" }}
              onMouseDown={(e) => handleResizeMouseDown(e, 'nw')}
              onClick={(e) => e.stopPropagation()}
            />

            {/* Top-right */}
            <rect
              x={x + width - 4}
              y={y - 4}
              width="8"
              height="8"
              fill="#000000"
              stroke="white"
              strokeWidth="2"
              style={{ cursor: "ne-resize" }}
              onMouseDown={(e) => handleResizeMouseDown(e, 'ne')}
              onClick={(e) => e.stopPropagation()}
            />

            {/* Bottom-left */}
            <rect
              x={x - 4}
              y={y + height - 4}
              width="8"
              height="8"
              fill="#000000"
              stroke="white"
              strokeWidth="2"
              style={{ cursor: "sw-resize" }}
              onMouseDown={(e) => handleResizeMouseDown(e, 'sw')}
              onClick={(e) => e.stopPropagation()}
            />

            {/* Bottom-right */}
            <rect
              x={x + width - 4}
              y={y + height - 4}
              width="8"
              height="8"
              fill="#000000"
              stroke="white"
              strokeWidth="2"
              style={{ cursor: "se-resize" }}
              onMouseDown={(e) => handleResizeMouseDown(e, 'se')}
              onClick={(e) => e.stopPropagation()}
            />
          </g>
        </g>
      )}
    </g>
  );
}

// Component handling image upload logic.
// Provides hidden file input for selecting images and passes uploaded
// image metadata (position, size, rotation) back to parent.
// Props:
// - onImageAdd: callback receiving new image object
export default function ImageUploader({ onImageAdd }) {
  const fileInputRef = useRef(null);

  const handleImageButtonClick = () => {
  // Trigger hidden file input
    fileInputRef.current?.click();
  };

  // Handle file selection event
  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

  // Validate image file
    if (!file.type.startsWith('image/')) {
  alert('Only image files can be uploaded.');
      return;
    }

    // Convert file to base64 DataURL for use as `src`
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataURL = event.target.result;
      
      // Load image object to check dimensions
      const img = new Image();
      img.onload = () => {
        // Constrain image size to max 200px
        let newWidth = img.width;
        let newHeight = img.height;
        
        const maxSize = 200;
        if (newWidth > maxSize || newHeight > maxSize) {
          const ratio = Math.min(maxSize / newWidth, maxSize / newHeight);
          newWidth = newWidth * ratio;
          newHeight = newHeight * ratio;
        }

        // Construct new image object with default position and rotation
        const newImage = {
          id: Date.now(), // Temporary ID (UUID recommended in production)
          src: dataURL,
          x: 50, // Default position
          y: 50,
          width: newWidth,
          height: newHeight,
          rotation: 0, // Default rotation
          visible: true,
        };

        if (onImageAdd) {
          onImageAdd(newImage);
        }
      };
      img.src = dataURL;
    };

    reader.readAsDataURL(file);
    
  // Reset file input (to allow re-selecting the same file)
    e.target.value = '';
  };

  return (
    <>
      {/* Hidden file input for uploads */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleFileSelect}
      />

      {/* Component provides only upload logic; UI handled by parent */}
      <div style={{ display: 'none' }} />
    </>
  );
}

// Hook encapsulating image upload behavior for reuse.
// Provides a trigger function and a hidden file input element generator.
export function useImageUpload() {
  const fileInputRef = useRef(null);
  
  // Expose a function to trigger upload dialog
  const triggerImageUpload = () => {
    fileInputRef.current?.click();
  };

  // Expose a factory for creating the hidden file input
  const createFileInput = (onImageAdd) => (
    <input
      ref={fileInputRef}
      type="file"
      accept="image/*"
      style={{ display: 'none' }}
      onChange={(e) => {
        const file = e.target.files[0];
        if (!file || !file.type.startsWith('image/')) {
          if (file) alert("Only image files can be uploaded");
          return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
          const dataURL = event.target.result;
          const img = new Image();
          img.onload = () => {
            let newWidth = img.width;
            let newHeight = img.height;
            
            const maxSize = 200;
            if (newWidth > maxSize || newHeight > maxSize) {
              const ratio = Math.min(maxSize / newWidth, maxSize / newHeight);
              newWidth = newWidth * ratio;
              newHeight = newHeight * ratio;
            }

            const newImage = {
              id: Date.now(),
              src: dataURL,
              x: 50,
              y: 50,
              width: newWidth,
              height: newHeight,
              rotation: 0,
              visible: true,
            };

            onImageAdd(newImage);
          };
          img.src = dataURL;
        };
        reader.readAsDataURL(file);
        // Reset input for re-selecting same file
        e.target.value = '';
      }}
    />
  );

  return { triggerImageUpload, createFileInput };
}
