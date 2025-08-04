import { useEffect, useState } from "react";

import DesignArea from "./DesignArea";

export default function Canvas() {
  let tempCoords = { x: 100, y: 100, width: 200, height: 200 };
  let coords = tempCoords;

  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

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
    width: coords.width,
    height: coords.height,
    x: (canvasSize.width - coords.width) / 2,
    y: (canvasSize.height - coords.height) / 2,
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
      <DesignArea coords={centeredCoords}/>
    </div>
  );
}
