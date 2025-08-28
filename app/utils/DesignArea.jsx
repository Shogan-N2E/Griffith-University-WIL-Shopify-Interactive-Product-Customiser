import { useState, useEffect} from "react";
import TextItem from "./TextItem";

export default function DesignArea({ coords, texts, setTexts, deleteText }) {
  const { x, y, width, height } = coords;
  const [selectedTextId, setSelectedTextId] = useState(null);
  const [isRotating, setIsRotating] = useState(false);

  // Debug selected text ID changes
  useEffect(() => {
    console.log("Selected text ID:", selectedTextId);
  }, [selectedTextId]);

  // Add mouse move and up event listeners for rotation
  useEffect(() => {
    if (isRotating && selectedTextId) {
      const handleMouseMove = (e) => {
        const selectedText = texts.find(text => text.id === selectedTextId);
        if (!selectedText) return;
        
        // Calculate angle based on mouse position relative to text center
        const textCenterX = selectedText.x;
        const textCenterY = selectedText.y;
        const dx = e.clientX - x - textCenterX;
        const dy = e.clientY - y - textCenterY;
        const angle = Math.atan2(dy, dx) * (180 / Math.PI);
        
        // Update rotation
        updateRotation(selectedTextId, angle);
      };
      
      const handleMouseUp = () => {
        setIsRotating(false);
      };
      
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isRotating, selectedTextId, texts, x, y]);

  const updateText = (id, newText) => {
    setTexts((items) =>
      items.map((item) =>
        item.id === id ? { ...item, text: newText } : item
      )
    );
  };

  const updatePosition = (id, pos) => {
    setTexts((items) =>
      items.map((item) =>
        item.id === id ? { ...item, x: pos.x, y: pos.y } : item
      )
    );
  };

  const updateRotation = (id, angle) => {
    setTexts((items) =>
      items.map((item) =>
        item.id === id ? { ...item, rotation: angle } : item
      )
    );
  };

  const finishEditing = (id) => {
    setTexts((items) =>
      items.map((item) =>
        item.id === id ? { ...item, isEditing: false } : item
      )
    );
  };

  const handleSelectText = (id) => {
    setSelectedTextId(id);
  };

  const handleDeleteSelected = () => {
    if (selectedTextId && deleteText) {
      deleteText(selectedTextId);
      setSelectedTextId(null);
    }
  };

  const startRotating = () => {
    setIsRotating(true);
  };

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      {/* Delete text button */}
      {selectedTextId !== null && (
        <div 
          style={{
            position: "absolute",
            top: "10px",
            right: "10px",
            zIndex: 1000,
            padding: "10px",
            backgroundColor: "rgba(255, 255, 255, 0.8)",
            borderRadius: "4px",
            boxShadow: "0 2px 4px rgba(0,0,0,0.2)"
          }}
        >
          <button 
            onClick={handleDeleteSelected}
            style={{
              padding: "8px 12px",
              backgroundColor: "#ff4d4f",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              fontWeight: "bold"
            }}
          >
            Delete Selected Text
          </button>
        </div>
      )}
      
      {/* Debug display for selected ID */}
      {selectedTextId !== null && (
        <div style={{
          position: "absolute",
          top: "60px",
          right: "10px",
          zIndex: 1000,
          padding: "8px",
          backgroundColor: "#f0f0f0",
          border: "1px solid #ccc",
          borderRadius: "4px"
        }}>
          Selected ID: {selectedTextId}
        </div>
      )}
      
      <svg
        className="w-screen h-screen"
        style={{
          position: "absolute",
          left: x,
          top: y,
          width: width,
          height: height,
          backgroundColor: "white",
        }}
        onClick={(e) => {
          // If clicking directly on the SVG (not a text item), deselect
          if (e.target.tagName === "svg") {
            console.log("Clearing selection");
            setSelectedTextId(null);
          }
        }}
      >
        {texts.map(({ id, x, y, text, isEditing, rotation = 0 }) => (
          <TextItem
            key={id}
            id={id}
            x={x}
            y={y}
            rotation={rotation}
            initialText={text}
            isEditing={isEditing}
            isSelected={id === selectedTextId}
            isRotating={isRotating && id === selectedTextId}
            onChange={(val) => updateText(id, val)}
            onEditComplete={() => finishEditing(id)}
            onPositionChange={(pos) => updatePosition(id, pos)}
            onSelect={handleSelectText}
            onStartRotating={startRotating}
          />
        ))}
      </svg>
    </div>
  );
}
