import { useRef, useEffect, useState } from "react";
import DesignArea from "./DesignArea";

/*
-----Canvas component-----
 * This component acts as the main design workspace where users can interact with
 * the design area, manage fonts, and export the design as a PDF.
 */
export default function Canvas() {
  // Default coordinates for the design area (acts as a placeholder)
  let tempCoords = { x: 100, y: 100, width: 200, height: 200 };
  let coords = tempCoords;

  // State for responsive canvas dimensions
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  // State for the currently selected font
  const [currentFont, setCurrentFont] = useState("Arial");

  // Ref for accessing methods inside the DesignArea component
  const designAreaRef = useRef();

  /*
   * Handles exporting the current design area to PDF.
   * Sends the serialized SVG to the backend (`/api/svg`) where the conversion is handled.
   */
  const handleExportPDF = async () => {
    if (!designAreaRef.current?.getSVG) return;
    const svgElement = designAreaRef.current.getSVG();
    if (!svgElement) {
      console.error("Design area not found");
      return;
    }

    // Convert SVG DOM element into a serialized string
    const svgString = new XMLSerializer().serializeToString(svgElement);

    try {
      const response = await fetch("/api/svg", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ svg: svgString }),
      });

      const data = await response.json();
      if (data.success) {
        alert("PDF created. URL: " + data.url);
        // Save URL to cart line property
      } else {
        alert("Failed to create PDF");
      }
    } catch (err) {
      console.error("Error exporting PDF:", err);
    }
  };


  // Updates the canvas size when the component mounts or when the window is resized.
  useEffect(() => {
    const updateSize = () => {
      setCanvasSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    updateSize(); //inital size
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  // Calculate coordinates to center the design area inside the canvas.
  const centeredCoords = {
    width: coords.width,
    height: coords.height,
    x: (canvasSize.width - coords.width) / 2,
    y: (canvasSize.height - coords.height) / 2,
  };

  //Adds a new text element to the design area using the current font.
  const handleAddText = () => {
    //console.log("Adding text with font:", currentFont);
    designAreaRef.current?.addText(currentFont);
  };

  /*
   * Handles changes in the font dropdown.
   * Updates the current font and logs the change.
   */
  const handleFontChange = (e) => {
    const font = e.target.value;
    //console.log("Font changed to:", font);
    setCurrentFont(font);
    // Optional: Update selected text element in design area
    // designAreaRef.current?.updateSelectedTextFont(font);
  }  

  return (
  <div
      style={{
        overflow: "hidden",
        backgroundColor: "gray",
        width: "100vw",
        height: "100vh",
      }}
    >
      {/* Design area workspace */}
      <DesignArea
        ref={designAreaRef}
        coords={centeredCoords}
      />

      {/* UI Controls */}
      <div style={{ position: "absolute", top: 10, left: 10 }}>
        <div style={{ fontFamily: "Arial" }}>Current Font: {currentFont}</div>
        <select value={currentFont} onChange={handleFontChange}>
          <option value="Arial">Arial</option>
          <option value="Verdana">Verdana</option>
          <option value="Times New Roman">Times New Roman</option>
          <option value="Comic Sans MS">Comic Sans MS</option>
          <option value="Georgia">Georgia</option>
          <option value="Courier New">Courier New</option>
          <option value="Impact">Impact</option>
        </select>
        <button onClick={handleAddText}>Add Text</button>
        <button onClick={handleExportPDF}>Export PDF</button>
      </div>
    </div>
  );
}