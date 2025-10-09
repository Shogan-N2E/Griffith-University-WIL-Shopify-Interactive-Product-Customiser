/**
 * geometry.js
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Small SVG/angle helpers used by canvas interactions and item transforms.
 *
 * EXPORTED FNS
 *  - normalizeAngle(angle): clamp any degree value into the range [-180, 180].
 *  - svgClientPoint(svgEl, clientX, clientY): map a DOM client point into the
 *    local coordinate space of an <svg> element (respecting its transforms).
 */

/**
 * normalizeAngle
 * ----------------------------------------------------------------------------
 * Clamp/normalize an arbitrary angle (degrees) into the canonical range
 * [-180, 180]. Useful for keeping rotation values stable and comparable.
 */
export function normalizeAngle(angle) {
  while (angle > 180) angle -= 360;
  while (angle < -180) angle += 360;
  return angle;
}

/**
 * svgClientPoint
 * ----------------------------------------------------------------------------
 * Convert a browser client coordinate (e.g., from a mouse event) into the
 * local SVG coordinate system of `svgEl`. This accounts for the element's
 * current screen transformation matrix (CTM), zoom, and any viewport offsets.
 *
 * NOTE:
 *  - If `svgEl` is missing, we gracefully return the client coords unchanged.
 *  - `getScreenCTM().inverse()` maps screen → local coordinates.
 */
export function svgClientPoint(svgEl, clientX, clientY) {
  if (!svgEl) return { x: clientX, y: clientY };
  const pt = svgEl.createSVGPoint();
  pt.x = clientX;
  pt.y = clientY;
  return pt.matrixTransform(svgEl.getScreenCTM().inverse());
}
