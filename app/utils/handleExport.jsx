export default async function handleExport(designAreaRef) {
  if (!designAreaRef.current?.getSVG) return;
  const svgElement = designAreaRef.current.getSVG();
  if (!svgElement) {
    console.error("Design area not found");
    return;
  }
  // Get size of design area for printing
  const rect = svgElement.getBoundingClientRect();
  const widthPx = rect.width;
  const heightPx = rect.height;

  // Serialise SVG to string
  const svgString = new XMLSerializer().serializeToString(svgElement);

  // Send serialised string to export handler
  try {
    const response = await fetch("/api/svgconvert", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ svg: svgString, widthPx, heightPx }),
    });

    const data = await response.json();
    console.log(data);
    if (data.success) {
      alert("Exported design file created. URL: " + data.url);
      // Save URL to cart line property
    } else {
      alert("Failed to create file");
    }
  } catch (err) {
    console.error("Error exporting file:", err);
  }
}

