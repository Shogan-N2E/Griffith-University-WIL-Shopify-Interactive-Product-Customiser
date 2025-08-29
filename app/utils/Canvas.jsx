import React, { useRef, useEffect, useState } from "react";

import DesignArea from "./DesignArea";

export default function Canvas() {
  let tempCoords = { x: 100, y: 100, width: 200, height: 200 };
  let coords = tempCoords;

  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [currentFont, setCurrentFont] = useState("Arial");

  const designAreaRef = useRef();

  const handleExportPDF = async () => {
    if (!designAreaRef.current?.getSVG) return;

    const svgElement = designAreaRef.current.getSVG();
    if (!svgElement) {
      console.error("SVG el not found");
      return;
    }

    // Serialise SVG to string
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

  const handleAddText = () => {
    console.log("Adding text with font:", currentFont);
    designAreaRef.current?.addText(currentFont);
  };

  const handleFontChange = (e) => {
    const font = e.target.value;
    console.log("Font changed to:", font);
    setCurrentFont(font);
    console.log("Calling updateSelectedTextFont with:", font);
    designAreaRef.current?.updateSelectedTextFont(font);
  }

  const handleTextItemSelect = (font) => {
    console.log("Text item selected with font:", font);
    setCurrentFont(font);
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
        ref={designAreaRef}
        coords={centeredCoords}
        defaultFont={currentFont}
        onSelectTextItem={handleTextItemSelect}
      />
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
