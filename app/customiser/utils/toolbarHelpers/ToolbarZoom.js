// ToolbarZoom.js
// Function for Zoom In/Out from the toolbar

export function handleToolbarZoom({ designAreaRef, zoom, setZoom, delta, minZoom = 0.5, maxZoom = 2 }) {
  let newZoom = zoom + delta * 0.1;
  newZoom = Math.max(minZoom, Math.min(maxZoom, newZoom));
  setZoom(newZoom);
  if (designAreaRef.current && designAreaRef.current.setZoom) {
    designAreaRef.current.setZoom(newZoom);
  }
}
