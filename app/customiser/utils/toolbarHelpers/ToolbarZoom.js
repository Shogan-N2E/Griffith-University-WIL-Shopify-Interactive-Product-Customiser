/**
 * ToolbarZoom.js
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Provide a single helper used by the Toolbar to zoom the canvas in or out.
 *  The zoom value is clamped to a safe range and (optionally) forwarded to the
 *  DesignArea via its imperative API when available.
 *
 * SIGNATURE
 *  handleToolbarZoom({
 *    designAreaRef,  // React ref to DesignArea's imperative API (optional)
 *    zoom,           // current numeric zoom (e.g., 1.0)
 *    setZoom,        // state setter to update zoom in parent
 *    delta,          // +1 for zoom-in, -1 for zoom-out (can be any number)
 *    minZoom = 0.5,  // lower clamp bound
 *    maxZoom = 2     // upper clamp bound
 *  })
 *
 * BEHAVIOUR
 *  - Computes a new zoom by adding delta * 0.1 to the current zoom.
 *  - Clamps to [minZoom, maxZoom] to prevent extreme scales.
 *  - Updates parent state via setZoom(newZoom).
 *  - If DesignArea exposes .setZoom(newZoom), forwards the value so overlays,
 *    handles, or internal calculations can react consistently.
 *
 * NOTE
 *  - This helper intentionally makes no assumptions about how zoom is
 *    visualised (e.g., CSS transform on MainCanvas) — it simply sets state and
 *    optionally informs the DesignArea.
 */
export function handleToolbarZoom({
  designAreaRef,
  zoom,
  setZoom,
  delta,
  minZoom = 0.5,
  maxZoom = 2,
}) {
  // Apply a fixed step of 0.1 per delta unit and clamp within bounds.
  let newZoom = zoom + delta * 0.1;
  newZoom = Math.max(minZoom, Math.min(maxZoom, newZoom));

  // Update controlled zoom state in the parent/component owner.
  setZoom(newZoom);

  // If the DesignArea exposes a zoom setter, forward the value for parity.
  if (designAreaRef.current && designAreaRef.current.setZoom) {
    designAreaRef.current.setZoom(newZoom);
  }
}

