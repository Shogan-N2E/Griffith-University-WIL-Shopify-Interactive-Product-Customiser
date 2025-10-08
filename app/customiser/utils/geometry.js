// utils/geometry.js
export function normalizeAngle(angle) {
  while (angle > 180) angle -= 360;
  while (angle < -180) angle += 360;
  return angle;
}

export function svgClientPoint(svgEl, clientX, clientY) {
  if (!svgEl) return { x: clientX, y: clientY };
  const pt = svgEl.createSVGPoint();
  pt.x = clientX;
  pt.y = clientY;
  return pt.matrixTransform(svgEl.getScreenCTM().inverse());
}