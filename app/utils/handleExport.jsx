import { Canvg } from "canvg";

/**
 * Exports the current design area to a PNG.
 * @param {Object} designAreaRef - ref to the design area SVG container
 * @param {number} scale - optional scale for high-DPI export (default 4)
 * @param {boolean} uploadToServer - whether to send PNG to server
 */
export default async function handleExport(designAreaRef, scale = 4, uploadToServer = false) {
  if (!designAreaRef.current?.getSVG) return;

  const svgElement = designAreaRef.current.getSVG();
  const rect = svgElement.getBoundingClientRect();

  let svgString = new XMLSerializer().serializeToString(svgElement);

  // Create a canvas scaled for high DPI
  const canvas = document.createElement("canvas");
  canvas.width = rect.width * scale;
  canvas.height = rect.height * scale;

  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);

  svgString = svgString.replace(
  /<svg([^>]+)width="([^"]+)"([^>]+)height="([^"]+)"([^>]*)>/,
  `<svg$1width="${canvas.width}"$3height="${canvas.height}"$5>`
);

  // Render SVG into canvas using canvg
  const v = await Canvg.fromString(ctx, svgString, {
    ignoreMouse: true,
    ignoreAnimation: true,
  });
  await v.render();

  // Convert canvas to Blob
  canvas.toBlob(async (blob) => {
    if (!blob) {
      console.error("Failed to generate PNG");
      return;
    }

    // Download directly
    /*
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `design-${Date.now()}.png`;
    link.click();
    URL.revokeObjectURL(url);
    */
   
    // Upload to server
    if (uploadToServer) {
      const formData = new FormData();
      formData.append("file", blob, `design-${Date.now()}.png`);

      try {
        const response = await fetch("/api/svgconvert", {
          method: "POST",
          body: formData,
        });

        const data = await response.json();
        if (data.success) {
          console.log("PNG saved to server at:", data.url);
        } else {
          console.error("Server upload failed:", data.error);
        }
      } catch (err) {
        console.error("Upload error:", err);
      }
    }
  }, "image/png");
}
