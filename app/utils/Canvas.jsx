import { useEffect, useState } from "react";
import DesignArea from "./DesignArea";

export default function Canvas({ texts, setTexts, deleteText, coords: propCoords }) {
  const defaultCoords = { x: 100, y: 100, width: 200, height: 200 };
  
  const baseCoords = propCoords || defaultCoords;

  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

  // DeleteText function
  const handleDeleteText = deleteText || ((id) => {
    setTexts((prevTexts) => prevTexts.filter(text => text.id !== id));
  });

  // Update canvas size on mount and resize
  useEffect(() => {
    const updateSize = () => {
      setCanvasSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  // Center design area inside canvas
  const centeredCoords = {
    width: baseCoords.width,
    height: baseCoords.height,
    x: (canvasSize.width - baseCoords.width) / 2,
    y: (canvasSize.height - baseCoords.height) / 2,
  };

  return (
    <div
      style={{
        overflow: "hidden",
        backgroundColor: "gray",

        width: "100vw",
        height: "100vh",
      }}
    >
      <DesignArea 
        coords={centeredCoords}
        texts={texts} 
        setTexts={setTexts}
        deleteText={handleDeleteText} 
      />
    </div>
  );
}
